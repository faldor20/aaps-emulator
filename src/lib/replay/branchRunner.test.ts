import { describe, expect, it } from 'vitest';

import seededLog from '../fixtures/analysis-log.schema-v2.seeded.jsonl?raw';
import sampleAnalysisLog from '../fixtures/analysis-log.sample.jsonl?raw';
import { parseLog } from '../readaapslog';
import { buildCanonicalReplayTimeline } from './timeline';
import { createInitialBranchState, runBranchFrame } from './branchRunner';

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

describe('branch runner', () => {
    it('derives current temp from replay history instead of frame snapshot', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const frame = parsed.frames[0];
        const seeded = parsed.replaySeed!;
        const state = createInitialBranchState({ ...seeded, currentTemp: { temp: 'absolute', duration: 0, rate: 9, minutesrunning: 0 } });

        const output = runBranchFrame({
            frame,
            frameIndex: 0,
            state,
            timeline: timeline.entries,
            insulinConfig,
            fidelity: parsed.fidelitySummary,
            mode: 'original',
        });

        expect(output.branch.insulin.iob).toBeGreaterThan(0);
        expect(output.state.activeTemp?.rate).toBe(1.25);
    });

    it('uses inferred treatments only in approximate original mode', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const timeline = buildCanonicalReplayTimeline(parsed);

        const output = runBranchFrame({
            frame: parsed.frames[0],
            frameIndex: 0,
            state: createInitialBranchState(parsed.replaySeed!),
            timeline: timeline.entries,
            insulinConfig,
            fidelity: parsed.fidelitySummary,
            mode: 'original',
        });

        expect(output.state.usedInferredEvents).toBeGreaterThan(0);
        expect(output.state.appliedTreatments.filter((entry) => entry.kind === 'inferred-treatment')).toHaveLength(2);
        expect(output.state.appliedTreatments.every((entry) => entry.kind !== 'treatment' || entry.payload.canonicalEvent !== undefined)).toBe(true);
    });

    it('skips inferred treatments in exact original mode', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);

        const output = runBranchFrame({
            frame: parsed.frames[0],
            frameIndex: 0,
            state: createInitialBranchState(parsed.replaySeed!),
            timeline: timeline.entries,
            insulinConfig,
            fidelity: parsed.fidelitySummary,
            mode: 'original',
        });

        expect(output.state.usedInferredEvents).toBe(0);
        expect(output.state.appliedTreatments.some((entry) => entry.kind === 'inferred-treatment')).toBe(false);
    });
});
