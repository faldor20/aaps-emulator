#!/usr/bin/env node

import { readFile } from 'node:fs/promises';
import process from 'node:process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdir } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '..');
const DEFAULT_BASELINE_PATH = join(REPO_ROOT, 'test-data', 'replay-perf-baseline.json');
const DEFAULT_SCENARIOS = [
    { name: 'seeded-exact', fixturePath: join(REPO_ROOT, 'src', 'lib', 'fixtures', 'analysis-log.schema-v3.seeded.jsonl') },
    {
        name: 'seeded-override',
        fixturePath: join(REPO_ROOT, 'src', 'lib', 'fixtures', 'analysis-log.schema-v3.seeded.jsonl'),
        overrideStartTime: 1710000000000,
        overrideProfile: { sens: 38 },
    },
    { name: 'temp-basal-exact', fixturePath: join(REPO_ROOT, 'src', 'lib', 'fixtures', 'analysis-log.schema-v3.temp-basal.jsonl') },
    {
        name: 'temp-basal-override',
        fixturePath: join(REPO_ROOT, 'src', 'lib', 'fixtures', 'analysis-log.schema-v3.temp-basal.jsonl'),
        overrideStartTime: 1710000000000,
        overrideProfile: { sens: 38 },
    },
    { name: 'partial-seed-validation-only', fixturePath: join(REPO_ROOT, 'src', 'lib', 'fixtures', 'analysis-log.schema-v3.partial-seed.jsonl') },
    { name: 'determine-only-validation-only', fixturePath: join(REPO_ROOT, 'src', 'lib', 'fixtures', 'analysis-log.schema-v3.determine-only.jsonl') },
];

async function resolveViteNodePath() {
    const pnpmDir = join(REPO_ROOT, 'node_modules', '.pnpm');
    const entries = await readdir(pnpmDir, { withFileTypes: true });
    const match = entries
        .filter((entry) => entry.isDirectory() && entry.name.startsWith('vite-node@'))
        .map((entry) => join(pnpmDir, entry.name, 'node_modules', 'vite-node', 'vite-node.mjs'))
        .sort()[0];

    if (!match) {
        throw new Error('Could not locate vite-node runtime in node_modules/.pnpm');
    }

    return match;
}

function parseArgs(argv) {
    const args = [...argv];
    let command = 'measure';
    let baselinePath = DEFAULT_BASELINE_PATH;
    let warmupIterations = 3;
    let measurementIterations = 11;
    let sampleBatchCount = 9;

    for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];
        if (arg === 'measure' || arg === 'check') {
            command = arg;
            continue;
        }
        if (arg === '--baseline') {
            baselinePath = resolve(args[index + 1]);
            index += 1;
            continue;
        }
        if (arg === '--warmup') {
            warmupIterations = Number(args[index + 1]);
            index += 1;
            continue;
        }
        if (arg === '--iterations') {
            measurementIterations = Number(args[index + 1]);
            index += 1;
            continue;
        }
        if (arg === '--batch') {
            sampleBatchCount = Number(args[index + 1]);
            index += 1;
            continue;
        }
        throw new Error(`Unexpected argument: ${arg}`);
    }

    return { command, baselinePath, warmupIterations, measurementIterations, sampleBatchCount };
}

async function runWorker(warmupIterations, measurementIterations, sampleBatchCount) {
    const viteNodePath = await resolveViteNodePath();
    const workerPath = join(SCRIPT_DIR, 'replay-perf-worker.ts');
    const args = [viteNodePath, '--script', workerPath, '--warmup', String(warmupIterations), '--iterations', String(measurementIterations), '--batch', String(sampleBatchCount)];
    for (const scenario of DEFAULT_SCENARIOS) {
        const encodedProfile = scenario.overrideProfile ? encodeURIComponent(JSON.stringify(scenario.overrideProfile)) : '';
        args.push(`${scenario.name}=${scenario.fixturePath}=${scenario.overrideStartTime ?? ''}=${encodedProfile}`);
    }

    return await new Promise((resolvePromise, rejectPromise) => {
        const child = spawn(process.execPath, args, {
            cwd: REPO_ROOT,
            stdio: ['ignore', 'pipe', 'pipe'],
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
                rejectPromise(new Error(stderr.trim() || `vite-node exited with code ${code}`));
                return;
            }
            resolvePromise(JSON.parse(stdout));
        });
    });
}

function formatMs(value) {
    return Number(value.toFixed(3));
}

function formatRatio(value) {
    return value === undefined ? 'n/a' : `${(value * 100).toFixed(1)}%`;
}

