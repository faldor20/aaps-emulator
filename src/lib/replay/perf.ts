import { seedBranchGlucoseStateFromSeed } from './glucoseReplay';
import type { EmulationResult, ParsedAnalysisLog } from '../types';

export type ReplayStateGrowthSummary = {
    frameCount: number;
    executedEmulatedFrameCount: number;
    maxOriginalTreatmentStoreCount: number;
    maxEmulatedTreatmentStoreCount: number;
    maxOriginalAppliedTreatmentCount: number;
    maxEmulatedAppliedTreatmentCount: number;
    maxOriginalValidationCount: number;
    maxEmulatedValidationCount: number;
    maxOriginalGlucoseSampleCount: number;
    maxEmulatedGlucoseSampleCount: number;
    maxEmulatedHistoryGrowthCount: number;
};

export type ReplayPerfMeasurement = {
    name: string;
    frameCount: number;
    sampleBatchCount: number;
    replayMs: number[];
    validationMs: number[];
    replayMedianMs: number;
    validationMedianMs: number;
    stateGrowth: ReplayStateGrowthSummary;
};

export type ReplayPerfBaselineMetadata = {
    hostname: string;
    platform: string;
    arch: string;
    nodeVersion: string;
};

export type ReplayPerfBaselineScenario = {
    name: string;
    frameCount: number;
    sampleBatchCount: number;
    replayMedianMs: number;
    validationMedianMs: number;
    stateGrowth: ReplayStateGrowthSummary;
};

export type ReplayPerfBaseline = {
    version: 1;
    generatedAt: string;
    warmupIterations: number;
    measurementIterations: number;
    sampleBatchCount: number;
    regressionThresholdRatio: number;
    machine: ReplayPerfBaselineMetadata;
    scenarios: ReplayPerfBaselineScenario[];
};

export type ReplayPerfCheckScenario = {
    name: string;
    status: 'pass' | 'regressed' | 'missing_baseline';
    replayRatio?: number;
    validationRatio?: number;
};

export type ReplayPerfCheckResult = {
    comparableMachine: boolean;
    requiresBaselineRefresh: boolean;
    scenarios: ReplayPerfCheckScenario[];
};

export function baselineRefreshRequiredMessage(): string {
    return 'Baseline machine metadata differs from this machine. Refresh the baseline with `corepack pnpm run perf:replay` and update `test-data/replay-perf-baseline.json` if this machine should become the reference.';
}

function sortNumbers(values: readonly number[]): number[] {
    return [...values].sort((left, right) => left - right);
}

export function median(values: readonly number[]): number {
    if (values.length === 0) {
        return 0;
    }

    const sorted = sortNumbers(values);
    const middle = Math.floor(sorted.length / 2);
    return sorted.length % 2 === 0
        ? (sorted[middle - 1] + sorted[middle]) / 2
        : sorted[middle];
}

