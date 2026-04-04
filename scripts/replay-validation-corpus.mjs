#!/usr/bin/env node

import { readFile, stat } from 'node:fs/promises';
import process from 'node:process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_REPORT_SCRIPT_PATH = join(SCRIPT_DIR, 'replay-validation-report.mjs');
const REPORT_SCRIPT_PATH = process.env.REPLAY_VALIDATION_REPORT_SCRIPT
    ? resolve(process.env.REPLAY_VALIDATION_REPORT_SCRIPT)
    : DEFAULT_REPORT_SCRIPT_PATH;

const VALIDATION_SECTION_KEYS = [
    'runtimeUnsupported',
    'runtimeNotes',
    'importFidelity',
    'checkpointContinuity',
    'originalParity',
    'emulatedDivergence',
    'pumpEnactment',
];

const ALLOWED_GRADE_BANDS = new Set([
    'exact',
    'drifted',
    'out_of_band',
    'runtime_unsupported',
    'no_logged_results',
]);

const ALLOWED_PROVENANCE_KINDS = new Set(['real', 'shared_source', 'synthetic', 'unsupported']);
const PROVENANCE_KIND_ORDER = ['real', 'shared_source', 'synthetic', 'unsupported'];
const USAGE = 'Usage: node scripts/replay-validation-corpus.mjs [--json] <corpus-config-path>';

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseArgs(argv) {
    const args = [...argv];
    let json = false;
    let configPath;

    for (const arg of args) {
        if (arg === '--json') {
            json = true;
            continue;
        }

        if (configPath) {
            throw new Error(`Unexpected argument: ${arg}`);
        }

        configPath = arg;
    }

    if (!configPath) {
        throw new Error(USAGE);
    }

    return { json, configPath };
}

function parseJsonFromCli(stdout) {
    const jsonStart = stdout.indexOf('{');
    return JSON.parse(jsonStart >= 0 ? stdout.slice(jsonStart) : stdout);
}

async function assertPathExists(pathToCheck, label) {
    try {
        await stat(pathToCheck);
    } catch (error) {
        if (error?.code === 'ENOENT') {
            throw new Error(`${label} does not exist: ${pathToCheck}`);
        }
        throw error;
    }
}

