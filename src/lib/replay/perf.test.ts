import { describe, expect, it } from 'vitest';

import multiStepDivergenceLog from '../fixtures/analysis-log.schema-v3.temp-basal.jsonl?raw';
import seededExactLog from '../fixtures/analysis-log.schema-v3.seeded.jsonl?raw';
import realAnalysisV3Log from '../../../test-data/analysis-v3.log?raw';
import { parseLog } from '../readaapslog';
import { runReplayEmulation } from './branch';
import { buildReplayValidationReport } from './validation';
import { assertBoundedReplayStateGrowth, compareReplayPerfToBaseline, summarizeReplayStateGrowth } from './perf';
import { seedBranchGlucoseStateFromSeed } from './glucoseReplay';

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

describe('replay performance and growth guards', () => {
    it('keeps replay state growth bounded for exact-v3 fixtures', () => {
        const fixtures = [seededExactLog, realAnalysisV3Log];

        fixtures.forEach((fixture) => {
            const parsed = parseLog(fixture);
            expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');

            const results = runReplayEmulation(parsed, insulinConfig);
            const growth = assertBoundedReplayStateGrowth(parsed, results);
            const report = buildReplayValidationReport(parsed, results);

            const seededGlucoseSampleCount = parsed.replayRuntime.mode === 'exact_replay_supported'
                ? seedBranchGlucoseStateFromSeed(parsed.replayRuntime.contract.seed.glucose).samples.length
                : 0;

            expect(growth.frameCount).toBe(parsed.frames.length);
            expect(growth.maxOriginalValidationCount).toBe(parsed.frames.length);
            expect(growth.maxOriginalGlucoseSampleCount).toBeLessThanOrEqual(
                seededGlucoseSampleCount + parsed.frames.length,
            );
            expect(report.summary.parityStatus).not.toBe('runtime_unsupported');
        });
    });

    it('keeps branch-local diagnostics compact enough for bounded-growth checks', () => {
        const parsed = parseLog(seededExactLog);
        const results = runReplayEmulation(parsed, insulinConfig);
        const serialized = JSON.stringify(results[0].diagnostics);

        expect(results[0].diagnostics?.originalContext).toBeDefined();
        expect(serialized).not.toContain('"sharedState":');
        expect(serialized).not.toContain('"glucoseSamples":');
        expect(serialized).not.toContain('"basalprofile":');
        expect(serialized).not.toContain('"treatmentStore":');
        expect(serialized).not.toContain('"appliedTreatments":');
    });

    it('counts only actual emulated branch execution in override scenarios', () => {
        const parsed = parseLog(multiStepDivergenceLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime + 1, { sens: 38 });
        const growth = assertBoundedReplayStateGrowth(parsed, results);

        expect(growth.frameCount).toBe(parsed.frames.length);
        expect(growth.executedEmulatedFrameCount).toBeGreaterThanOrEqual(0);
        expect(growth.executedEmulatedFrameCount).toBeLessThanOrEqual(parsed.frames.length);
    });

    it('derives the original treatment bound from nested insulin seed history', () => {
        const parsed = parseLog(seededExactLog);
        const results = runReplayEmulation(parsed, insulinConfig);
        const summary = summarizeReplayStateGrowth(results);

        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        const nestedHistoryBound = parsed.replayRuntime.contract.seed.insulin.history.length + parsed.replayRuntime.contract.loopEvents.length;
        expect(summary.maxOriginalTreatmentStoreCount).toBeLessThanOrEqual(nestedHistoryBound);
    });

    it('requires an explicit baseline refresh on machine mismatch', () => {
        const check = compareReplayPerfToBaseline({
            version: 1,
            generatedAt: '2026-03-13T00:00:00.000Z',
            warmupIterations: 1,
            measurementIterations: 1,
            sampleBatchCount: 1,
            regressionThresholdRatio: 1.2,
            machine: {
                hostname: 'other-machine',
                platform: 'linux',
                arch: 'x64',
                nodeVersion: 'v24.13.0',
            },
            scenarios: [],
        }, [], {
            hostname: 'nixos-lenovo-7',
            platform: 'linux',
            arch: 'x64',
            nodeVersion: 'v24.13.0',
        });

        expect(check.comparableMachine).toBe(false);
        expect(check.requiresBaselineRefresh).toBe(true);
    });

});