export function summarizeReplayStateGrowth(results: readonly EmulationResult[]): ReplayStateGrowthSummary {
    return results.reduce<ReplayStateGrowthSummary>((summary, result) => ({
        frameCount: summary.frameCount + 1,
        executedEmulatedFrameCount: summary.executedEmulatedFrameCount + (result.diagnostics?.emulatedBranchExecuted ? 1 : 0),
        maxOriginalTreatmentStoreCount: Math.max(summary.maxOriginalTreatmentStoreCount, result.diagnostics?.originalState.treatmentStoreCount ?? 0),
        maxEmulatedTreatmentStoreCount: Math.max(summary.maxEmulatedTreatmentStoreCount, result.diagnostics?.emulatedState.treatmentStoreCount ?? 0),
        maxOriginalAppliedTreatmentCount: Math.max(summary.maxOriginalAppliedTreatmentCount, result.diagnostics?.originalState.appliedTreatmentCount ?? 0),
        maxEmulatedAppliedTreatmentCount: Math.max(summary.maxEmulatedAppliedTreatmentCount, result.diagnostics?.emulatedState.appliedTreatmentCount ?? 0),
        maxOriginalValidationCount: Math.max(summary.maxOriginalValidationCount, result.diagnostics?.originalState.validationCount ?? 0),
        maxEmulatedValidationCount: Math.max(summary.maxEmulatedValidationCount, result.diagnostics?.emulatedState.validationCount ?? 0),
        maxOriginalGlucoseSampleCount: Math.max(summary.maxOriginalGlucoseSampleCount, result.diagnostics?.originalState.glucoseSampleCount ?? 0),
        maxEmulatedGlucoseSampleCount: Math.max(summary.maxEmulatedGlucoseSampleCount, result.diagnostics?.emulatedState.glucoseSampleCount ?? 0),
        maxEmulatedHistoryGrowthCount: Math.max(summary.maxEmulatedHistoryGrowthCount, result.diagnostics?.emulatedHistoryGrowthCount ?? 0),
    }), {
        frameCount: 0,
        executedEmulatedFrameCount: 0,
        maxOriginalTreatmentStoreCount: 0,
        maxEmulatedTreatmentStoreCount: 0,
        maxOriginalAppliedTreatmentCount: 0,
        maxEmulatedAppliedTreatmentCount: 0,
        maxOriginalValidationCount: 0,
        maxEmulatedValidationCount: 0,
        maxOriginalGlucoseSampleCount: 0,
        maxEmulatedGlucoseSampleCount: 0,
        maxEmulatedHistoryGrowthCount: 0,
    });
}

export function assertBoundedReplayStateGrowth(parsedLog: ParsedAnalysisLog, results: readonly EmulationResult[]): ReplayStateGrowthSummary {
    const summary = summarizeReplayStateGrowth(results);
    const maxOriginalHistoryCount = parsedLog.replayRuntime.mode === 'exact_replay_supported'
        ? parsedLog.replayRuntime.contract.seed.insulin.history.length + parsedLog.replayRuntime.contract.loopEvents.length
        : 0;
    const seededGlucoseSampleCount = parsedLog.replayRuntime.mode === 'exact_replay_supported'
        ? seedBranchGlucoseStateFromSeed(parsedLog.replayRuntime.contract.seed.glucose).samples.length
        : 0;

    let executedEmulatedFrameCount = 0;
    for (const [index, result] of results.entries()) {
        const diagnostics = result.diagnostics;
        if (!diagnostics) {
            continue;
        }

        if (diagnostics.originalState.validationCount !== index + 1) {
            throw new Error(`Original validation count drifted at frame ${index}: expected ${index + 1}, got ${diagnostics.originalState.validationCount}`);
        }

        // Replay now seeds the full imported glucose window so the first replayed frame
        // can preserve delta/avg trend fields. Growth is still bounded, but the honest
        // cap starts at the seeded window size rather than a single anchor sample.
        const maxOriginalGlucoseSampleCount = seededGlucoseSampleCount + diagnostics.originalState.glucoseEventApplicationCount;
        if (diagnostics.originalState.glucoseSampleCount > maxOriginalGlucoseSampleCount) {
            throw new Error(
                `Original glucose samples grew unexpectedly at frame ${index}: got ${diagnostics.originalState.glucoseSampleCount}, expected <= ${maxOriginalGlucoseSampleCount}`,
            );
        }

        if (parsedLog.replayRuntime.mode === 'exact_replay_supported' && diagnostics.originalState.treatmentStoreCount > maxOriginalHistoryCount) {
            throw new Error(`Original treatment store exceeded imported replay history at frame ${index}: got ${diagnostics.originalState.treatmentStoreCount}, expected <= ${maxOriginalHistoryCount}`);
        }

        if (diagnostics.emulatedBranchExecuted) {
            executedEmulatedFrameCount += 1;
        }

        const maxEmulatedGrowthCount = executedEmulatedFrameCount * 2;
        if (diagnostics.emulatedHistoryGrowthCount > maxEmulatedGrowthCount) {
            throw new Error(`Emulated treatment growth exceeded deterministic bound at frame ${index}: got ${diagnostics.emulatedHistoryGrowthCount}, expected <= ${maxEmulatedGrowthCount}`);
        }

        if (diagnostics.emulatedState.validationCount > index + 1) {
            throw new Error(`Emulated validation count grew unexpectedly at frame ${index}: got ${diagnostics.emulatedState.validationCount}`);
        }

        if (diagnostics.emulatedBranchExecuted) {
            const maxEmulatedGlucoseSampleCount = seededGlucoseSampleCount
                + diagnostics.emulatedState.glucoseEventApplicationCount
                + executedEmulatedFrameCount;
            if (diagnostics.emulatedState.glucoseSampleCount > maxEmulatedGlucoseSampleCount) {
                throw new Error(
                    `Emulated glucose samples grew unexpectedly at frame ${index}: got ${diagnostics.emulatedState.glucoseSampleCount}, expected <= ${maxEmulatedGlucoseSampleCount}`,
                );
            }
        }
    }

    return summary;
}