function readExpectedStatus(manifestPath, fixture, key) {
    if (typeof fixture.expected?.[key] !== 'string' || fixture.expected[key].length === 0) {
        throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} must include expected.${key} as a non-empty string.`);
    }

    return fixture.expected[key];
}

function normalizeProvenance(manifestPath, fixture) {
    if (!isRecord(fixture.provenance)) {
        throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} must include a provenance object.`);
    }

    if (!ALLOWED_PROVENANCE_KINDS.has(fixture.provenance.kind)) {
        throw new Error(
            `Corpus fixture ${fixture.id} in ${manifestPath} has unsupported provenance.kind ${JSON.stringify(fixture.provenance.kind)}.`,
        );
    }

    if (typeof fixture.provenance.label !== 'string' || fixture.provenance.label.length === 0) {
        throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} must include provenance.label as a non-empty string.`);
    }

    if (typeof fixture.provenance.countsTowardIndependentRealCoverage !== 'boolean') {
        throw new Error(
            `Corpus fixture ${fixture.id} in ${manifestPath} must include provenance.countsTowardIndependentRealCoverage as a boolean.`,
        );
    }

    const normalized = {
        kind: fixture.provenance.kind,
        label: fixture.provenance.label,
        countsTowardIndependentRealCoverage: fixture.provenance.countsTowardIndependentRealCoverage,
        sharedSourcePath: fixture.provenance.sharedSourcePath,
        unsupportedReason: fixture.provenance.unsupportedReason,
    };

    if (normalized.kind === 'real' && !normalized.countsTowardIndependentRealCoverage) {
        throw new Error(
            `Corpus fixture ${fixture.id} in ${manifestPath} marks provenance.kind real but countsTowardIndependentRealCoverage is false. `
            + 'Use shared_source when the data is derived from another real fixture.',
        );
    }

    if (normalized.kind === 'shared_source') {
        if (normalized.countsTowardIndependentRealCoverage) {
            throw new Error(
                `Corpus fixture ${fixture.id} in ${manifestPath} must not count a shared_source fixture toward independent real coverage.`,
            );
        }

        if (typeof normalized.sharedSourcePath !== 'string' || normalized.sharedSourcePath.length === 0) {
            throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} must include provenance.sharedSourcePath for shared_source fixtures.`);
        }
    }

    if ((normalized.kind === 'synthetic' || normalized.kind === 'unsupported') && normalized.countsTowardIndependentRealCoverage) {
        throw new Error(
            `Corpus fixture ${fixture.id} in ${manifestPath} cannot count ${normalized.kind} provenance toward independent real coverage.`,
        );
    }

    if (normalized.kind === 'unsupported') {
        if (typeof normalized.unsupportedReason !== 'string' || normalized.unsupportedReason.length === 0) {
            throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} must include provenance.unsupportedReason for unsupported fixtures.`);
        }
    }

    return normalized;
}

function validateFixture(manifestPath, fixture, index) {
    if (!isRecord(fixture)) {
        throw new Error(`Corpus fixture at index ${index} in ${manifestPath} must be a JSON object.`);
    }

    if (typeof fixture.id !== 'string' || fixture.id.length === 0) {
        throw new Error(`Corpus fixture at index ${index} in ${manifestPath} must include a non-empty string id.`);
    }

    if (typeof fixture.fixturePath !== 'string' || fixture.fixturePath.length === 0) {
        throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} must include a non-empty string fixturePath.`);
    }

    const expected = {
        runtimeMode: readExpectedStatus(manifestPath, fixture, 'runtimeMode'),
        parityStatus: readExpectedStatus(manifestPath, fixture, 'parityStatus'),
        emulationStatus: readExpectedStatus(manifestPath, fixture, 'emulationStatus'),
        gradeBand: readExpectedStatus(manifestPath, fixture, 'gradeBand'),
    };

    if (!ALLOWED_GRADE_BANDS.has(expected.gradeBand)) {
        throw new Error(
            `Corpus fixture ${fixture.id} in ${manifestPath} has unknown expected.gradeBand ${JSON.stringify(expected.gradeBand)}.`,
        );
    }

    if (fixture.overrideStartTime !== undefined && (typeof fixture.overrideStartTime !== 'number' || !Number.isFinite(fixture.overrideStartTime))) {
        throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} overrideStartTime must be numeric when present.`);
    }

    if (fixture.overrideProfile !== undefined && !isRecord(fixture.overrideProfile)) {
        throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} overrideProfile must be an object when present.`);
    }

    if ((fixture.overrideStartTime === undefined) !== (fixture.overrideProfile === undefined)) {
        throw new Error(`Corpus fixture ${fixture.id} in ${manifestPath} must provide overrideStartTime and overrideProfile together.`);
    }

    return {
        id: fixture.id,
        description: typeof fixture.description === 'string' ? fixture.description : undefined,
        fixturePath: fixture.fixturePath,
        provenance: normalizeProvenance(manifestPath, fixture),
        expected,
        overrideStartTime: fixture.overrideStartTime,
        overrideProfile: fixture.overrideProfile,
    };
}

async function validateFixturePaths(configDir, fixtures) {
    for (const fixture of fixtures) {
        await assertPathExists(resolve(configDir, fixture.fixturePath), `Fixture path for ${fixture.id}`);

        if (fixture.provenance.kind === 'shared_source') {
            await assertPathExists(
                resolve(configDir, fixture.provenance.sharedSourcePath),
                `Shared-source provenance path for ${fixture.id}`,
            );
        }
    }
}

