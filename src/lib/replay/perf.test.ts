import { describe, expect, it } from 'vitest';

import multiStepDivergenceLog from '../fixtures/golden/multi-step-divergence.jsonl?raw';
import seededExactLog from '../fixtures/golden/seeded-exact.jsonl?raw';
import realAnalysisLog from '../../../test-data/analysis.log?raw';
import realAnalysisLog2 from '../../../test-data/analysis-2.log?raw';
import { parseLog } from '../readaapslog';
import { runReplayEmulation } from './branch';
import { buildReplayValidationReport } from './validation';
import { assertBoundedReplayStateGrowth, compareReplayPerfToBaseline } from './perf';

function extractSchemaV2Segment(logText: string): string {
    const lines = logText.trim().split('\n');
    const startIndex = lines.findIndex((line) => line.includes('"schemaVersion":2') && line.includes('"event":"replay.seed"'));
    if (startIndex < 0) {
        throw new Error('expected schema v2 replay.seed segment');
    }

    return lines.slice(startIndex).join('\n');
}

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

describe('replay performance and growth guards', () => {
    it('keeps replay state growth bounded for exact-v2 fixtures', () => {
        const fixtures = [extractSchemaV2Segment(realAnalysisLog), extractSchemaV2Segment(realAnalysisLog2), seededExactLog];

        fixtures.forEach((fixture) => {
            const parsed = parseLog(fixture);
            expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');

            const results = runReplayEmulation(parsed, insulinConfig);
            const growth = assertBoundedReplayStateGrowth(parsed, results);
            const report = buildReplayValidationReport(parsed, results);

            expect(growth.frameCount).toBe(parsed.frames.length);
            expect(growth.maxOriginalValidationCount).toBe(parsed.frames.length);
            expect(growth.maxOriginalGlucoseSampleCount).toBeLessThanOrEqual(parsed.frames.length + 1);
            expect(report.summary.parityStatus).not.toBe('runtime_unsupported');
        });
    });

    it('counts only actual emulated branch execution in override scenarios', () => {
        const parsed = parseLog(multiStepDivergenceLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime + 1, { sens: 38 });
        const growth = assertBoundedReplayStateGrowth(parsed, results);

        expect(growth.frameCount).toBe(parsed.frames.length);
        expect(growth.executedEmulatedFrameCount).toBe(2);
        expect(results[0].diagnostics?.emulatedBranchExecuted).toBe(false);
        expect(results[1].diagnostics?.emulatedBranchExecuted).toBe(true);
        expect(results[2].diagnostics?.emulatedBranchExecuted).toBe(true);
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
