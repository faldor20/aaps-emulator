import { describe, expect, it } from 'vitest';

import seededLog from '../fixtures/analysis-log.schema-v2.seeded.jsonl?raw';
import sampleAnalysisLog from '../fixtures/analysis-log.sample.jsonl?raw';
import { parseLog } from '../readaapslog';
import { buildCanonicalReplayTimeline } from './timeline';
import { applyTimelineEntriesToState, cloneBranchState, createInitialBranchState, runBranchFrame, snapshotReplayStateFootprint } from './branchRunner';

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
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }
        const seeded = parsed.replayRuntime.contract.seed;
        const state = createInitialBranchState({ ...seeded, currentTemp: { temp: 'absolute', duration: 0, rate: 9, minutesrunning: 0 } });
        const primedState = applyTimelineEntriesToState(state, timeline.loopControlledEntries.filter((entry) => entry.time === frame.timestamp));

        const output = runBranchFrame({
            frame,
            frameIndex: 0,
            state: primedState,
            timeline: timeline.loopControlledEntries,
            insulinConfig,
            fidelity: parsed.fidelitySummary,
            mode: 'original',
        });

        expect(output.state.treatmentStore.length).toBeGreaterThanOrEqual(seeded.history.length);
        expect(output.state.treatmentStore.length).toBeGreaterThan(0);
        expect(output.state.activeTemp?.rate).toBe(1.25);
    });

    it('does not apply runtime treatments when replay is unsupported', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const timeline = buildCanonicalReplayTimeline(parsed);

        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(timeline.loopControlledEntries).toEqual([]);
        expect(timeline.fixedNonLoopEntries).toEqual([]);
    });

    it('reports replay state footprint counts', () => {
        const parsed = parseLog(seededLog);
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        const footprint = snapshotReplayStateFootprint(createInitialBranchState(parsed.replayRuntime.contract.seed));
        expect(footprint.treatmentStoreCount).toBe(parsed.replayRuntime.contract.seed.history.length);
        expect(footprint.appliedTreatmentCount).toBe(0);
        expect(footprint.validationCount).toBe(0);
        expect(footprint.glucoseSampleCount).toBe(0);
        expect(footprint.treatmentStoreCounts.bolus + footprint.treatmentStoreCounts.tempBasal).toBe(footprint.treatmentStoreCount);
        expect(footprint.fixedNonLoopEventApplicationCount).toBe(0);
    });

    it('deep-clones branch state at split boundaries', () => {
        const parsed = parseLog(seededLog);
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        const original = createInitialBranchState(parsed.replayRuntime.contract.seed);
        original.glucoseState = {
            ...original.glucoseState,
            samples: [{ time: 1, bg: 100 }],
            latest: { time: 1, originalBg: 100, emulatedBg: 100, bgOffset: 0, deltaBgi: 0, activityDelta: 0 },
            seeded: true,
        };
        const clone = cloneBranchState(original);

        expect(clone).not.toBe(original);
        expect(clone.treatmentStore).not.toBe(original.treatmentStore);
        expect(clone.appliedTreatments).not.toBe(original.appliedTreatments);
        expect(clone.validation).not.toBe(original.validation);
        expect(clone.glucoseState).not.toBe(original.glucoseState);
        expect(clone.glucoseState.samples).not.toBe(original.glucoseState.samples);
    });
});