export function buildReplayPerfBaseline(
    measurements: readonly ReplayPerfMeasurement[],
    metadata: ReplayPerfBaselineMetadata,
    warmupIterations: number,
    measurementIterations: number,
    regressionThresholdRatio: number,
): ReplayPerfBaseline {
    return {
        version: 1,
        generatedAt: new Date().toISOString(),
        warmupIterations,
        measurementIterations,
        sampleBatchCount: measurements[0]?.sampleBatchCount ?? 1,
        regressionThresholdRatio,
        machine: metadata,
        scenarios: measurements.map((measurement) => ({
            name: measurement.name,
            frameCount: measurement.frameCount,
            sampleBatchCount: measurement.sampleBatchCount,
            replayMedianMs: measurement.replayMedianMs,
            validationMedianMs: measurement.validationMedianMs,
            stateGrowth: measurement.stateGrowth,
        })),
    };
}

export function isComparablePerfMachine(baseline: ReplayPerfBaseline, current: ReplayPerfBaselineMetadata): boolean {
    return baseline.machine.hostname === current.hostname
        && baseline.machine.platform === current.platform
        && baseline.machine.arch === current.arch
        && baseline.machine.nodeVersion === current.nodeVersion;
}

export function compareReplayPerfToBaseline(
    baseline: ReplayPerfBaseline,
    measurements: readonly ReplayPerfMeasurement[],
    metadata: ReplayPerfBaselineMetadata,
): ReplayPerfCheckResult {
    const comparableMachine = isComparablePerfMachine(baseline, metadata);
    const baselineByName = new Map(baseline.scenarios.map((scenario) => [scenario.name, scenario]));
    const threshold = baseline.regressionThresholdRatio;

    return {
        comparableMachine,
        requiresBaselineRefresh: !comparableMachine,
        scenarios: measurements.map((measurement) => {
            const scenarioBaseline = baselineByName.get(measurement.name);
            if (!scenarioBaseline) {
                return {
                    name: measurement.name,
                    status: 'missing_baseline',
                };
            }

            if ((scenarioBaseline.sampleBatchCount ?? baseline.sampleBatchCount ?? 1) !== measurement.sampleBatchCount) {
                return {
                    name: measurement.name,
                    status: 'missing_baseline',
                };
            }

            const replayRatio = scenarioBaseline.replayMedianMs === 0 ? undefined : measurement.replayMedianMs / scenarioBaseline.replayMedianMs;
            const validationRatio = scenarioBaseline.validationMedianMs === 0 ? undefined : measurement.validationMedianMs / scenarioBaseline.validationMedianMs;
            const exceedsThreshold = (replayRatio !== undefined && replayRatio > threshold)
                || (validationRatio !== undefined && validationRatio > threshold);

            return {
                name: measurement.name,
                status: exceedsThreshold ? 'regressed' : 'pass',
                replayRatio,
                validationRatio,
            };
        }),
    };
}
