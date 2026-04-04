import { describe, expect, it } from 'vitest';

import seededLog from '../fixtures/analysis-log.schema-v3.seeded.jsonl?raw';
import determineOnlyLog from '../fixtures/analysis-log.schema-v3.determine-only.jsonl?raw';
import v3FoundationLog from '../fixtures/analysis-log.schema-v3.foundation.jsonl?raw';
import { parseLog } from '../readaapslog';
import { branchGlucoseReplayMode } from './glucoseReplay';
import type { ReplayFrame, ReplayFixedNonLoopEventEntry, ReplayEventProvenance, ReplayRuntimeSeed, ReplayTimeline, ReplayTimelineEntry } from '../types';
import { buildCanonicalReplayTimeline } from './timeline';
import { advanceBranchStateToTime, appendResultEvents, applyTimelineEntriesToState, cloneBranchState, createInitialBranchState, deriveBranchStepInput, runBranchFrame, snapshotReplayBranchContext, snapshotReplayStateFootprint } from './branchRunner';
import { applyFixedEvent, syncBranchGlucoseStateFromShared } from './sharedState';

function buildSeedCheckpoint(timestamp: number) {
    return {
        family: 'checkpoint_seed' as const,
        kind: 'replay_seed' as const,
        timestamp,
        timestampIso: new Date(timestamp).toISOString(),
        source: 'test-seed',
        coverage: {
            insulinHistory: 'complete' as const,
            insulinHistory24h: 'complete' as const,
            currentTemp: 'complete' as const,
            extendedBolus: 'missing' as const,
            basalProfile: 'complete' as const,
            glucoseHistory: 'complete' as const,
            mealState: 'complete' as const,
            tempTargets: 'complete' as const,
            runningMode: 'complete' as const,
            sensitivityState: 'missing' as const,
            activityState: 'missing' as const,
            pumpEnactment: 'missing' as const,
        },
        continuity: { reason: 'export_start' as const },
        isBootstrap: true,
        payload: {} as any,
        provenance: {
            source: 'replay.seed' as const,
            rawEvent: '{}',
            schemaVersion: 3,
            line: 1,
            ingestOrder: 0,
            sourceName: 'test',
            sourceOrder: 0,
        },
    };
}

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
    function emptyTimeline(): ReplayTimeline {
        return {
            loopControlledEntries: [],
            loopControlledRangesByTime: new Map(),
            fixedNonLoopEntries: [],
            fixedNonLoopRangesByTime: new Map(),
            glucoseEntries: [],
            glucoseRangesByTime: new Map(),
            pumpEnactEntries: [],
            pumpEnactRangesByTime: new Map(),
        };
    }

    function buildSeed(overrides: Partial<ReplayRuntimeSeed> = {}): ReplayRuntimeSeed {
        return {
            checkpoint: buildSeedCheckpoint(localTimestamp(6, 0)),
            profile: {
                basalprofile: [
                    { minutes: 0, rate: 0.9 },
                    { minutes: 360, rate: 1.2 },
                    { minutes: 480, rate: 0.7 },
                ],
                current_basal: 0.95,
                target_bg: 100,
                min_bg: 90,
                max_bg: 110,
                sens: 45,
                carb_ratio: 9,
                dia: 9,
                profile: { target_bg: 100, sens: 45 },
            },
            glucose: {
                atTime: localTimestamp(6, 0),
                glucoseStatus: {
                    glucose: 120,
                    noise: 0,
                    delta: 0,
                    short_avgdelta: 0,
                    long_avgdelta: 0,
                    date: localTimestamp(6, 0),
                },
                history: [],
            },
            insulin: {
                history: [],
                history24: [],
                currentTemp: { temp: 'absolute', duration: 0, rate: 0.95, minutesrunning: 0 },
            },
            meals: {
                carbs: 0,
                mealCOB: 0,
                lastBolusTime: 0,
                lastCarbTime: 0,
                entries: [],
            },
            tempTargets: {
                active: undefined,
                history: [],
            },
            runningMode: {
                active: {
                    mode: 'CLOSED_LOOP',
                    startTime: localTimestamp(6, 0),
                },
            },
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

    function buildProfileSwitchEntry(time: number, percentage: number, duration: number, lifecycle: 'active' | 'invalidated' = 'active'): ReplayFixedNonLoopEventEntry {
        const provenance: ReplayEventProvenance = {
            source: 'treatment.profile_switch',
            rawEvent: '{}',
            schemaVersion: 3,
            line: 1,
            ingestOrder: 0,
            sourceName: 'test',
            sourceOrder: 0,
        };

        return {
            kind: 'fixed_non_loop_event',
            time,
            ingestOrder: 0,
            source: 'treatment.profile_switch',
            orderKey: `profile_switch|${time}|0`,
            payload: {
                family: 'fixed',
                kind: 'profile_switch',
                lifecycle,
                entityId: 'ps-1',
                timestamp: time,
                timestampIso: new Date(time).toISOString(),
                provenance,
                startTime: time,
                profileName: 'Workout',
                percentage,
                timeshift: 0,
                duration,
            },
        };
    }

    function buildEffectiveProfileSwitchEntry(time: number, currentBasal: number, sens: number, lifecycle: 'active' | 'invalidated' = 'active'): ReplayFixedNonLoopEventEntry {
        const provenance: ReplayEventProvenance = {
            source: 'treatment.effective_profile_switch',
            rawEvent: '{}',
            schemaVersion: 3,
            line: 1,
            ingestOrder: 0,
            sourceName: 'test',
            sourceOrder: 0,
        };

        return {
            kind: 'fixed_non_loop_event',
            time,
            ingestOrder: 0,
            source: 'treatment.effective_profile_switch',
            orderKey: `effective_profile_switch|${time}|0`,
            payload: {
                family: 'fixed',
                kind: 'effective_profile_switch',
                lifecycle,
                entityId: 'eps-1',
                timestamp: time,
                timestampIso: new Date(time).toISOString(),
                provenance,
                startTime: time,
                profileSnapshot: {
                    basalprofile: [
                        { minutes: 0, rate: currentBasal },
                        { minutes: 360, rate: currentBasal + 0.2 },
                    ],
                    current_basal: currentBasal,
                    target_bg: 100,
                    min_bg: 90,
                    max_bg: 110,
                    sens,
                    carb_ratio: 9,
                    dia: 9,
                    profile: { target_bg: 100, sens },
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
        const state = createInitialBranchState({
            ...seeded,
            insulin: {
                ...seeded.insulin,
                currentTemp: { temp: 'absolute', duration: 0, rate: 9, minutesrunning: 0 },
            },
        });
        const primedState = applyTimelineEntriesToState(state, timeline.loopControlledEntries.filter((entry) => entry.time === frame.timestamp), frame.input.profile);

        const output = runBranchFrame({
            frame,
            frameIndex: 0,
            state: primedState,
            timeline,
            insulinConfig,
            fidelity: parsed.fidelitySummary,
            mode: 'original',
        });

        expect(output.state.treatmentStore.length).toBeGreaterThanOrEqual(seeded.insulin.history.length);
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
            insulin: {
                history: [{ eventType: 'Temp Basal', rate: 1.4, duration: 30, timestamp: new Date(localTimestamp(6, 0)).toISOString() }],
                history24: [],
                currentTemp: { temp: 'absolute', duration: 0, rate: 0.95, minutesrunning: 0 },
            },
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
            insulin: {
                history: [],
                history24: [],
                currentTemp: { temp: 'absolute', duration: 0, rate: 0.8, minutesrunning: 0 },
            },
            profile: {
                basalprofile: [{ minutes: 0, rate: 0.8 }],
                current_basal: 0.95,
                target_bg: 100,
                min_bg: 90,
                max_bg: 110,
                sens: 45,
                carb_ratio: 9,
                dia: 9,
                profile: { target_bg: 100, sens: 45 },
            },
        }));

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.currentTemp).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 0.8,
            minutesrunning: 0,
        });
    });

    it('applies active temporary profile switch scaling to current_basal and sens', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 0.95);
        let state = createInitialBranchState(buildSeed());

        state.sharedState = applyFixedEvent(state.sharedState, buildProfileSwitchEntry(localTimestamp(6, 0), 150, 60).payload);
        state.sharedState = applyFixedEvent(state.sharedState, buildEffectiveProfileSwitchEntry(localTimestamp(6, 0), 1.0, 40).payload);

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.profile.profile_percentage).toBe(150);
        expect(step.profile.current_basal).toBe(1.8);
        expect(step.profile.sens).toBe(60);
    });

    it('reverts expired temporary profile switch to the last non-temp profile', () => {
        const currentTime = localTimestamp(7, 5);
        const frame = buildFrame(currentTime, 0.95);
        let state = createInitialBranchState(buildSeed());

        state.sharedState = applyFixedEvent(state.sharedState, buildProfileSwitchEntry(localTimestamp(6, 0), 150, 60).payload);
        state.sharedState = applyFixedEvent(state.sharedState, buildEffectiveProfileSwitchEntry(localTimestamp(6, 0), 1.0, 40).payload);

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.profile.profile_percentage).toBe(100);
        expect(step.profile.current_basal).toBe(1.2);
        expect(step.profile.sens).toBe(45);
    });

    it('invalidates temporary profile switch early and reverts before nominal expiry', () => {
        const currentTime = localTimestamp(6, 35);
        const frame = buildFrame(currentTime, 0.95);
        let state = createInitialBranchState(buildSeed());

        state.sharedState = applyFixedEvent(state.sharedState, buildProfileSwitchEntry(localTimestamp(6, 0), 150, 60).payload);
        state.sharedState = applyFixedEvent(state.sharedState, buildEffectiveProfileSwitchEntry(localTimestamp(6, 0), 1.0, 40).payload);
        state.sharedState = applyFixedEvent(state.sharedState, {
            ...buildProfileSwitchEntry(localTimestamp(6, 20), 150, 60, 'invalidated').payload,
            targetEntityId: 'ps-1',
        });

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.profile.profile_percentage).toBe(100);
        expect(step.profile.current_basal).toBe(1.2);
        expect(step.profile.sens).toBe(45);
    });

    it('derives current_basal from the active effective profile schedule instead of the seed schedule', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 0.95);
        let state = createInitialBranchState(buildSeed());

        state.sharedState = applyFixedEvent(state.sharedState, buildEffectiveProfileSwitchEntry(localTimestamp(6, 0), 1.3, 40).payload);

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.profile.current_basal).toBe(1.5);
    });

    it('derives current_basal using the seeded profile timezone and pump rounding', () => {
        const currentTime = new Date('2026-03-16T23:04:48.068Z').getTime();
        const frame = buildFrame(currentTime, 1.105);
        frame.input.profile = {
            ...frame.input.profile,
            current_basal: 1.105,
            basalprofile: [
                { minutes: 0, rate: 1.105 },
                { minutes: 540, rate: 1.271 },
            ],
        } as any;

        const state = createInitialBranchState(buildSeed({
            checkpoint: buildSeedCheckpoint(currentTime),
            profile: {
                basalprofile: [
                    { minutes: 0, rate: 1.105 },
                    { minutes: 540, rate: 1.271 },
                ],
                current_basal: 1.105,
                target_bg: 100,
                min_bg: 90,
                max_bg: 110,
                sens: 45,
                carb_ratio: 9,
                dia: 9,
                profile: {
                    target_bg: 100,
                    sens: 45,
                    timezone: 'Pacific/Yap',
                },
            },
            glucose: {
                atTime: currentTime,
                glucoseStatus: {
                    glucose: 120,
                    noise: 0,
                    delta: 0,
                    short_avgdelta: 0,
                    long_avgdelta: 0,
                    date: currentTime,
                },
                history: [],
            },
        }));

        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');

        expect(step.profile.current_basal).toBe(1.25);
    });

    it('uses the target timestamp schedule boundary when applying replay state updates', () => {
        const currentTime = localTimestamp(8, 0);
        const frame = buildFrame(currentTime, 0.95);
        const state = createInitialBranchState(buildSeed());

        const advanced = advanceBranchStateToTime(
            state,
            emptyTimeline(),
            currentTime,
            frame.input.profile,
            'original',
            { level: 'exact', reasons: [], codes: [] },
        );

        expect(advanced.activeTemp?.duration).toBe(0);
        expect(advanced.activeTemp?.rate).toBe(0.7);
        expect(advanced.timelineCursor.nextLoopControlledEntryIndex).toBe(0);
        expect(advanced.timelineCursor.nextFixedNonLoopEntryIndex).toBe(0);
        expect(advanced.timelineCursor.nextGlucoseEntryIndex).toBe(0);
        expect(advanced.timelineCursor.nextPumpEnactEntryIndex).toBe(0);
    });

    it('advances the timeline cursor for pre-frame entries but leaves same-timestamp entries untouched', () => {
        const currentTime = localTimestamp(8, 0);
        const frame = buildFrame(currentTime, 0.95);
        const state = createInitialBranchState(buildSeed());
        const timeline = [
            buildBolusTimelineEntry(localTimestamp(7, 55)),
            buildBolusTimelineEntry(currentTime),
        ];

        const advanced = advanceBranchStateToTime(
            state,
            { ...emptyTimeline(), loopControlledEntries: timeline },
            currentTime,
            frame.input.profile,
            'original',
            { level: 'exact', reasons: [], codes: [] },
        );

        expect(advanced.appliedTreatments).toEqual([timeline[0]]);
        expect(advanced.timelineCursor.nextLoopControlledEntryIndex).toBe(1);
        expect(advanced.timelineCursor.nextFixedNonLoopEntryIndex).toBe(0);
    });

    it('recomputes applyTimelineEntriesToState neutral temps from the scheduled profile basal', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 0.95);
        const state = {
            ...createInitialBranchState(buildSeed({
                insulin: {
                    history: [],
                    history24: [],
                    currentTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
                },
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

    it('advances the cursor past same-timestamp entries when a full timeline is provided', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const frame = parsed.frames[0];
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        const state = createInitialBranchState(parsed.replayRuntime.contract.seed);
        const sameTimestampEntries = timeline.loopControlledEntries.filter((entry) => entry.time === frame.timestamp);
        const nextState = applyTimelineEntriesToState(state, sameTimestampEntries, frame.input.profile, timeline);

        expect(nextState.timelineCursor.nextLoopControlledEntryIndex).toBe(sameTimestampEntries.length);
    });

    it('recomputes appendResultEvents neutral temps from the scheduled profile basal', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 0.95);
        const state = {
            ...createInitialBranchState(buildSeed({
                insulin: {
                    history: [],
                    history24: [],
                    currentTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
                },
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

    it('updates shared meal lastBolusTime from same-timestamp bolus timeline entries', () => {
        const currentTime = localTimestamp(6, 45);
        const frame = buildFrame(currentTime, 0.95);
        const state = {
            ...createInitialBranchState(buildSeed()),
            lastProcessedTime: currentTime,
            activeTemp: { temp: 'absolute', duration: 0, rate: 0.95, minutesrunning: 0 },
        };

        const nextState = applyTimelineEntriesToState(state, [buildBolusTimelineEntry(currentTime)], frame.input.profile);

        expect(nextState.sharedState.mealState.lastBolusTime).toBe(currentTime);
    });

    it('updates shared meal lastBolusTime from appended result history items', () => {
        const currentTime = localTimestamp(6, 50);
        const frame = buildFrame(currentTime, 0.95);
        const state = {
            ...createInitialBranchState(buildSeed()),
            lastProcessedTime: currentTime,
            activeTemp: { temp: 'absolute', duration: 0, rate: 0.95, minutesrunning: 0 },
        };

        const nextState = appendResultEvents(state, [buildBolusTimelineEntry(currentTime).payload.historyItem], frame.input.profile);

        expect(nextState.sharedState.mealState.lastBolusTime).toBe(currentTime);
    });

    it('can keep emulated parity frames on logged glucose input', () => {
        const currentTime = localTimestamp(6, 50);
        const frame = buildFrame(currentTime, 0.95);
        const branch = runBranchFrame({
            frame,
            frameIndex: 0,
            state: createInitialBranchState(buildSeed()),
            timeline: emptyTimeline(),
            insulinConfig,
            fidelity: { level: 'exact', reasons: [], codes: [] },
            mode: 'emulated',
            useDerivedGlucoseInput: false,
            glucoseStateOverride: {
                samples: [],
                mode: branchGlucoseReplayMode,
                seeded: true,
                approximationReasons: [],
                lastSyncedSharedGlucoseTime: undefined,
                lastDerivation: {
                    glucoseStatus: {
                        ...frame.input.glucoseStatus,
                        glucose: 200,
                    },
                    reasons: [],
                },
            },
        });

        expect(branch.branch.glucoseStatus?.glucose).toBe(frame.input.glucoseStatus.glucose);
    });

    it('does not apply runtime treatments when replay is unsupported', () => {
        const parsed = parseLog(determineOnlyLog);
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
        expect(footprint.treatmentStoreCount).toBe(parsed.replayRuntime.contract.seed.insulin.history.length);
        expect(footprint.appliedTreatmentCount).toBe(0);
        expect(footprint.validationCount).toBe(0);
        expect(footprint.glucoseSampleCount).toBe(0);
        expect(footprint.treatmentStoreCounts.bolus + footprint.treatmentStoreCounts.tempBasal).toBe(footprint.treatmentStoreCount);
        expect(footprint.fixedNonLoopEventApplicationCount).toBe(0);
        expect(footprint.glucoseEventApplicationCount).toBe(0);
    });

    it('captures compact branch context from the frame input and branch history', () => {
        const currentTime = localTimestamp(6, 30);
        const frame = buildFrame(currentTime, 0.95);
        const state = createInitialBranchState(buildSeed());
        const step = deriveBranchStepInput(frame, state, insulinConfig, 'original');
        const context = snapshotReplayBranchContext(state, step);

        expect(context.activeTemp).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 1.2,
            minutesrunning: 0,
        });
        expect(context.derivedProfile).toMatchObject({
            current_basal: 1.2,
            target_bg: 100,
            min_bg: 90,
            max_bg: 110,
            sens: 45,
            carb_ratio: 9,
            profile_percentage: 100,
            temptargetSet: false,
        });
        expect(context.recentTreatments).toEqual({
            latestTreatment: undefined,
            latestAppliedTreatment: undefined,
            firstPostSplitEmittedTreatment: undefined,
            hasEmulatedDosingHistory: false,
        });

        const serialized = JSON.stringify(context);
        expect(serialized).not.toContain('sharedState');
        expect(serialized).not.toContain('glucoseSamples');
        expect(serialized).not.toContain('basalprofile');
        expect(serialized).not.toContain('treatmentStore');
    });

    it('summarizes recent branch treatments without exposing full history arrays', () => {
        const currentTime = localTimestamp(6, 50);
        const frame = buildFrame(currentTime, 0.95);
        const appliedEntry = buildBolusTimelineEntry(currentTime - 300_000);
        const state = {
            ...createInitialBranchState(buildSeed({
                insulin: {
                    history: [appliedEntry.payload.historyItem],
                    history24: [],
                    currentTemp: { temp: 'absolute', duration: 0, rate: 0.95, minutesrunning: 0 },
                },
            })),
            appliedTreatments: [appliedEntry],
            firstPostSplitEmittedTreatment: {
                type: 'temp_basal' as const,
                timestamp: currentTime,
                rate: 1.3,
                duration: 30,
            },
            hasEmulatedDosingHistory: true,
        };
        const step = deriveBranchStepInput(frame, state, insulinConfig, 'emulated');
        const context = snapshotReplayBranchContext(state, step);

        expect(context.recentTreatments).toEqual({
            latestTreatment: {
                type: 'bolus',
                timestamp: currentTime - 300_000,
                amount: 0.4,
            },
            latestAppliedTreatment: {
                type: 'bolus',
                timestamp: currentTime - 300_000,
                amount: 0.4,
            },
            firstPostSplitEmittedTreatment: {
                type: 'temp_basal',
                timestamp: currentTime,
                rate: 1.3,
                duration: 30,
            },
            hasEmulatedDosingHistory: true,
        });
    });

    it('applies shared fixed and glucose events before deriving later frame inputs', () => {
        const parsed = parseLog(v3FoundationLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const seed = buildSeed();
        const state = createInitialBranchState(seed);
        const advanced = advanceBranchStateToTime(
            state,
            timeline,
            parsed.frames[0].timestamp,
            parsed.frames[0].input.profile,
            'original',
            { level: 'exact', reasons: [], codes: [] },
        );
        const step = deriveBranchStepInput(parsed.frames[0], advanced, insulinConfig, 'original', undefined, advanced.glucoseState);

        expect(advanced.fixedNonLoopEventApplicationCount).toBe(3);
        expect(advanced.glucoseEventApplicationCount).toBe(1);
        expect(step.mealData.carbs).toBe(18);
        expect(step.mealData.mealCOB).toBe(18);
        expect(step.mealData.lastCarbTime).toBe(1710000120000);
        expect(step.profile.target_bg).toBe(105);
        expect(step.profile.min_bg).toBe(100);
        expect(step.profile.max_bg).toBe(110);
        expect(step.glucoseStatus.glucose).toBe(160);
        expect(step.glucoseStatus.date).toBe(1710000480000);
    });

    it('increments shared glucose sync instead of rebuilding all prior samples each frame', () => {
        const parsed = parseLog(v3FoundationLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const frame = parsed.frames[0];
        const state = createInitialBranchState(buildSeed());

        const advanced = advanceBranchStateToTime(
            state,
            timeline,
            frame.timestamp,
            frame.input.profile,
            'original',
            { level: 'exact', reasons: [], codes: [] },
        );
        const next = deriveBranchStepInput(frame, advanced, insulinConfig, 'original', undefined, advanced.glucoseState);

        expect(next.glucoseStatus.date).toBe(1710000480000);
        expect(advanced.glucoseState.lastSyncedSharedGlucoseTime).toBeUndefined();

        const synced = {
            ...advanced,
            glucoseState: {
                ...advanced.glucoseState,
                lastSyncedSharedGlucoseTime: 1710000480000,
            },
        };
        const advancedAgain = advanceBranchStateToTime(
            synced,
            timeline,
            frame.timestamp,
            frame.input.profile,
            'original',
            { level: 'exact', reasons: [], codes: [] },
        );

        expect(advancedAgain.glucoseEventApplicationCount).toBe(advanced.glucoseEventApplicationCount);
    });

    it('bootstraps shared glucose state from latest seeded history when glucoseStatus is absent', () => {
        const seedTime = localTimestamp(6, 0);
        const state = createInitialBranchState(buildSeed({
            glucose: {
                atTime: seedTime,
                history: [
                    { time: seedTime - 300_000, glucose: 115 },
                    { time: seedTime, glucose: 120, noise: 1 },
                ],
            },
        }));

        expect(state.sharedState.glucoseSamples.at(-1)).toMatchObject({
            time: seedTime,
            bg: 120,
            noise: 1,
        });
        expect(state.sharedState.glucoseUseFsl1MinuteRaw).toBe(false);
    });

    it('ignores impossible shared glucose noise values when rebuilding glucose status', () => {
        const currentTime = localTimestamp(6, 5);
        const frame = buildFrame(currentTime, 0.95);
        const state = createInitialBranchState(buildSeed({
            glucose: {
                atTime: currentTime,
                glucoseStatus: {
                    glucose: 120,
                    noise: 0,
                    delta: 0,
                    short_avgdelta: 0,
                    long_avgdelta: 0,
                    date: currentTime,
                },
                history: [
                    { time: currentTime - 300_000, glucose: 115, noise: 115 },
                    { time: currentTime, glucose: 120, noise: 185 },
                ],
            },
        }));

        expect(state.sharedState.glucoseSamples.at(-1)?.noise).toBeUndefined();

        const synced = syncBranchGlucoseStateFromShared(
            state.glucoseState,
            state.sharedState,
            frame.input.glucoseStatus,
            frame.input.profile.target_bg,
            currentTime,
        );

        expect(synced.lastDerivation?.glucoseStatus.noise).toBe(0);
    });

    function buildRunningModeEntry(time: number, mode: string): ReplayFixedNonLoopEventEntry {
        const provenance: ReplayEventProvenance = {
            source: 'system.running_mode',
            rawEvent: '{}',
            schemaVersion: 3,
            line: 1,
            ingestOrder: 0,
            sourceName: 'test',
            sourceOrder: 0,
        };

        return {
            kind: 'fixed_non_loop_event',
            time,
            ingestOrder: 0,
            source: 'system.running_mode',
            orderKey: `running_mode|${time}|0`,
            payload: {
                family: 'fixed' as const,
                kind: 'running_mode' as const,
                startTime: time,
                duration: 60,
                mode,
                lifecycle: 'active' as const,
                entityId: `mode-${time}`,
                timestamp: time,
                timestampIso: new Date(time).toISOString(),
                provenance,
            },
        };
    }

    it('blocks microBolusAllowed when a SUSPENDED running mode event is applied via timeline', () => {
        const frameTime = localTimestamp(8, 5);
        const suspendTime = localTimestamp(8, 0);
        const frame = buildFrame(frameTime, 0.95);
        frame.input.microBolusAllowed = true;

        const state = createInitialBranchState(buildSeed());
        const advanced = advanceBranchStateToTime(
            state,
            { ...emptyTimeline(), fixedNonLoopEntries: [buildRunningModeEntry(suspendTime, 'SUSPENDED_BY_USER')] },
            frameTime,
            frame.input.profile,
            'original',
            { level: 'exact', reasons: [], codes: [] },
        );

        const step = deriveBranchStepInput(frame, advanced, insulinConfig, 'original');
        expect(step.microBolusAllowed).toBe(false);
    });

    it('blocks microBolusAllowed when running mode is DISCONNECTED_PUMP via timeline', () => {
        const frameTime = localTimestamp(8, 5);
        const disconnectTime = localTimestamp(8, 0);
        const frame = buildFrame(frameTime, 0.95);
        frame.input.microBolusAllowed = true;

        const state = createInitialBranchState(buildSeed());
        const advanced = advanceBranchStateToTime(
            state,
            { ...emptyTimeline(), fixedNonLoopEntries: [buildRunningModeEntry(disconnectTime, 'DISCONNECTED_PUMP')] },
            frameTime,
            frame.input.profile,
            'original',
            { level: 'exact', reasons: [], codes: [] },
        );

        const step = deriveBranchStepInput(frame, advanced, insulinConfig, 'original');
        expect(step.microBolusAllowed).toBe(false);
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
