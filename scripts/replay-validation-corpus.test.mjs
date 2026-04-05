import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';

const SCRIPT_PATH = resolve(fileURLToPath(import.meta.url), '../replay-validation-corpus.mjs');
const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CORPUS_CONFIG_PATH = resolve(PROJECT_ROOT, 'test-data/replay-validation-corpus.json');
const REAL_FIXTURE_PATH = resolve(PROJECT_ROOT, 'test-data/analysis-v3.log');
const SHARED_SOURCE_FIXTURE_PATH = resolve(PROJECT_ROOT, 'test-data/2026-04-03');
const LEGACY_FIXTURE_PATH = resolve(PROJECT_ROOT, 'test-data/analysis.log');
const LEGACY_FIXTURE_2_PATH = resolve(PROJECT_ROOT, 'test-data/analysis-2.log');
const TEMP_BASAL_FIXTURE_PATH = resolve(PROJECT_ROOT, 'src/lib/fixtures/analysis-log.schema-v3.temp-basal.jsonl');
const PARTIAL_SEED_FIXTURE_PATH = resolve(PROJECT_ROOT, 'src/lib/fixtures/analysis-log.schema-v3.partial-seed.jsonl');
const REPORT_RUNTIME = 'node';

function parseJsonFromCli(stdout) {
    const jsonStart = stdout.indexOf('{');
    return JSON.parse(jsonStart >= 0 ? stdout.slice(jsonStart) : stdout);
}

function runCorpusResult(args, env = {}) {
    return spawnSync(REPORT_RUNTIME, [SCRIPT_PATH, ...args], {
        cwd: PROJECT_ROOT,
        encoding: 'utf8',
        env: {
            ...process.env,
            ...env,
        },
    });
}

function runCorpusJson(args, env = {}) {
    const result = runCorpusResult(args, env);

    if (result.status !== 0) {
        throw new Error(result.stderr || result.stdout || `corpus script exited with status ${result.status}`);
    }

    return parseJsonFromCli(result.stdout);
}

function runCorpusFailure(args, env = {}) {
    const result = runCorpusResult(args, env);

    if (result.status === 0) {
        throw new Error('expected corpus script to fail');
    }

    return result.stderr || result.stdout || `corpus script exited with status ${result.status}`;
}

function withTemporaryDirectory(callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'replay-validation-corpus-'));

    try {
        return callback(tempDir);
    } finally {
        rmSync(tempDir, { recursive: true, force: true });
    }
}

function withCorpusConfig(config, callback) {
    return withTemporaryDirectory((tempDir) => {
        const configPath = join(tempDir, 'corpus.json');
        writeFileSync(configPath, JSON.stringify(config, null, 2));
        return callback(configPath, tempDir);
    });
}

function withFakeReportScript(scriptSource, callback) {
    return withTemporaryDirectory((tempDir) => {
        const scriptPath = join(tempDir, 'fake-report.mjs');
        writeFileSync(scriptPath, scriptSource);
        return callback(scriptPath);
    });
}

/**
 * The seeded corpus now encodes the repo's actual truth surface: one
 * independent real fixture, one shared-source path proof, two synthetic
 * fixtures, and two legacy negatives.
 */
