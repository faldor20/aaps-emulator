import { readFile } from 'node:fs/promises';
import os from 'node:os';
import process from 'node:process';
import { performance } from 'node:perf_hooks';

import type { ReplayPerfMeasurement } from '../src/lib/replay/perf';

const DEFAULT_INSULIN_CONFIG = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

type ScenarioInput = {
    name: string;
    fixturePath: string;
    overrideStartTime?: number;
    overrideProfile?: Record<string, number>;
};

function scenarioSampleBatchCount(baseSampleBatchCount: number, runtimeMode: string): number {
    return runtimeMode === 'validation_only_unsupported'
        ? baseSampleBatchCount * 200
        : baseSampleBatchCount;
}

function parseArgs(argv: string[]): { scenarios: ScenarioInput[]; warmupIterations: number; measurementIterations: number; sampleBatchCount: number } {
    const args = argv.slice(2);
    const scenarios: ScenarioInput[] = [];
    let warmupIterations = 3;
    let measurementIterations = 11;
    let sampleBatchCount = 9;

    for (let index = 0; index < args.length; index += 1) {
        const arg = args[index];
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

        const [name, fixturePath, overrideStartValue, overrideProfileValue] = arg.split('=', 4);
        if (!name || !fixturePath) {
            throw new Error(`Invalid scenario argument: ${arg}`);
        }
        scenarios.push({
            name,
            fixturePath,
            overrideStartTime: overrideStartValue ? Number(overrideStartValue) : undefined,
            overrideProfile: overrideProfileValue ? JSON.parse(decodeURIComponent(overrideProfileValue)) as Record<string, number> : undefined,
        });
    }

    if (scenarios.length === 0) {
        throw new Error('At least one scenario must be provided');
    }

    return { scenarios, warmupIterations, measurementIterations, sampleBatchCount };
}

async function main() {
    const { scenarios, warmupIterations, measurementIterations, sampleBatchCount } = parseArgs(process.argv);

    console.log = () => {};
    console.warn = () => {};

    const [{ parseLog }, { runReplayEmulation }, { buildReplayValidationReport }, replayPerf] = await Promise.all([
        import('../src/lib/readaapslog'),
        import('../src/lib/replay/branch'),
        import('../src/lib/replay/validation'),
        import('../src/lib/replay/perf'),
    ]);

    const measurements: ReplayPerfMeasurement[] = [];
    for (const scenario of scenarios) {
        const logText = await readFile(scenario.fixturePath, 'utf8');
        const parsed = parseLog(logText);
        const effectiveSampleBatchCount = scenarioSampleBatchCount(sampleBatchCount, parsed.replayRuntime.mode);

        for (let index = 0; index < warmupIterations; index += 1) {
            for (let batchIndex = 0; batchIndex < effectiveSampleBatchCount; batchIndex += 1) {
                const warmupResults = runReplayEmulation(parsed, DEFAULT_INSULIN_CONFIG, scenario.overrideStartTime, scenario.overrideProfile);
                buildReplayValidationReport(parsed, warmupResults);
            }
        }

        const replayMs: number[] = [];
        const validationMs: number[] = [];
        let latestResults = runReplayEmulation(parsed, DEFAULT_INSULIN_CONFIG, scenario.overrideStartTime, scenario.overrideProfile);
        let stateGrowth = replayPerf.assertBoundedReplayStateGrowth(parsed, latestResults);

        for (let index = 0; index < measurementIterations; index += 1) {
            const replayStart = performance.now();
            let replayResults = latestResults;
            for (let batchIndex = 0; batchIndex < effectiveSampleBatchCount; batchIndex += 1) {
                replayResults = runReplayEmulation(parsed, DEFAULT_INSULIN_CONFIG, scenario.overrideStartTime, scenario.overrideProfile);
            }
            const replayDuration = performance.now() - replayStart;

            const validationStart = performance.now();
            for (let batchIndex = 0; batchIndex < effectiveSampleBatchCount; batchIndex += 1) {
                buildReplayValidationReport(parsed, replayResults);
            }
            const validationDuration = performance.now() - validationStart;

            replayMs.push(replayDuration);
            validationMs.push(validationDuration);
            latestResults = replayResults;
            stateGrowth = replayPerf.assertBoundedReplayStateGrowth(parsed, replayResults);
        }

        measurements.push({
            name: scenario.name,
            frameCount: parsed.frames.length,
            sampleBatchCount: effectiveSampleBatchCount,
            replayMs,
            validationMs,
            replayMedianMs: replayPerf.median(replayMs),
            validationMedianMs: replayPerf.median(validationMs),
            stateGrowth,
        });
    }

    process.stdout.write(JSON.stringify({
        warmupIterations,
        measurementIterations,
        sampleBatchCount,
        machine: {
            hostname: os.hostname(),
            platform: process.platform,
            arch: process.arch,
            nodeVersion: process.version,
        },
        measurements,
    }));
}

main().catch((error) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
});