function buildBaselineFromMeasurementRun(measurementRun) {
    return {
        version: 1,
        generatedAt: new Date().toISOString(),
        warmupIterations: measurementRun.warmupIterations,
        measurementIterations: measurementRun.measurementIterations,
        sampleBatchCount: measurementRun.sampleBatchCount,
        regressionThresholdRatio: 1.2,
        machine: measurementRun.machine,
        scenarios: measurementRun.measurements.map((measurement) => ({
            name: measurement.name,
            frameCount: measurement.frameCount,
            sampleBatchCount: measurement.sampleBatchCount,
            replayMedianMs: measurement.replayMedianMs,
            validationMedianMs: measurement.validationMedianMs,
            stateGrowth: measurement.stateGrowth,
        })),
    };
}

function baselineRefreshRequiredMessage() {
    return 'Baseline machine metadata differs from this machine. Refresh the baseline with `corepack pnpm run perf:replay` and update `test-data/replay-perf-baseline.json` if this machine should become the reference.';
}

function compareToBaseline(baseline, measurements, machine) {
    const comparableMachine = baseline.machine.hostname === machine.hostname
        && baseline.machine.platform === machine.platform
        && baseline.machine.arch === machine.arch
        && baseline.machine.nodeVersion === machine.nodeVersion;
    const threshold = baseline.regressionThresholdRatio;
    const baselineByName = new Map(baseline.scenarios.map((scenario) => [scenario.name, scenario]));

    return {
        comparableMachine,
        requiresBaselineRefresh: !comparableMachine,
        scenarios: measurements.map((measurement) => {
            const scenarioBaseline = baselineByName.get(measurement.name);
            if (!scenarioBaseline) {
                return { name: measurement.name, status: 'missing_baseline' };
            }

            if ((scenarioBaseline.sampleBatchCount ?? baseline.sampleBatchCount ?? 1) !== measurement.sampleBatchCount) {
                return { name: measurement.name, status: 'missing_baseline' };
            }

            const replayRatio = scenarioBaseline.replayMedianMs === 0 ? undefined : measurement.replayMedianMs / scenarioBaseline.replayMedianMs;
            const validationRatio = scenarioBaseline.validationMedianMs === 0 ? undefined : measurement.validationMedianMs / scenarioBaseline.validationMedianMs;
            const regressed = (replayRatio !== undefined && replayRatio > threshold) || (validationRatio !== undefined && validationRatio > threshold);

            return {
                name: measurement.name,
                status: regressed ? 'regressed' : 'pass',
                replayRatio,
                validationRatio,
            };
        }),
    };
}

async function main() {
    const { command, baselinePath, warmupIterations, measurementIterations, sampleBatchCount } = parseArgs(process.argv.slice(2));
    const measurementRun = await runWorker(warmupIterations, measurementIterations, sampleBatchCount);
    const baseline = buildBaselineFromMeasurementRun(measurementRun);

    if (command === 'measure') {
        console.log(JSON.stringify(baseline, null, 2));
        return;
    }

    const baselineJson = JSON.parse(await readFile(baselinePath, 'utf8'));
    const check = compareToBaseline(baselineJson, measurementRun.measurements, measurementRun.machine);

    const lines = [
        `Machine comparable: ${check.comparableMachine ? 'yes' : 'no'}`,
        `Baseline: ${baselinePath}`,
    ];

    if (!check.comparableMachine) {
        lines.push(baselineRefreshRequiredMessage());
    }

    for (const scenario of measurementRun.measurements) {
        const result = check.scenarios.find((entry) => entry.name === scenario.name);
        lines.push(`${scenario.name}: replay ${formatMs(scenario.replayMedianMs)}ms, validation ${formatMs(scenario.validationMedianMs)}ms, baseline status ${result?.status ?? 'missing'}`);
        if (result) {
            lines.push(`- replay ratio ${formatRatio(result.replayRatio)}, validation ratio ${formatRatio(result.validationRatio)}`);
        }
        lines.push(`- state growth max treatment counts og=${scenario.stateGrowth.maxOriginalTreatmentStoreCount} emu=${scenario.stateGrowth.maxEmulatedTreatmentStoreCount}, emulated growth=${scenario.stateGrowth.maxEmulatedHistoryGrowthCount}`);
    }

    console.log(lines.join('\n'));

    if (!check.comparableMachine) {
        process.exit(2);
    }

    if (check.scenarios.some((scenario) => scenario.status !== 'pass')) {
        process.exit(1);
    }
}

main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
});
