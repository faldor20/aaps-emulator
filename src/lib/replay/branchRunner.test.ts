import { describe, expect, it } from 'vitest';

import seededLog from '../fixtures/analysis-log.schema-v2.seeded.jsonl?raw';
import sampleAnalysisLog from '../fixtures/analysis-log.sample.jsonl?raw';
import { parseLog } from '../readaapslog';
import type { ReplayFrame, ReplayRuntimeSeed, ReplayTimelineEntry } from '../types';
import { buildCanonicalReplayTimeline } from './timeline';
import { advanceBranchStateToTime, appendResultEvents, applyTimelineEntriesToState, cloneBranchState, createInitialBranchState, deriveBranchStepInput, runBranchFrame, snapshotReplayStateFootprint } from './branchRunner';

function localTimestamp(hours: number, minutes: number): number {
    return new Date(2024, 2, 9, hours, minutes, 0, 0).getTime();
}

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

describe('branch runner', () => {
    function buildSeed(overrides: Partial<ReplayRuntimeSeed> = {}): ReplayRuntimeSeed {
        return {
            history: [],
            history24: [],
            currentTemp: { temp: 'absolute', duration: 0, rate: 0.95, minutesrunning: 0 },
            basalprofile: [
                { minutes: 0, rate: 0.9 },
                { minutes: 360, rate: 1.2 },
                { minutes: 480, rate: 0.7 },
            ],
            ...overrides,
        };
    }

    function buildFrame(currentTime: number, currentBasal: number): ReplayFrame {
        return {
            timestamp: currentTime,
            input: {
                glucoseStatus: {
                    glucose: 120,
                    noise: 0,
                    delta: 0,
                    short_avgdelta: 0,
                    long_avgdelta: 0,
                    date: currentTime,
                    dura_ISF_minutes: 0,
                    dura_ISF_average: 0,
                    useFSL1minuteRaw: false,
                    parabola_fit_correlation: 0,
                    parabola_fit_minutes: 0,
                    parabola_fit_last_delta: 0,
                    parabola_fit_next_delta: 0,
                    parabola_fit_a0: 0,
                    parabola_fit_a1: 0,
                    parabola_fit_a2: 0,
                    bg_acceleration: 0,
                },
                iobData: [{ iob: 0, basaliob: 0, bolussnooze: 0, activity: 0, lastBolusTime: 0, time: currentTime }],
                currentTemp: { temp: 'absolute', duration: 0, rate: currentBasal, minutesrunning: 0 },
                profile: {
                    current_basal: currentBasal,
                    basalprofile: [
                        { minutes: 0, rate: 0.9 },
                        { minutes: 360, rate: 1.2 },
                        { minutes: 480, rate: 0.7 },
                    ],
                    out_units: 'mg/dL',
                    target_bg: 100,
                    min_bg: 90,
                    max_bg: 110,
                    dia: 9,
                    peak: 55,
                    curve: 'ultra-rapid',
                    insulinPeakTime: 55,
                    useCustomPeakTime: false,
                } as any,
                mealData: { carbs: 0, mealCOB: 0, slopeFromMaxDeviation: 0, slopeFromMinDeviation: 0, lastBolusTime: 0, lastCarbTime: 0 },
                autosensData: { ratio: 1 },
                reservoirData: undefined,
                microBolusAllowed: false,
                smbAlwaysAllowed: false,
                currentTime,
                flatBGsDetected: false,
            },
            loggedResult: undefined,
        };
    }

    function buildBolusTimelineEntry(time: number): ReplayTimelineEntry {
        return {
            kind: 'loop_controlled_dosing',
            time,
            ingestOrder: 0,
            source: 'test',
            dedupeKey: `bolus|${time}`,
            payload: {
                historyItem: {
                    _type: 'Bolus',
                    amount: 0.4,
                    timestamp: new Date(time).toISOString(),
                    created_at: new Date(time).toISOString(),
                },
            },
        };
    }

    it('derives current temp from replay history instead of frame snapshot', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const frame = parsed.frames[0];
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }
        const seeded = parsed.replayRuntime.contract.seed;
        const state = createInitialBranchState({ ...seeded, currentTemp: { temp: 'absolute', duration: 0, rate: 9, minutesrunning: 0 } });
        const primedState = applyTimelineEntriesToState(state, timeline.loopControlledEntries.filter((entry) => entry.time === frame.timestamp), frame.input.profile);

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

    it('falls back to the scheduled basal when there is no history and no active temp', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 0.95);
        const state = createInitialBranchState(buildSeed());

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.currentTemp).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 1.2,
            minutesrunning: 0,
        });
    });

    it('falls back to the scheduled basal after an expired temp instead of zero', () => {
        const currentTime = localTimestamp(6, 45);
        const frame = buildFrame(currentTime, 0.95);
        const state = createInitialBranchState(buildSeed({
            history: [{ eventType: 'Temp Basal', rate: 1.4, duration: 30, timestamp: new Date(localTimestamp(6, 0)).toISOString() }],
        }));

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.currentTemp.duration).toBe(0);
        expect(step.currentTemp.rate).toBe(1.2);
    });

    it('prefers the active frame profile schedule over the seed schedule for fallback resolution', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 1.6);
        frame.input.profile = {
            ...frame.input.profile,
            current_basal: 1.6,
            basalprofile: [
                { minutes: 0, rate: 0.8 },
                { minutes: 360, rate: 1.6 },
            ],
        } as any;

        const state = createInitialBranchState(buildSeed({
            currentTemp: { temp: 'absolute', duration: 0, rate: 0.8, minutesrunning: 0 },
            basalprofile: [{ minutes: 0, rate: 0.8 }],
        }));

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.currentTemp).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 1.6,
            minutesrunning: 0,
        });
    });

    it('uses the target timestamp schedule boundary when applying replay state updates', () => {
        const currentTime = localTimestamp(8, 0);
        const frame = buildFrame(currentTime, 0.95);
        const state = createInitialBranchState(buildSeed());

        const advanced = advanceBranchStateToTime(
            state,
            [],
            currentTime,
            frame.input.profile,
            'original',
            { level: 'exact', reasons: [], codes: [] },
        );

        expect(advanced.activeTemp?.duration).toBe(0);
        expect(advanced.activeTemp?.rate).toBe(0.7);
    });

    it('recomputes applyTimelineEntriesToState neutral temps from the scheduled profile basal', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 0.95);
        const state = {
            ...createInitialBranchState(buildSeed({
                currentTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
            })),
            lastProcessedTime: currentTime,
            activeTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
        };

        const nextState = applyTimelineEntriesToState(state, [buildBolusTimelineEntry(currentTime)], frame.input.profile);

        expect(nextState.activeTemp).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 1.2,
            minutesrunning: 0,
        });
    });

    it('recomputes appendResultEvents neutral temps from the scheduled profile basal', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 0.95);
        const state = {
            ...createInitialBranchState(buildSeed({
                currentTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
            })),
            lastProcessedTime: currentTime,
            activeTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
        };

        const nextState = appendResultEvents(state, [buildBolusTimelineEntry(currentTime).payload.historyItem], frame.input.profile);

        expect(nextState.activeTemp).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 1.2,
            minutesrunning: 0,
        });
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