async function loadCorpusConfig(configPath) {
    const resolvedConfigPath = resolve(configPath);
    await assertPathExists(resolvedConfigPath, 'Corpus config path');

    let parsed;
    try {
        parsed = JSON.parse(await readFile(resolvedConfigPath, 'utf8'));
    } catch (error) {
        throw new Error(`Corpus config ${resolvedConfigPath} is malformed JSON: ${error instanceof Error ? error.message : String(error)}`);
    }

    if (!isRecord(parsed)) {
        throw new Error(`Corpus config ${resolvedConfigPath} must be a JSON object.`);
    }

    if (parsed.version !== 1) {
        throw new Error(`Corpus config ${resolvedConfigPath} must declare version 1.`);
    }

    if (!Array.isArray(parsed.fixtures) || parsed.fixtures.length === 0) {
        throw new Error(`Corpus config ${resolvedConfigPath} must include a non-empty fixtures array.`);
    }

    const fixtureIds = new Set();
    const fixtures = parsed.fixtures.map((fixture, index) => {
        const normalizedFixture = validateFixture(resolvedConfigPath, fixture, index);
        if (fixtureIds.has(normalizedFixture.id)) {
            throw new Error(`Corpus config ${resolvedConfigPath} defines duplicate fixture id ${JSON.stringify(normalizedFixture.id)}.`);
        }
        fixtureIds.add(normalizedFixture.id);
        return normalizedFixture;
    });

    const configDir = dirname(resolvedConfigPath);
    await validateFixturePaths(configDir, fixtures);

    return {
        configPath: resolvedConfigPath,
        configDir,
        fixtures,
    };
}

/**
 * The corpus runner intentionally shells back into the public report CLI instead
 * of importing replay internals. That keeps aggregate grading honest: if the
 * operator-facing report drifts, the corpus fails on the same surface.
 */
async function runReport(fixture) {
    const args = [REPORT_SCRIPT_PATH, '--json'];

    if (fixture.overrideStartTime !== undefined && fixture.overrideProfile !== undefined) {
        args.push('--override-start', String(fixture.overrideStartTime), '--override-profile', JSON.stringify(fixture.overrideProfile));
    }

    args.push(fixture.resolvedFixturePath);

    return await new Promise((resolvePromise, rejectPromise) => {
        const child = spawn('node', args, {
            cwd: process.cwd(),
            stdio: ['ignore', 'pipe', 'pipe'],
            env: process.env,
        });

        let stdout = '';
        let stderr = '';

        child.stdout.on('data', (chunk) => {
            stdout += chunk;
        });
        child.stderr.on('data', (chunk) => {
            stderr += chunk;
        });
        child.on('error', rejectPromise);
        child.on('close', (code) => {
            if (code !== 0) {
                rejectPromise(new Error(stderr.trim() || stdout.trim() || `report script exited with code ${code}`));
                return;
            }

            try {
                resolvePromise(parseJsonFromCli(stdout));
            } catch (error) {
                rejectPromise(new Error(`report script returned invalid JSON: ${error instanceof Error ? error.message : String(error)}`));
            }
        });
    });
}

function ensureWarningSections(report, fixture) {
    if (!isRecord(report.summary?.warningSectionCounts)) {
        throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing summary.warningSectionCounts from the report contract.`);
    }

    for (const key of VALIDATION_SECTION_KEYS) {
        const value = report.summary.warningSectionCounts[key];
        if (typeof value !== 'number' || !Number.isFinite(value)) {
            throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing summary.warningSectionCounts.${key} from the report contract.`);
        }
    }
}

