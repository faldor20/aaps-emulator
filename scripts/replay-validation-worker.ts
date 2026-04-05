import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import process from 'node:process';

import type {
    ImportedAnalysisSource,
    ParsedAnalysisLog,
    ReplayInspectionModel,
    ReplayValidationFrame,
    ReplayValidationReport,
    ReplayValidationSummary,
    ReplayValidationWarning,
} from '../src/lib/types';

type OverrideProfile = Partial<{
    target_bg: number;
    bgAccel_ISF_weight: number;
    bgBrake_ISF_weight: number;
    pp_ISF_weight: number;
    lower_ISFrange_weight: number;
    higher_ISFrange_weight: number;
    dura_ISF_weight: number;
    smb_delivery_ratio: number;
    smb_delivery_ratio_min: number;
    smb_delivery_ratio_max: number;
    smb_delivery_ratio_bg_range: number;
    smb_max_range_extension: number;
    autoISF_max: number;
    autoISF_min: number;
    iob_threshold_percent: number;
    sens: number;
}>;

type LoadedFixtureInput =
    | {
        kind: 'file';
        resolvedPath: string;
        logText: string;
    }
    | {
        kind: 'directory';
        resolvedPath: string;
        importedSources: ImportedAnalysisSource[];
    };

type BuildReplayValidationGrading = typeof import('../src/lib/replay/validationGrades').buildReplayValidationGrading;
type BranchValidationTolerances = typeof import('../src/lib/replay/validationGrades').BRANCH_VALIDATION_TOLERANCES;

const DEFAULT_INSULIN_CONFIG = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

const FIXTURE_MANIFEST_NAME = 'fixture.json';
const SUPPORTED_DIRECTORY_SUFFIXES = ['.log', '.jsonl'];
const IGNORED_DIRECTORY_SUFFIXES = ['.zip'];
const LEGACY_SCHEMA_ERROR_PREFIX = 'Unsupported analysis log schema version:';

function isSupportedDirectoryDataFile(name: string): boolean {
    return SUPPORTED_DIRECTORY_SUFFIXES.some((suffix) => name.endsWith(suffix));
}

function isIgnoredDirectoryArtifact(name: string): boolean {
    return IGNORED_DIRECTORY_SUFFIXES.some((suffix) => name.endsWith(suffix));
}

function parseOverrideStart(value: string): number {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) {
        return numeric;
    }

    const timestamp = Date.parse(value);
    if (Number.isNaN(timestamp)) {
        throw new Error(`Invalid override start time: ${value}`);
    }

    return timestamp;
}

function parseArgs(argv: string[]): {
    fixturePath: string;
    overrideStartTime?: number;
    overrideProfile?: OverrideProfile;
} {
    const args = argv.slice(2);
    let fixturePath: string | undefined;

    let overrideStartTime: number | undefined;
    let overrideProfile: OverrideProfile | undefined;

    for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];

        if (arg === '--override-start') {
            const value = args[index + 1];
            if (!value) {
                throw new Error('--override-start requires a value');
            }
            overrideStartTime = parseOverrideStart(value);
            index += 1;
            continue;
        }

        if (arg === '--override-profile') {
            const value = args[index + 1];
            if (!value) {
                throw new Error('--override-profile requires a value');
            }

            let parsed: unknown;
            try {
                parsed = JSON.parse(value);
            } catch (error) {
                throw new Error(`--override-profile must be valid JSON: ${error instanceof Error ? error.message : String(error)}`);
            }

            if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
                throw new Error('--override-profile must be a JSON object');
            }
            overrideProfile = parsed as OverrideProfile;
            index += 1;
            continue;
        }

        if (arg === '--json' || arg === '--text') {
            continue;
        }

        if (fixturePath) {
            throw new Error(`Unexpected argument: ${arg}`);
        }

        fixturePath = arg;
    }

    if (!fixturePath) {
        throw new Error('Fixture path is required');
    }

    if ((overrideStartTime === undefined) !== (overrideProfile === undefined)) {
        throw new Error('--override-start and --override-profile must be provided together');
    }

    return { fixturePath, overrideStartTime, overrideProfile };
}

function describeDirectoryEntry(entry: { name: string; isDirectory(): boolean }): string {
    return entry.isDirectory() ? `${entry.name}/` : entry.name;
}

/**
 * Load either a single analysis log file or an ordered directory import.
 *
 * The directory case stays strict on purpose, but fixture directories may keep raw zip
 * drops alongside the normalized `.log` file used by replay. Those archive artifacts are
 * ignored so path-based regression fixtures can preserve their original captures without
 * becoming loader errors.
 */
