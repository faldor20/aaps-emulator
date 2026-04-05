import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT_PATH = resolve(dirname(fileURLToPath(import.meta.url)), 'replay-perf-report.mjs');
const PROJECT_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PERF_RUNTIME = 'node';
const FAST_ARGS = ['--warmup', '0', '--iterations', '1', '--batch', '1'];
const EXPECTED_SCENARIO_NAMES = [
    'analysis-v3-real',
    'seeded-exact',
    'seeded-override',
    'temp-basal-exact',
    'temp-basal-override',
    'partial-seed-validation-only',
    'determine-only-validation-only',
];

function parseJsonFromCli(stdout) {
    const jsonStart = stdout.indexOf('{');
    return JSON.parse(jsonStart >= 0 ? stdout.slice(jsonStart) : stdout);
}

function runPerfResult(args) {
    return spawnSync(PERF_RUNTIME, [SCRIPT_PATH, ...args], {
        cwd: PROJECT_ROOT,
        encoding: 'utf8',
    });
}

function runPerfMeasure() {
    const result = runPerfResult(['measure', ...FAST_ARGS]);
    if (result.status !== 0) {
        throw new Error(result.stderr || result.stdout || `perf measure exited with status ${result.status}`);
    }

    return parseJsonFromCli(result.stdout);
}

function withBaselineFile(baseline, callback) {
    const tempDir = mkdtempSync(join(tmpdir(), 'replay-perf-report-'));
    const baselinePath = join(tempDir, 'baseline.json');
    writeFileSync(baselinePath, typeof baseline === 'string' ? baseline : JSON.stringify(baseline, null, 2));

    try {
        return callback(baselinePath);
    } finally {
        rmSync(tempDir, { recursive: true, force: true });
    }
}

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

let cachedMeasuredBaseline;
function getMeasuredBaseline() {
    cachedMeasuredBaseline ??= runPerfMeasure();
    return clone(cachedMeasuredBaseline);
}

/**
 * The CLI tests run the real replay worker with a deliberately tiny iteration
 * count so we exercise the actual baseline/check path without turning the suite
 * into a long-running benchmark.
 */
describe('replay-perf-report script', () => {
    it('measures the curated scenario set including the independent real replay path', () => {
        const baseline = getMeasuredBaseline();

        expect(baseline.version).toBe(1);
        expect(baseline.warmupIterations).toBe(0);
        expect(baseline.measurementIterations).toBe(1);
        expect(baseline.sampleBatchCount).toBe(1);
        expect(baseline.scenarios.map((scenario) => scenario.name)).toEqual(EXPECTED_SCENARIO_NAMES);
        expect(baseline.scenarios.find((scenario) => scenario.name === 'analysis-v3-real')).toMatchObject({
            frameCount: expect.any(Number),
            sampleBatchCount: 1,
            replayMedianMs: expect.any(Number),
            validationMedianMs: expect.any(Number),
        });
    });

    it('passes a freshly measured baseline when the threshold is refreshed honestly', () => {
        const baseline = getMeasuredBaseline();
        baseline.regressionThresholdRatio = 100;

        withBaselineFile(baseline, (baselinePath) => {
            const result = runPerfResult(['check', '--baseline', baselinePath, ...FAST_ARGS]);

            expect(result.status).toBe(0);
            expect(result.stdout).toContain('Machine comparable: yes');
            expect(result.stdout).toContain('analysis-v3-real: replay');
            expect(result.stdout).toContain('baseline status pass');
        });
    });

    it('fails when the baseline is missing the current real-path scenario', () => {
        const baseline = getMeasuredBaseline();
        baseline.regressionThresholdRatio = 100;
        baseline.scenarios = baseline.scenarios.filter((scenario) => scenario.name !== 'analysis-v3-real');

        withBaselineFile(baseline, (baselinePath) => {
            const result = runPerfResult(['check', '--baseline', baselinePath, ...FAST_ARGS]);

            expect(result.status).toBe(1);
            expect(result.stdout).toContain('analysis-v3-real: replay');
            expect(result.stdout).toContain('baseline status missing_baseline');
        });
    });

    it('fails when the saved baseline still contains stale scenarios', () => {
        const baseline = getMeasuredBaseline();
        baseline.regressionThresholdRatio = 100;
        baseline.scenarios.push({
            ...baseline.scenarios[0],
            name: 'retired-scenario',
        });

        withBaselineFile(baseline, (baselinePath) => {
            const result = runPerfResult(['check', '--baseline', baselinePath, ...FAST_ARGS]);

            expect(result.status).toBe(1);
            expect(result.stdout).toContain('Baseline has stale scenarios not present in the current measurement: retired-scenario');
        });
    });

    it('requires a baseline refresh when machine metadata does not match', () => {
        const baseline = getMeasuredBaseline();
        baseline.regressionThresholdRatio = 100;
        baseline.machine.hostname = 'different-host';

        withBaselineFile(baseline, (baselinePath) => {
            const result = runPerfResult(['check', '--baseline', baselinePath, ...FAST_ARGS]);

            expect(result.status).toBe(2);
            expect(result.stdout).toContain('Machine comparable: no');
            expect(result.stdout).toContain('Refresh the baseline');
        });
    });

    it('rejects malformed saved baselines with a clear contract error', () => {
        withBaselineFile('{"version":1}', (baselinePath) => {
            const result = runPerfResult(['check', '--baseline', baselinePath, ...FAST_ARGS]);

            expect(result.status).toBe(1);
            expect(result.stderr).toContain(`Baseline ${baselinePath} is invalid: baseline.generatedAt must be a non-empty string.`);
        });
    });
});
