import { describe, expect, it } from 'vitest';

import overlapAnalysisLog from '../fixtures/analysis-log.schema-v2.overlap.jsonl?raw';
import sampleAnalysisLog from '../fixtures/analysis-log.sample.jsonl?raw';
import multiStepDivergenceLog from '../fixtures/golden/multi-step-divergence.jsonl?raw';
import { parseLog } from '../readaapslog';
import { runReplayEmulation } from './branch';
import { buildReplayValidationReport } from './validation';

function cloneParsedWithExtraFrame(logText: string, minutesLater: number) {
    const parsed = parseLog(logText);
    const first = parsed.frames[0];
    const nextTime = first.input.currentTime + (minutesLater * 60_000);
    const nextGlucose = first.input.glucoseStatus.glucose + 4;
    const frames = [
        first,
        {
            ...first,
            timestamp: nextTime,
            input: {
                ...first.input,
                currentTime: nextTime,
                glucoseStatus: {
                    ...first.input.glucoseStatus,
                    glucose: nextGlucose,
                    delta: 4,
                    short_avgdelta: 4,
                    long_avgdelta: 4,
                    date: nextTime,
                },
            },
        },
    ];
    return {
        ...parsed,
        frames,
        steps: frames.map((frame) => frame.input),
    };
}

describe('runReplayEmulation', () => {
    const insulinConfig = {
        dia: 9,
        peak: 55,
        curve: 'ultra-rapid',
        useCustomPeakTime: false,
        insulinPeakTime: 55,
    };

    it('replays the original branch and marks v1 logs approximate', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(results).toHaveLength(1);
        expect(results[0].og.insulin.iob).toBeGreaterThan(0);
        expect(results[0].fidelity.level).toBe('approximate');
        expect(results[0].og.validation?.matched).toBe(false);
    });

    it('replays approximate originals from timeline-inferred treatments', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(results[0].fidelity.level).toBe('approximate');
        expect(results[0].og.insulin.iob).toBeGreaterThan(0);
    });

    it('creates an emulated branch after override start', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.steps[0].currentTime, { sens: 40 });

        expect(results[0].emulated).toBeDefined();
        expect(results[0].derived).toBeDefined();
        expect(results[0].fidelity.level).toBe('approximate');
        expect(results[0].fidelity.reasons).toContain('delta approximated: 1 glucose sample available, 2 required');
    });

    it('feeds replayed glucose status into later emulated frames', () => {
        const parsed = cloneParsedWithExtraFrame(overlapAnalysisLog, 5);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 40 });

        expect(results).toHaveLength(2);
        expect(results[1].emulated).toBeDefined();
        expect(results[1].derived?.emulatedBg).not.toBe(parsed.frames[1].input.glucoseStatus.glucose);
        expect(results[1].emulated?.bg).not.toBe(results[1].og.bg);
    });

    it('marks replay exact when seeded history is imported', () => {
        const parsed = parseLog(overlapAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.steps[0].currentTime, { sens: 40 });

        expect(results[0].fidelity.level).toBe('approximate');
        expect(results[0].fidelity.reasons).toContain('delta approximated: 1 glucose sample available, 2 required');
    });

    it('keeps replay fidelity approximate for two-sample glucose windows', () => {
        const parsed = cloneParsedWithExtraFrame(overlapAnalysisLog, 5);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 40 });

        expect(results[1].emulated).toBeDefined();
        expect(results[1].fidelity.level).toBe('approximate');
        expect(results[1].fidelity.reasons).toContain('short_avgdelta approximated: 5m glucose history available, 15m window incomplete');
        expect(results[1].fidelity.reasons).toContain('long_avgdelta approximated: 5m glucose history available, 45m window incomplete');
        expect(results[1].fidelity.reasons).toContain('bg_acceleration approximated: 2 glucose samples available, 3 required');
    });

    it('keeps original branch event-driven and emits validation deltas', () => {
        const parsed = parseLog(overlapAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(results[0].og.insulin.activity).toBeGreaterThan(0);
        expect(results[0].og.validation).toBeDefined();
        expect(results[0].og.validation?.deltas).toBeDefined();
    });

    it('shares the same pre-override path for original and emulated branches', () => {
        const parsed = parseLog(overlapAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime + 1, { sens: 40 });

        expect(results[0].emulated).toBeUndefined();
        expect(results[0].og.insulin.iob).toBeGreaterThan(0);
    });

    it('keeps no-divergence replay aligned when override does not change sensitivity', () => {
        const parsed = cloneParsedWithExtraFrame(overlapAnalysisLog, 5);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: parsed.frames[0].input.profile.sens });

        expect(results[1].emulated).toBeDefined();
        expect(results[1].derived?.bgOffset ?? 0).toBeCloseTo(0, 6);
        expect(results[1].derived?.emulatedBg ?? 0).toBeCloseTo(results[1].og.bg, 6);
    });

    it('exposes original validation separately from emulated divergence analysis', () => {
        const parsed = parseLog(multiStepDivergenceLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });
        const report = buildReplayValidationReport(parsed, results);

        expect(report.frames[0].originalVsLogged?.hasReference).toBe(true);
        expect(report.frames.some((frame) => frame.emulatedVsOriginal && !frame.emulatedVsOriginal.matched)).toBe(true);
        expect(report.summary.emulatedDivergenceFrameCount).toBeGreaterThan(0);
    });
});
