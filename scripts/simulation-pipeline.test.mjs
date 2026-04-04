import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const SCRIPT_PATH = resolve(SCRIPT_DIR, 'replay-validation-report.mjs');
const PROJECT_ROOT = resolve(SCRIPT_DIR, '..');
const TEST_DATA_ROOT = resolve(PROJECT_ROOT, 'test-data');
const LATEST_FIXTURE_MANIFEST_PATH = resolve(TEST_DATA_ROOT, '2026-04-03/fixture.json');
const REPORT_RUNTIME = 'node';

function isRecord(value) {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJsonFromCli(stdout) {
    const jsonStart = stdout.indexOf('{');
    return JSON.parse(jsonStart >= 0 ? stdout.slice(jsonStart) : stdout);
}

function runReportScript(args, fixturePath) {
    const result = spawnSync(REPORT_RUNTIME, [SCRIPT_PATH, fixturePath, ...args], {
        cwd: PROJECT_ROOT,
        encoding: 'utf8',
    });

    if (result.status !== 0) {
        throw new Error(result.stderr || `report script exited with status ${result.status}`);
    }

    return parseJsonFromCli(result.stdout);
}

/**
 * The pipeline suite is manifest-driven so adding a real regression fixture means
 * dropping data under test-data/ and letting discovery pick it up automatically.
 * The root comes from import.meta.url instead of process.cwd() so worktree runs
 * stay pinned to the local checkout under Vitest/Nix path drift.
 */
function discoverSimulationFixtureManifests(rootDir) {
    return readdirSync(rootDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => join(rootDir, entry.name, 'fixture.json'))
        .filter((manifestPath) => existsSync(manifestPath))
        .toSorted((left, right) => left.localeCompare(right));
}

function readFixtureManifest(manifestPath) {
    if (!existsSync(manifestPath)) {
        throw new Error(`Fixture manifest is missing: ${manifestPath}`);
    }

    let parsed;
    try {
        parsed = JSON.parse(readFileSync(manifestPath, 'utf8'));
    } catch (error) {
        throw new Error(`Fixture manifest ${manifestPath} is malformed JSON: ${error instanceof Error ? error.message : String(error)}`);
    }

    if (!isRecord(parsed)) {
        throw new Error(`Fixture manifest ${manifestPath} must be a JSON object.`);
    }

    if (typeof parsed.id !== 'string' || parsed.id.length === 0) {
        throw new Error(`Fixture manifest ${manifestPath} must include a non-empty string id.`);
    }

    if (typeof parsed.inputPath !== 'string' || parsed.inputPath.length === 0) {
        throw new Error(`Fixture manifest ${manifestPath} must include a non-empty string inputPath.`);
    }

    if (!Array.isArray(parsed.files) || parsed.files.length === 0 || parsed.files.some((file) => typeof file !== 'string' || file.length === 0)) {
        throw new Error(`Fixture manifest ${manifestPath} must include a non-empty string[] files list.`);
    }

    if (typeof parsed.comparisonSourcePath !== 'string' || parsed.comparisonSourcePath.length === 0) {
        throw new Error(`Fixture manifest ${manifestPath} must include a non-empty string comparisonSourcePath.`);
    }

    if (!isRecord(parsed.provenance)) {
        throw new Error(`Fixture manifest ${manifestPath} must include a provenance object.`);
    }

    if (parsed.provenance.kind !== 'shared_source') {
        throw new Error(`Fixture manifest ${manifestPath} provenance.kind must be "shared_source".`);
    }

    if (typeof parsed.provenance.label !== 'string' || parsed.provenance.label.length === 0) {
        throw new Error(`Fixture manifest ${manifestPath} provenance.label must be a non-empty string.`);
    }

    if (typeof parsed.provenance.sharedSourcePath !== 'string' || parsed.provenance.sharedSourcePath.length === 0) {
        throw new Error(`Fixture manifest ${manifestPath} provenance.sharedSourcePath must be a non-empty string.`);
    }

    if (parsed.provenance.countsTowardIndependentRealCoverage !== false) {
        throw new Error(`Fixture manifest ${manifestPath} must keep countsTowardIndependentRealCoverage false for shared-source path proofs.`);
    }

    if (typeof parsed.overrideStartTime !== 'number' || !Number.isFinite(parsed.overrideStartTime)) {
        throw new Error(`Fixture manifest ${manifestPath} must include a finite numeric overrideStartTime.`);
    }

    if (!isRecord(parsed.overrideProfile)) {
        throw new Error(`Fixture manifest ${manifestPath} overrideProfile must be a JSON object.`);
    }

    if (!isRecord(parsed.expected)) {
        throw new Error(`Fixture manifest ${manifestPath} must include an expected result object.`);
    }

    for (const key of ['runtimeMode', 'parityStatus', 'emulationStatus']) {
        if (typeof parsed.expected[key] !== 'string' || parsed.expected[key].length === 0) {
            throw new Error(`Fixture manifest ${manifestPath} expected.${key} must be a non-empty string.`);
        }
    }

    for (const key of ['firstOriginalDriftTime', 'firstEmulatedDivergenceTime', 'emulatedDivergenceFrameCount']) {
        if (parsed.expected[key] !== undefined && (typeof parsed.expected[key] !== 'number' || !Number.isFinite(parsed.expected[key]))) {
            throw new Error(`Fixture manifest ${manifestPath} expected.${key} must be numeric when present.`);
        }
    }

    return parsed;
}

function assertManifestFilesExist(manifestPath, manifest) {
    const fixtureDir = dirname(manifestPath);

    for (const file of manifest.files) {
        const filePath = resolve(fixtureDir, file);
        if (!existsSync(filePath)) {
            throw new Error(`Fixture manifest ${manifestPath} references missing file: ${file}`);
        }
    }
}

function assertSharedSourceConsistency(manifestPath, manifest) {
    const fixtureDir = dirname(manifestPath);
    const comparisonSourcePath = resolve(fixtureDir, manifest.comparisonSourcePath);
    const sharedSourcePath = resolve(fixtureDir, manifest.provenance.sharedSourcePath);

    if (comparisonSourcePath !== sharedSourcePath) {
        throw new Error(
            `Fixture manifest ${manifestPath} provenance.sharedSourcePath must resolve to comparisonSourcePath for shared-source path proofs.`,
        );
    }
}

function resolveFixturePaths(manifestPath, manifest) {
    const fixtureDir = dirname(manifestPath);
    return {
        inputPath: resolve(fixtureDir, manifest.inputPath),
        comparisonSourcePath: resolve(fixtureDir, manifest.comparisonSourcePath),
    };
}

function buildOverrideArgs(manifest) {
    return [
        '--json',
        '--override-start',
        String(manifest.overrideStartTime),
        '--override-profile',
        JSON.stringify(manifest.overrideProfile),
    ];
}

function pickComparableReportShape(report) {
    return {
        runtimeMode: report.runtime.mode,
        parityStatus: report.summary.parityStatus,
        emulationStatus: report.summary.emulationStatus,
        firstOriginalDriftTime: report.summary.firstOriginalDriftTime,
        firstEmulatedDivergenceTime: report.summary.firstEmulatedDivergenceTime,
        emulatedDivergenceFrameCount: report.summary.emulatedDivergenceFrameCount,
        warningSectionCounts: report.summary.warningSectionCounts,
        frames: report.frames,
    };
}

function withTemporaryFixture(callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'simulation-pipeline-'));

    try {
        return callback(tempDir);
    } finally {
        rmSync(tempDir, { recursive: true, force: true });
    }
}