function ensureDriftMetadata(report, fixture) {
    if (!isRecord(report.grading)) {
        throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing grading data from the report contract.`);
    }

    if (typeof report.grading.overall?.band !== 'string' || report.grading.overall.band.length === 0) {
        throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing grading.overall.band from the report contract.`);
    }

    if (report.summary?.parityStatus === 'drift_detected') {
        if (typeof report.summary.firstOriginalDriftTime !== 'number' || typeof report.summary.firstOriginalDriftTimeIso !== 'string') {
            throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing firstOriginalDriftTime metadata for a drifted report.`);
        }
    }

    if (report.summary?.emulationStatus === 'diverged_from_original' || report.summary?.emulationStatus === 'stopped_by_override_conflict') {
        if (typeof report.summary.firstEmulatedDivergenceTime !== 'number' || typeof report.summary.firstEmulatedDivergenceTimeIso !== 'string') {
            throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing firstEmulatedDivergenceTime metadata for an emulation drift report.`);
        }
    }
}

function validateReportContract(report, fixture) {
    if (!isRecord(report)) {
        throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) returned a non-object report payload.`);
    }

    if (report.fixturePath !== fixture.resolvedFixturePath) {
        throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) reported fixturePath ${JSON.stringify(report.fixturePath)}.`);
    }

    if (!isRecord(report.runtime) || typeof report.runtime.mode !== 'string') {
        throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing runtime.mode from the report contract.`);
    }

    if (!isRecord(report.summary)) {
        throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing summary data from the report contract.`);
    }

    for (const key of ['parityStatus', 'emulationStatus']) {
        if (typeof report.summary[key] !== 'string' || report.summary[key].length === 0) {
            throw new Error(`Fixture ${fixture.id} (${fixture.resolvedFixturePath}) is missing summary.${key} from the report contract.`);
        }
    }

    ensureWarningSections(report, fixture);
    ensureDriftMetadata(report, fixture);
}

function buildActualStatus(report) {
    return {
        fixtureKind: report.fixture?.kind,
        runtimeMode: report.runtime.mode,
        parityStatus: report.summary.parityStatus,
        emulationStatus: report.summary.emulationStatus,
        gradeBand: report.grading.overall.band,
        gradeSource: report.grading.source,
        firstOriginalDriftTimeIso: report.summary.firstOriginalDriftTimeIso,
        firstEmulatedDivergenceTimeIso: report.summary.firstEmulatedDivergenceTimeIso,
        warningSectionCounts: report.summary.warningSectionCounts,
    };
}

function compareExpectation(expectedLabel, expectedValue, actualValue) {
    if (expectedValue === actualValue) {
        return undefined;
    }

    return `${expectedLabel} expected ${JSON.stringify(expectedValue)} but got ${JSON.stringify(actualValue)}`;
}

function compareFixtureResult(fixture, actual) {
    return [
        compareExpectation('runtimeMode', fixture.expected.runtimeMode, actual.runtimeMode),
        compareExpectation('parityStatus', fixture.expected.parityStatus, actual.parityStatus),
        compareExpectation('emulationStatus', fixture.expected.emulationStatus, actual.emulationStatus),
        compareExpectation('gradeBand', fixture.expected.gradeBand, actual.gradeBand),
    ].filter(Boolean);
}

async function runFixture(fixture) {
    const normalizedFixture = fixture;

    let report;
    try {
        report = await runReport(normalizedFixture);
    } catch (error) {
        throw new Error(
            `Fixture ${normalizedFixture.id} (${normalizedFixture.resolvedFixturePath}) failed while running ${REPORT_SCRIPT_PATH}: ${error instanceof Error ? error.message : String(error)}`,
        );
    }
    validateReportContract(report, normalizedFixture);

    const actual = buildActualStatus(report);
    const failures = compareFixtureResult(normalizedFixture, actual);

    return {
        id: normalizedFixture.id,
        description: normalizedFixture.description,
        fixturePath: normalizedFixture.resolvedFixturePath,
        provenance: normalizedFixture.provenance,
        expected: normalizedFixture.expected,
        actual,
        passed: failures.length === 0,
        failures,
    };
}