describe('replay-validation-corpus script', () => {
    /**
     * The happy-path corpus run shells through the public report CLI for every
     * curated fixture, so the default 5s limit is not enough once the suite is
     * loaded with other integration tests in the same process.
     */
    it('runs the curated corpus with explicit provenance categories', () => {
        const corpus = runCorpusJson(['--json', CORPUS_CONFIG_PATH]);

        expect(corpus.summary).toEqual({
            totalFixtures: 6,
            passedFixtures: 6,
            failedFixtures: 0,
            countsByProvenanceKind: {
                real: 1,
                shared_source: 1,
                synthetic: 2,
                unsupported: 2,
            },
            independentRealFixtureCount: 1,
        });

        expect(corpus.fixtures).toEqual(expect.arrayContaining([
            expect.objectContaining({
                id: 'analysis-v3-real',
                fixturePath: REAL_FIXTURE_PATH,
                provenance: expect.objectContaining({
                    kind: 'real',
                    label: 'Current independent supported v3 fixture',
                    countsTowardIndependentRealCoverage: true,
                }),
                expected: expect.objectContaining({
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'drift_detected',
                    emulationStatus: 'not_run',
                    gradeBand: 'out_of_band',
                }),
                actual: expect.objectContaining({
                    fixtureKind: 'file',
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'drift_detected',
                    emulationStatus: 'not_run',
                    gradeBand: 'out_of_band',
                }),
                passed: true,
                failures: [],
            }),
            expect.objectContaining({
                id: '2026-04-03-shared-source-path',
                fixturePath: SHARED_SOURCE_FIXTURE_PATH,
                provenance: expect.objectContaining({
                    kind: 'shared_source',
                    label: 'Shared-source dated directory path proof derived from analysis-v3.log',
                    sharedSourcePath: 'analysis-v3.log',
                    countsTowardIndependentRealCoverage: false,
                }),
                expected: expect.objectContaining({
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'drift_detected',
                    emulationStatus: 'diverged_from_original',
                    gradeBand: 'out_of_band',
                }),
                actual: expect.objectContaining({
                    fixtureKind: 'directory',
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'drift_detected',
                    emulationStatus: 'diverged_from_original',
                    gradeBand: 'out_of_band',
                }),
                passed: true,
                failures: [],
            }),
            expect.objectContaining({
                id: 'analysis-v2-legacy',
                fixturePath: LEGACY_FIXTURE_PATH,
                provenance: expect.objectContaining({
                    kind: 'unsupported',
                    unsupportedReason: 'schema_v2_legacy',
                    countsTowardIndependentRealCoverage: false,
                }),
                actual: expect.objectContaining({
                    fixtureKind: 'file',
                    runtimeMode: 'validation_only_unsupported',
                    parityStatus: 'runtime_unsupported',
                    emulationStatus: 'not_run',
                    gradeBand: 'runtime_unsupported',
                }),
                passed: true,
                failures: [],
            }),
            expect.objectContaining({
                id: 'analysis-v2-legacy-2',
                fixturePath: LEGACY_FIXTURE_2_PATH,
                provenance: expect.objectContaining({
                    kind: 'unsupported',
                    unsupportedReason: 'schema_v2_legacy',
                    countsTowardIndependentRealCoverage: false,
                }),
                actual: expect.objectContaining({
                    fixtureKind: 'file',
                    runtimeMode: 'validation_only_unsupported',
                    parityStatus: 'runtime_unsupported',
                    emulationStatus: 'not_run',
                    gradeBand: 'runtime_unsupported',
                }),
                passed: true,
                failures: [],
            }),
            expect.objectContaining({
                id: 'schema-v3-temp-basal-exact',
                fixturePath: TEMP_BASAL_FIXTURE_PATH,
                provenance: expect.objectContaining({
                    kind: 'synthetic',
                    countsTowardIndependentRealCoverage: false,
                }),
                actual: expect.objectContaining({
                    fixtureKind: 'file',
                    runtimeMode: 'exact_replay_supported',
                    parityStatus: 'exact_parity',
                    emulationStatus: 'not_run',
                    gradeBand: 'exact',
                }),
                passed: true,
                failures: [],
            }),
            expect.objectContaining({
                id: 'schema-v3-partial-seed-validation-only',
                fixturePath: PARTIAL_SEED_FIXTURE_PATH,
                provenance: expect.objectContaining({
                    kind: 'synthetic',
                    countsTowardIndependentRealCoverage: false,
                }),
                actual: expect.objectContaining({
                    fixtureKind: 'file',
                    runtimeMode: 'validation_only_unsupported',
                    parityStatus: 'runtime_unsupported',
                    emulationStatus: 'not_run',
                    gradeBand: 'runtime_unsupported',
                }),
                passed: true,
                failures: [],
            }),
        ]));

        const sharedSourceFixture = corpus.fixtures.find((fixture) => fixture.id === '2026-04-03-shared-source-path');
        expect(sharedSourceFixture.actual.firstOriginalDriftTimeIso).toBeTruthy();
        expect(sharedSourceFixture.actual.firstEmulatedDivergenceTimeIso).toBeTruthy();
    }, 20_000);

    it('fails fast when provenance metadata is incomplete', () => {
        withCorpusConfig({
            version: 1,
            fixtures: [
                {
                    id: 'missing-provenance-coverage-flag',
                    fixturePath: REAL_FIXTURE_PATH,
                    provenance: { kind: 'real', label: 'broken manifest' },
                    expected: {
                        runtimeMode: 'exact_replay_supported',
                        parityStatus: 'drift_detected',
                        emulationStatus: 'not_run',
                        gradeBand: 'out_of_band',
                    },
                },
            ],
        }, (configPath) => {
            const stderr = runCorpusFailure([configPath]);

            expect(stderr).toContain(`Corpus fixture missing-provenance-coverage-flag in ${configPath} must include provenance.countsTowardIndependentRealCoverage as a boolean.`);
        });
    });

    it('rejects shared-source fixtures that omit their comparison source', () => {
        withCorpusConfig({
            version: 1,
            fixtures: [
                {
                    id: 'missing-shared-source-path',
                    fixturePath: SHARED_SOURCE_FIXTURE_PATH,
                    provenance: {
                        kind: 'shared_source',
                        label: 'broken shared-source entry',
                        countsTowardIndependentRealCoverage: false,
                    },
                    expected: {
                        runtimeMode: 'exact_replay_supported',
                        parityStatus: 'drift_detected',
                        emulationStatus: 'diverged_from_original',
                        gradeBand: 'out_of_band',
                    },
                    overrideStartTime: 1773702288068,
                    overrideProfile: { sens: 38 },
                },
            ],
        }, (configPath) => {
            const stderr = runCorpusFailure([configPath]);

            expect(stderr).toContain(`Corpus fixture missing-shared-source-path in ${configPath} must include provenance.sharedSourcePath for shared_source fixtures.`);
        });
    });

    it('fails before replay execution when the shared-source reference is missing', () => {
        withCorpusConfig({
            version: 1,
            fixtures: [
                {
                    id: 'missing-shared-source-target',
                    fixturePath: SHARED_SOURCE_FIXTURE_PATH,
                    provenance: {
                        kind: 'shared_source',
                        label: 'broken shared-source reference',
                        sharedSourcePath: 'missing.analysis.log',
                        countsTowardIndependentRealCoverage: false,
                    },
                    expected: {
                        runtimeMode: 'exact_replay_supported',
                        parityStatus: 'drift_detected',
                        emulationStatus: 'diverged_from_original',
                        gradeBand: 'out_of_band',
                    },
                    overrideStartTime: 1773702288068,
                    overrideProfile: { sens: 38 },
                },
            ],
        }, (configPath, tempDir) => {
            const stderr = runCorpusFailure([configPath]);

            expect(stderr).toContain(`Shared-source provenance path for missing-shared-source-target does not exist: ${join(tempDir, 'missing.analysis.log')}`);
        });
    });

    it('fails fast when expected status fields are missing from corpus metadata', () => {
        withCorpusConfig({
            version: 1,
            fixtures: [
                {
                    id: 'missing-parity',
                    fixturePath: REAL_FIXTURE_PATH,
                    provenance: {
                        kind: 'real',
                        label: 'broken manifest',
                        countsTowardIndependentRealCoverage: true,
                    },
                    expected: {
                        runtimeMode: 'exact_replay_supported',
                        emulationStatus: 'not_run',
                        gradeBand: 'out_of_band',
                    },
                },
            ],
        }, (configPath) => {
            const stderr = runCorpusFailure([configPath]);

            expect(stderr).toContain(`Corpus fixture missing-parity in ${configPath} must include expected.parityStatus as a non-empty string.`);
        });
    });

    it('rejects unknown grade bands before replay execution', () => {
        withCorpusConfig({
            version: 1,
            fixtures: [
                {
                    id: 'unknown-grade',
                    fixturePath: REAL_FIXTURE_PATH,
                    provenance: {
                        kind: 'real',
                        label: 'broken manifest',
                        countsTowardIndependentRealCoverage: true,
                    },
                    expected: {
                        runtimeMode: 'exact_replay_supported',
                        parityStatus: 'drift_detected',
                        emulationStatus: 'not_run',
                        gradeBand: 'green',
                    },
                },
            ],
        }, (configPath) => {
            const stderr = runCorpusFailure([configPath]);

            expect(stderr).toContain(`Corpus fixture unknown-grade in ${configPath} has unknown expected.gradeBand "green".`);
        });
    });

    it('fails on missing fixture paths before spawning the worker', () => {
        withCorpusConfig({
            version: 1,
            fixtures: [
                {
                    id: 'missing-path',
                    fixturePath: 'missing.analysis.log',
                    provenance: {
                        kind: 'real',
                        label: 'broken manifest',
                        countsTowardIndependentRealCoverage: true,
                    },
                    expected: {
                        runtimeMode: 'exact_replay_supported',
                        parityStatus: 'drift_detected',
                        emulationStatus: 'not_run',
                        gradeBand: 'out_of_band',
                    },
                },
            ],
        }, (configPath, tempDir) => {
            const stderr = runCorpusFailure([configPath]);

            expect(stderr).toContain(`Fixture path for missing-path does not exist: ${join(tempDir, 'missing.analysis.log')}`);
        });
    });

    it('reports expected-vs-actual mismatches with fixture context', () => {
        withCorpusConfig({
            version: 1,
            fixtures: [
                {
                    id: 'wrong-grade',
                    fixturePath: REAL_FIXTURE_PATH,
                    provenance: {
                        kind: 'real',
                        label: 'deliberate mismatch',
                        countsTowardIndependentRealCoverage: true,
                    },
                    expected: {
                        runtimeMode: 'exact_replay_supported',
                        parityStatus: 'drift_detected',
                        emulationStatus: 'not_run',
                        gradeBand: 'exact',
                    },
                },
            ],
        }, (configPath) => {
            const stderr = runCorpusFailure([configPath]);

            expect(stderr).toContain('- wrong-grade: fail');
            expect(stderr).toContain('failure: gradeBand expected "exact" but got "out_of_band"');
            expect(stderr).toContain(REAL_FIXTURE_PATH);
        });
    });

    it('localizes report-cli failures to the offending fixture', () => {
        withFakeReportScript('process.stderr.write("synthetic report failure\\n"); process.exit(1);', (reportScriptPath) => {
            const stderr = runCorpusFailure([
                CORPUS_CONFIG_PATH,
            ], {
                REPLAY_VALIDATION_REPORT_SCRIPT: reportScriptPath,
            });

            expect(stderr).toContain(`Fixture analysis-v3-real (${REAL_FIXTURE_PATH}) failed while running ${reportScriptPath}: synthetic report failure`);
        });
    });

    it('rejects partial report payloads that omit grading or warning metadata', () => {
        withFakeReportScript(`
            const fixturePath = process.argv.at(-1);
            process.stdout.write(JSON.stringify({
                fixturePath,
                fixture: { path: fixturePath, kind: 'file' },
                runtime: { mode: 'exact_replay_supported', unsupportedReasons: [] },
                summary: {
                    parityStatus: 'drift_detected',
                    emulationStatus: 'not_run',
                    firstOriginalDriftTime: 1710000000000,
                    firstOriginalDriftTimeIso: '2024-03-09T16:00:00.000Z'
                }
            }));
        `, (reportScriptPath) => {
            const stderr = runCorpusFailure([
                CORPUS_CONFIG_PATH,
            ], {
                REPLAY_VALIDATION_REPORT_SCRIPT: reportScriptPath,
            });

            expect(stderr).toContain(`Fixture analysis-v3-real (${REAL_FIXTURE_PATH}) is missing summary.warningSectionCounts from the report contract.`);
        });
    });
});