const SIMULATION_MANIFEST_PATHS = discoverSimulationFixtureManifests(TEST_DATA_ROOT);

describe('simulation-pipeline fixtures', () => {
    it('includes the newest 2026-04-03 fixture in automated coverage', () => {
        expect(SIMULATION_MANIFEST_PATHS).toContain(LATEST_FIXTURE_MANIFEST_PATH);
    });

    it('keeps the dated fixture classified as a shared-source path proof', () => {
        const manifest = readFixtureManifest(LATEST_FIXTURE_MANIFEST_PATH);

        expect(manifest.provenance).toEqual({
            kind: 'shared_source',
            label: 'Shared-source dated directory path proof derived from analysis-v3.log',
            sharedSourcePath: '../analysis-v3.log',
            countsTowardIndependentRealCoverage: false,
        });
    });

    for (const manifestPath of SIMULATION_MANIFEST_PATHS) {
        /**
         * This shells into the full report CLI twice, so the default 5s test
         * budget is too tight on loaded Nix worktrees even when the behavior is
         * correct. Give the integration path an explicit budget instead.
         */
        it(`replays ${relative(TEST_DATA_ROOT, dirname(manifestPath))} through its real filesystem path`, () => {
            const manifest = readFixtureManifest(manifestPath);
            assertManifestFilesExist(manifestPath, manifest);
            assertSharedSourceConsistency(manifestPath, manifest);

            const { inputPath, comparisonSourcePath } = resolveFixturePaths(manifestPath, manifest);
            const overrideArgs = buildOverrideArgs(manifest);
            const directoryReport = runReportScript(overrideArgs, inputPath);
            const singleFileReport = runReportScript(overrideArgs, comparisonSourcePath);

            expect(directoryReport.fixturePath).toBe(inputPath);
            expect(directoryReport.runtime.mode).toBe(manifest.expected.runtimeMode);
            expect(directoryReport.summary.parityStatus).toBe(manifest.expected.parityStatus);
            expect(directoryReport.summary.emulationStatus).toBe(manifest.expected.emulationStatus);
            expect(directoryReport.summary.firstOriginalDriftTime).toBe(manifest.expected.firstOriginalDriftTime);
            expect(directoryReport.summary.firstEmulatedDivergenceTime).toBe(manifest.expected.firstEmulatedDivergenceTime);
            expect(directoryReport.summary.emulatedDivergenceFrameCount).toBe(manifest.expected.emulatedDivergenceFrameCount);
            expect(pickComparableReportShape(directoryReport)).toEqual(pickComparableReportShape(singleFileReport));
        }, 15_000);
    }

    it('fails on missing fixture manifests before replay execution', () => {
        withTemporaryFixture((tempDir) => {
            expect(() => readFixtureManifest(join(tempDir, 'fixture.json'))).toThrow(`Fixture manifest is missing: ${join(tempDir, 'fixture.json')}`);
        });
    });

    it('fails on malformed provenance metadata in fixture manifests', () => {
        withTemporaryFixture((tempDir) => {
            const manifestPath = join(tempDir, 'fixture.json');
            writeFileSync(manifestPath, JSON.stringify({
                id: 'bad-provenance',
                inputPath: '.',
                files: ['2026-03-16.00.analysis.log'],
                comparisonSourcePath: '../analysis-v3.log',
                provenance: {
                    kind: 'shared_source',
                    label: 'broken shared-source fixture',
                    sharedSourcePath: '../analysis-v3.log',
                    countsTowardIndependentRealCoverage: true,
                },
                overrideStartTime: 1773702288068,
                overrideProfile: { sens: 38 },
                expected: {
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'drift_detected',
                    emulationStatus: 'diverged_from_original',
                },
            }, null, 2));

            expect(() => readFixtureManifest(manifestPath)).toThrow(
                `Fixture manifest ${manifestPath} must keep countsTowardIndependentRealCoverage false for shared-source path proofs.`,
            );
        });
    });

    it('fails when the shared-source provenance disagrees with the comparison source', () => {
        withTemporaryFixture((tempDir) => {
            const manifestPath = join(tempDir, 'fixture.json');
            writeFileSync(join(tempDir, '2026-03-16.00.analysis.log'), '[]\n');
            writeFileSync(manifestPath, JSON.stringify({
                id: 'mismatched-shared-source',
                inputPath: '.',
                files: ['2026-03-16.00.analysis.log'],
                comparisonSourcePath: '../analysis-v3.log',
                provenance: {
                    kind: 'shared_source',
                    label: 'broken shared-source fixture',
                    sharedSourcePath: '../different-source.log',
                    countsTowardIndependentRealCoverage: false,
                },
                overrideStartTime: 1773702288068,
                overrideProfile: { sens: 38 },
                expected: {
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'drift_detected',
                    emulationStatus: 'diverged_from_original',
                },
            }, null, 2));

            const manifest = readFixtureManifest(manifestPath);
            expect(() => assertSharedSourceConsistency(manifestPath, manifest)).toThrow(
                `Fixture manifest ${manifestPath} provenance.sharedSourcePath must resolve to comparisonSourcePath for shared-source path proofs.`,
            );
        });
    });

    it('fails on malformed override metadata in fixture manifests', () => {
        withTemporaryFixture((tempDir) => {
            const manifestPath = join(tempDir, 'fixture.json');
            writeFileSync(manifestPath, JSON.stringify({
                id: 'bad-override',
                inputPath: '.',
                files: ['2026-03-16.00.analysis.log'],
                comparisonSourcePath: '../analysis-v3.log',
                provenance: {
                    kind: 'shared_source',
                    label: 'shared-source path proof',
                    sharedSourcePath: '../analysis-v3.log',
                    countsTowardIndependentRealCoverage: false,
                },
                overrideStartTime: 1773702288068,
                overrideProfile: ['not-an-object'],
                expected: {
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'drift_detected',
                    emulationStatus: 'diverged_from_original',
                },
            }, null, 2));

            expect(() => readFixtureManifest(manifestPath)).toThrow(`Fixture manifest ${manifestPath} overrideProfile must be a JSON object.`);
        });
    });

    it('fails when fixture manifests reference missing files', () => {
        withTemporaryFixture((tempDir) => {
            const manifestPath = join(tempDir, 'fixture.json');
            writeFileSync(manifestPath, JSON.stringify({
                id: 'missing-file',
                inputPath: '.',
                files: ['missing.analysis.log'],
                comparisonSourcePath: '../analysis-v3.log',
                provenance: {
                    kind: 'shared_source',
                    label: 'shared-source path proof',
                    sharedSourcePath: '../analysis-v3.log',
                    countsTowardIndependentRealCoverage: false,
                },
                overrideStartTime: 1773702288068,
                overrideProfile: { sens: 38 },
                expected: {
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'drift_detected',
                    emulationStatus: 'diverged_from_original',
                },
            }, null, 2));

            const manifest = readFixtureManifest(manifestPath);
            expect(() => assertManifestFilesExist(manifestPath, manifest)).toThrow(`Fixture manifest ${manifestPath} references missing file: missing.analysis.log`);
        });
    });
});