function summarizeByProvenance(fixtures) {
    const countsByProvenanceKind = Object.fromEntries(PROVENANCE_KIND_ORDER.map((kind) => [kind, 0]));

    for (const fixture of fixtures) {
        countsByProvenanceKind[fixture.provenance.kind] += 1;
    }

    return {
        countsByProvenanceKind,
        independentRealFixtureCount: fixtures.filter((fixture) => fixture.provenance.countsTowardIndependentRealCoverage).length,
    };
}

function printTextReport(corpusRun) {
    const lines = [
        'Replay Validation Corpus',
        `Config: ${corpusRun.configPath}`,
        `Fixtures: ${corpusRun.summary.totalFixtures}`,
        `Passed: ${corpusRun.summary.passedFixtures}`,
        `Failed: ${corpusRun.summary.failedFixtures}`,
        `Independent real fixtures: ${corpusRun.summary.independentRealFixtureCount}`,
        `Provenance counts: ${PROVENANCE_KIND_ORDER.map((kind) => `${kind}=${corpusRun.summary.countsByProvenanceKind[kind]}`).join(', ')}`,
    ];

    for (const fixture of corpusRun.fixtures) {
        lines.push(
            `- ${fixture.id}: ${fixture.passed ? 'pass' : 'fail'} `
            + `(${fixture.provenance.kind}, ${fixture.actual.fixtureKind ?? 'unknown'} input, grade ${fixture.actual.gradeBand})`,
        );
        lines.push(`  path: ${fixture.fixturePath}`);
        lines.push(`  provenance: ${fixture.provenance.label}`);
        lines.push(`  counts toward independent real coverage: ${fixture.provenance.countsTowardIndependentRealCoverage ? 'yes' : 'no'}`);
        if (fixture.provenance.sharedSourcePath) {
            lines.push(`  shared source: ${fixture.provenance.sharedSourcePath}`);
        }
        if (fixture.provenance.unsupportedReason) {
            lines.push(`  unsupported reason: ${fixture.provenance.unsupportedReason}`);
        }
        lines.push(
            `  status: runtime ${fixture.actual.runtimeMode}, parity ${fixture.actual.parityStatus}, emulation ${fixture.actual.emulationStatus}`,
        );

        if (fixture.actual.firstOriginalDriftTimeIso) {
            lines.push(`  first original drift: ${fixture.actual.firstOriginalDriftTimeIso}`);
        }

        if (fixture.actual.firstEmulatedDivergenceTimeIso) {
            lines.push(`  first emulated divergence: ${fixture.actual.firstEmulatedDivergenceTimeIso}`);
        }

        if (fixture.failures.length > 0) {
            for (const failure of fixture.failures) {
                lines.push(`  failure: ${failure}`);
            }
        }
    }

    console.log(lines.join('\n'));
}

async function main() {
    const { json, configPath } = parseArgs(process.argv.slice(2));
    const corpusConfig = await loadCorpusConfig(configPath);
    const fixtures = [];

    for (const fixture of corpusConfig.fixtures) {
        fixtures.push(await runFixture({
            ...fixture,
            resolvedFixturePath: resolve(corpusConfig.configDir, fixture.fixturePath),
        }));
    }

    const provenanceSummary = summarizeByProvenance(fixtures);
    const corpusRun = {
        configPath: corpusConfig.configPath,
        reportScriptPath: REPORT_SCRIPT_PATH,
        summary: {
            totalFixtures: fixtures.length,
            passedFixtures: fixtures.filter((fixture) => fixture.passed).length,
            failedFixtures: fixtures.filter((fixture) => !fixture.passed).length,
            ...provenanceSummary,
        },
        fixtures,
    };

    if (json) {
        console.log(JSON.stringify(corpusRun, null, 2));
    } else {
        printTextReport(corpusRun);
    }

    if (corpusRun.summary.failedFixtures > 0) {
        process.exit(1);
    }
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
});
