import { readdir, readFile, stat } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import process from 'node:process';

import type { ImportedAnalysisSource } from '../src/lib/types';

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

const DEFAULT_INSULIN_CONFIG = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

const FIXTURE_MANIFEST_NAME = 'fixture.json';
const SUPPORTED_DIRECTORY_SUFFIXES = ['.log', '.jsonl'];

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

function isSupportedDirectoryDataFile(name: string): boolean {
    return SUPPORTED_DIRECTORY_SUFFIXES.some((suffix) => name.endsWith(suffix));
}

function describeDirectoryEntry(entry: { name: string; isDirectory(): boolean }): string {
    return entry.isDirectory() ? `${entry.name}/` : entry.name;
}

/**
 * Load either a single analysis log file or an ordered directory import.
 *
 * The directory case stays strict on purpose: future agents need fixture-layout
 * failures to point at discovery problems immediately instead of silently
 * skipping files and producing misleading replay output.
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

async function main() {
    const { fixturePath, overrideStartTime, overrideProfile } = parseArgs(process.argv);

    console.log = () => {};
    console.warn = () => {};

    const [{ runReplayEmulation }, { buildReplayValidationReport }, { createImportedAnalysisSources, parseAnalysisImport }, { parseLog }] = await Promise.all([
        import('../src/lib/replay/branch'),
        import('../src/lib/replay/validation'),
        import('../src/lib/analysisImport'),
        import('../src/lib/readaapslog'),
    ]);

    const loadedFixture = await loadFixtureInput(fixturePath, createImportedAnalysisSources);
    const parsed = loadedFixture.kind === 'directory'
        ? parseAnalysisImport(loadedFixture.importedSources)
        : parseLog(loadedFixture.logText);
    const results = runReplayEmulation(parsed, DEFAULT_INSULIN_CONFIG, overrideStartTime, overrideProfile);
    const report = buildReplayValidationReport(parsed, results);
    process.stdout.write(JSON.stringify(report));
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
});
