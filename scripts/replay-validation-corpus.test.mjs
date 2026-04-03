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

describe('replay-validation-corpus script', () => {
    it('runs the seeded real baseline through the aggregate report contract', () => {
        const corpus = runCorpusJson(['--json', CORPUS_CONFIG_PATH]);

        expect(corpus.summary).toEqual({
            totalFixtures: 1,
            passedFixtures: 1,
            failedFixtures: 0,
        });
        expect(corpus.fixtures).toHaveLength(1);
        expect(corpus.fixtures[0]).toMatchObject({
            id: 'analysis-v3-real',
            fixturePath: REAL_FIXTURE_PATH,
            provenance: {
                kind: 'real',
                label: 'Current real supported v3 fixture',
            },
            expected: {
                runtimeMode: 'exact_replay_supported',
                parityStatus: 'drift_detected',
                emulationStatus: 'not_run',
                gradeBand: 'out_of_band',
            },
            actual: {
                fixtureKind: 'file',
                runtimeMode: 'exact_replay_supported',
                parityStatus: 'drift_detected',
                emulationStatus: 'not_run',
                gradeBand: 'out_of_band',
                gradeSource: 'shared_validation_thresholds',
            },
            passed: true,
            failures: [],
        });
        expect(corpus.fixtures[0].actual.firstOriginalDriftTimeIso).toBeTruthy();
        expect(corpus.fixtures[0].actual.warningSectionCounts.originalParity).toBeGreaterThan(0);
    });

    it('fails fast when expected status fields are missing from corpus metadata', () => {
        withCorpusConfig({
            version: 1,
            fixtures: [
                {
                    id: 'missing-parity',
                    fixturePath: REAL_FIXTURE_PATH,
                    provenance: { kind: 'real', label: 'broken manifest' },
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
                    provenance: { kind: 'real', label: 'broken manifest' },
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
                    provenance: { kind: 'real', label: 'broken manifest' },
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
                    provenance: { kind: 'real', label: 'deliberate mismatch' },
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