async function loadFixtureInput(
    fixturePath: string,
    createImportedAnalysisSources: (files: ArrayLike<{ name: string; text(): Promise<string> }>) => Promise<ImportedAnalysisSource[]>,
): Promise<LoadedFixtureInput> {
    const resolvedPath = resolve(fixturePath);

    let fixtureStat: Awaited<ReturnType<typeof stat>>;
    try {
        fixtureStat = await stat(resolvedPath);
    } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
            throw new Error(`Fixture path does not exist: ${resolvedPath}`);
        }
        throw error;
    }

    if (fixtureStat.isFile()) {
        return {
            kind: 'file',
            resolvedPath,
            logText: await readFile(resolvedPath, 'utf8'),
        };
    }

    if (!fixtureStat.isDirectory()) {
        throw new Error(`Fixture path must be a file or directory: ${resolvedPath}`);
    }

    const entries = await readdir(resolvedPath, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));
    const directoryFiles = [] as typeof entries;
    const unsupportedEntries: string[] = [];

    for (const entry of entries) {
        if (entry.isFile() && entry.name === FIXTURE_MANIFEST_NAME) {
            continue;
        }

        if (entry.isFile() && isSupportedDirectoryDataFile(entry.name)) {
            directoryFiles.push(entry);
            continue;
        }

        if (entry.isFile() && isIgnoredDirectoryArtifact(entry.name)) {
            continue;
        }

        unsupportedEntries.push(describeDirectoryEntry(entry));
    }

    if (unsupportedEntries.length > 0) {
        throw new Error(
            `Fixture directory ${resolvedPath} contains unsupported entries: ${unsupportedEntries.join(', ')}. `
            + `Only ${FIXTURE_MANIFEST_NAME} and ${SUPPORTED_DIRECTORY_SUFFIXES.join(', ')} files are allowed.`,
        );
    }

    if (directoryFiles.length === 0) {
        throw new Error(`Fixture directory ${resolvedPath} does not contain any ${SUPPORTED_DIRECTORY_SUFFIXES.join(' or ')} files.`);
    }

    const importedSources = await createImportedAnalysisSources(directoryFiles.map((entry) => ({
        name: entry.name,
        text: async () => await readFile(join(resolvedPath, entry.name), 'utf8'),
    })));

    return {
        kind: 'directory',
        resolvedPath,
        importedSources,
    };
}

function isLegacySchemaUnsupportedError(error: unknown): error is Error {
    return error instanceof Error && error.message.startsWith(LEGACY_SCHEMA_ERROR_PREFIX);
}

function buildLegacyUnsupportedInspection(message: string): ReplayInspectionModel {
    const support = {
        level: 'limited' as const,
        label: 'limited confidence',
        summary: 'Legacy-schema logs are reported as validation-only unsupported before replay execution.',
        reasons: [message],
    };

    return {
        support,
        firstOriginalDrift: {
            kind: 'original_vs_logged',
            label: 'Replay vs logged baseline',
            status: 'runtime_unsupported',
            support,
            reasons: [message],
            deltas: [],
        },
        firstEmulatedDivergence: {
            kind: 'emulated_vs_original',
            label: 'Emulation vs replay',
            status: 'not_run',
            support,
            reasons: [],
            deltas: [],
        },
    };
}

/**
 * Older schema fixtures are still valuable corpus negatives. Converting the
 * parser failure into a structured validation report keeps the corpus honest:
 * the fixture stays visible as unsupported instead of disappearing behind a
 * hard CLI error.
 */
function buildLegacySchemaUnsupportedReport(
    message: string,
    buildReplayValidationGrading: BuildReplayValidationGrading,
    tolerances: BranchValidationTolerances,
): ReplayValidationReport {
    const warnings: ReplayValidationWarning[] = [
        { code: 'runtime_replay_unsupported', message: 'Runtime replay did not execute for this log.' },
        { code: 'legacy_schema_version', message },
    ];
    const summary: ReplayValidationSummary = {
        totalFrames: 0,
        loggedFrameCount: 0,
        originalWithinToleranceCount: 0,
        originalWithinToleranceRatio: 0,
        meanAbsBgDelta: 0,
        meanAbsEventualBgDelta: 0,
        maxAbsEventualBgDelta: 0,
        maxAbsCurrentBasalDelta: 0,
        maxAbsIobDelta: 0,
        maxAbsRateDelta: 0,
        maxAbsDurationDelta: 0,
        maxAbsUnitsDelta: 0,
        maxAbsVariableSensDelta: 0,
        parityStatus: 'runtime_unsupported',
        emulationStatus: 'not_run',
        emulatedDivergenceFrameCount: 0,
        warnings,
    };

    return {
        fidelity: {
            level: 'approximate',
            reasons: [message],
        },
        runtime: {
            mode: 'validation_only_unsupported',
            unsupportedReasons: [],
        },
        tolerances,
        missingEventClasses: [],
        frames: [] as ReplayValidationFrame[],
        sections: {
            runtimeUnsupported: warnings,
            runtimeNotes: [],
            importFidelity: [],
            checkpointContinuity: [],
            originalParity: [],
            emulatedDivergence: [],
            pumpEnactment: [],
        },
        summary,
        grading: buildReplayValidationGrading('validation_only_unsupported', summary),
        inspection: buildLegacyUnsupportedInspection(message),
    };
}

async function main() {
    const { fixturePath, overrideStartTime, overrideProfile } = parseArgs(process.argv);

    console.log = () => { };
    console.warn = () => { };

    const [
        { runReplayEmulation },
        { buildReplayValidationReport },
        { createImportedAnalysisSources, parseAnalysisImport },
        { parseLog },
        { BRANCH_VALIDATION_TOLERANCES, buildReplayValidationGrading },
    ] = await Promise.all([
        import('../src/lib/replay/branch'),
        import('../src/lib/replay/validation'),
        import('../src/lib/analysisImport'),
        import('../src/lib/readaapslog'),
        import('../src/lib/replay/validationGrades'),
    ]);

    const loadedFixture = await loadFixtureInput(fixturePath, createImportedAnalysisSources);

    let parsed: ParsedAnalysisLog;
    try {
        parsed = loadedFixture.kind === 'directory'
            ? parseAnalysisImport(loadedFixture.importedSources)
            : parseLog(loadedFixture.logText);
    } catch (error) {
        if (!isLegacySchemaUnsupportedError(error)) {
            throw error;
        }

        process.stdout.write(JSON.stringify(
            buildLegacySchemaUnsupportedReport(error.message, buildReplayValidationGrading, BRANCH_VALIDATION_TOLERANCES),
        ));
        return;
    }

    const results = runReplayEmulation(parsed, DEFAULT_INSULIN_CONFIG, overrideStartTime, overrideProfile);
    const report = buildReplayValidationReport(parsed, results);
    process.stdout.write(JSON.stringify(report));
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
});
