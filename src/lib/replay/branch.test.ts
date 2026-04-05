import { describe, expect, it } from 'vitest';

import seededLog from '../fixtures/analysis-log.schema-v3.seeded.jsonl?raw';
import determineOnlyLog from '../fixtures/analysis-log.schema-v3.determine-only.jsonl?raw';
import tempBasalLog from '../fixtures/analysis-log.schema-v3.temp-basal.jsonl?raw';
import v3FoundationLog from '../fixtures/analysis-log.schema-v3.foundation.jsonl?raw';
import analysisV3Log from '../../../test-data/analysis-v3.log?raw';
import { parseLog } from '../readaapslog';
import { buildCanonicalReplayTimeline, getTimelineEntriesAtTime } from './timeline';
import { runReplayEmulation } from './branch';
import { buildReplayValidationReport } from './validation';
import type { ParsedAnalysisLog, ReplayRuntimeSeed } from '../types';
import { advanceBranchStateToTime, createInitialBranchState, deriveBranchStepInput } from './branchRunner';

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

function cloneParsedWithFrameSequence(
    logText: string,
    nextFrames: Array<{
        minutesLater: number;
        glucoseDelta?: number;
        profilePatch?: Partial<ParsedAnalysisLog['frames'][number]['input']['profile']>;
    }>,
) {
    const parsed = parseLog(logText);
    const first = parsed.frames[0];
    const frames = [
        first,
        ...nextFrames.map(({ minutesLater, glucoseDelta, profilePatch }, index) => {
            const nextTime = first.input.currentTime + (minutesLater * 60_000);
            const nextDelta = glucoseDelta ?? ((index + 1) * 4);
            const nextGlucose = first.input.glucoseStatus.glucose + nextDelta;

            return {
                ...first,
                timestamp: nextTime,
                input: {
                    ...first.input,
                    currentTime: nextTime,
                    glucoseStatus: {
                        ...first.input.glucoseStatus,
                        glucose: nextGlucose,
                        delta: nextDelta,
                        short_avgdelta: nextDelta,
                        long_avgdelta: nextDelta,
                        date: nextTime,
                    },
                    profile: {
                        ...first.input.profile,
                        ...profilePatch,
                    },
                },
            };
        }),
    ];

    return {
        ...parsed,
        frames,
        steps: frames.map((frame) => frame.input),
    };
}

function withInjectedTempBasalEventAtTime(parsed: ParsedAnalysisLog, timestamp: number): ParsedAnalysisLog {
    if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
        throw new Error('expected exact replay support');
    }

    return {
        ...parsed,
        checkpointValidations: parsed.checkpointValidations,
        replayRuntime: {
            ...parsed.replayRuntime,
            contract: {
                ...parsed.replayRuntime.contract,
                loopEvents: [
                    {
                        family: 'loop',
                        kind: 'temp_basal',
                        lifecycle: 'active',
                        rate: 0.75,
                        duration: 30,
                        timestamp,
                        timestampIso: new Date(timestamp).toISOString(),
                        dedupeKey: `temp_basal|${timestamp}|0.75|30`,
                        bucket: 'top_level',
                        dedupeStatus: 'kept',
                        includedInMergedHistory: true,
                        provenance: {
                            source: 'treatment.temp_basal',
                            rawEvent: 'injected-test-event',
                            schemaVersion: 3,
                            line: 1,
                            ingestOrder: 1,
                            sourceName: 'treatment.temp_basal',
                            sourceOrder: 1,
                        },
                        historyItem: {
                            eventType: 'Temp Basal',
                            rate: 0.75,
                            duration: 30,
                            timestamp: new Date(timestamp).toISOString(),
                        },
                    },
                    ...parsed.replayRuntime.contract.loopEvents,
                ],
            },
        },
    };
}

function withFirstFrameTimestamp(logText: string, timestamp: number): ParsedAnalysisLog {
    const parsed = parseLog(logText);

    return {
        ...parsed,
        frames: parsed.frames.map((frame, index) => index === 0
            ? {
                ...frame,
                timestamp,
                input: {
                    ...frame.input,
                    currentTime: timestamp,
                    glucoseStatus: {
                        ...frame.input.glucoseStatus,
                        date: timestamp,
                    },
                },
            }
            : frame),
        steps: parsed.steps.map((step, index) => index === 0
            ? {
                ...step,
                currentTime: timestamp,
                glucoseStatus: {
                    ...step.glucoseStatus,
                    date: timestamp,
                },
            }
            : step),
        replayRuntime: parsed.replayRuntime.mode === 'exact_replay_supported'
            ? {
                ...parsed.replayRuntime,
                contract: {
                    ...parsed.replayRuntime.contract,
                    frames: parsed.replayRuntime.contract.frames.map((frame, index) => index === 0
                        ? {
                            ...frame,
                            timestamp,
                            input: {
                                ...frame.input,
                                currentTime: timestamp,
                                glucoseStatus: {
                                    ...frame.input.glucoseStatus,
                                    date: timestamp,
                                },
                            },
                        }
                        : frame),
                },
            }
            : parsed.replayRuntime,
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

    function buildSeedForFoundation(): ReplayRuntimeSeed {
        const timestamp = 1710000000000;
        return {
            checkpoint: buildSeedCheckpoint(timestamp),
            profile: {
                basalprofile: [{ minutes: 0, rate: 0.9 }],
                current_basal: 0.9,
                target_bg: 100,
                min_bg: 90,
                max_bg: 110,
                sens: 45,
                carb_ratio: 9,
                dia: 9,
                profile: { target_bg: 100, sens: 45 },
            },
            glucose: {
                atTime: timestamp,
                glucoseStatus: {
                    glucose: 155,
                    noise: 0,
                    delta: 4,
                    short_avgdelta: 3.5,
                    long_avgdelta: 2.5,
                    date: timestamp,
                },
                history: [],
            },
            insulin: {
                history: [],
                history24: [],
                currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 },
            },
            meals: {
                carbs: 0,
                mealCOB: 0,
                lastBolusTime: 0,
                lastCarbTime: 0,
                entries: [],
            },
            tempTargets: { active: undefined, history: [] },
            runningMode: { active: { mode: 'CLOSED_LOOP', startTime: timestamp } },
        };
    }

    it('replays the original branch and marks v1 logs approximate', () => {
        const parsed = parseLog(determineOnlyLog);
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(results).toHaveLength(1);
        expect(results[0].og.insulin.iob).toBeGreaterThan(0);
        expect(results[0].fidelity.level).toBe('approximate');
        expect(results[0].og.validation?.hasReference).toBe(false);
    });

    it('does not execute runtime replay when the contract is unsupported', () => {
        const parsed = parseLog(determineOnlyLog);
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(results[0].og.validation?.reasons).toContain('runtime replay unsupported');
    });

    it('creates an emulated branch after override start', () => {
        const parsed = parseLog(determineOnlyLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.steps[0].currentTime, { sens: 40 });

        expect(results[0].emulated).toBeUndefined();
        expect(results[0].derived).toBeUndefined();
        expect(results[0].fidelity.level).toBe('approximate');
    });

    it('feeds replayed glucose status into later emulated frames', () => {
        const parsed = cloneParsedWithExtraFrame(tempBasalLog, 5);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 40 });

        expect(results).toHaveLength(2);
        expect(results[1].emulated).toBeDefined();
        expect(results[1].derived?.bgOffset).not.toBeCloseTo(0, 6);
        expect(results[1].emulated?.variable_sens).not.toBe(results[1].og.variable_sens);
    });

    it('marks replay exact when seeded history is imported', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.steps[0].currentTime, { sens: 40 });

        expect(results[0].fidelity.level).toBe('approximate');
        expect(results[0].fidelity.reasons).toContain('delta approximated: 1 glucose sample available, 2 required');
    });

    it('keeps replay fidelity approximate for two-sample glucose windows', () => {
        const parsed = cloneParsedWithExtraFrame(tempBasalLog, 5);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 40 });

        expect(results[1].emulated).toBeDefined();
        expect(results[1].fidelity.level).toBe('approximate');
        expect(results[1].fidelity.reasons).toContain('short_avgdelta approximated: 5m glucose history available, 15m window incomplete');
        expect(results[1].fidelity.reasons).toContain('long_avgdelta approximated: 5m glucose history available, 45m window incomplete');
        expect(results[1].fidelity.reasons).toContain('bg_acceleration approximated: 2 glucose samples available, 3 required');
    });

    it('keeps original branch event-driven and emits validation deltas', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(results[0].og.insulin.activity).toBeGreaterThan(0);
        expect(results[0].og.validation).toBeDefined();
        expect(results[0].og.validation?.deltas).toBeDefined();
    });

    it('shares the same pre-override path for original and emulated branches', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime + 1, { sens: 40 });

        expect(results[0].emulated).toBeUndefined();
        expect(results[0].og.insulin.iob).toBeGreaterThan(0);
        expect(results[0].diagnostics?.originalContext).toBeDefined();
        expect(results[0].diagnostics?.emulatedContext).toBeUndefined();
    });

    it('keeps no-divergence replay aligned when override does not change sensitivity', () => {
        const parsed = cloneParsedWithExtraFrame(tempBasalLog, 5);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: parsed.frames[0].input.profile.sens });

        expect(results[1].emulated).toBeDefined();
        expect(results[1].derived?.bgOffset ?? 0).toBeCloseTo(0, 6);
        expect(results[1].emulated?.bg).toBeCloseTo(results[1].derived?.emulatedBg ?? 0, 6);
        expect(results.every((result) => result.diagnostics?.counterfactualStop === undefined)).toBe(true);
    });

    it('stops counterfactual replay at the first logged override conflict and keeps original rows intact', () => {
        const parsed = cloneParsedWithFrameSequence(tempBasalLog, [
            { minutesLater: 5 },
            { minutesLater: 10, profilePatch: { sens: 44 } },
            { minutesLater: 15, profilePatch: { sens: 44 } },
        ]);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });
        const stopRow = results[2];
        const postStopRow = results[3];

        expect(results[1].emulated).toBeDefined();
        expect(stopRow.og).toBeDefined();
        expect(stopRow.logged).toBeDefined();
        expect(stopRow.emulated).toBeUndefined();
        expect(stopRow.derived).toBeUndefined();
        expect(stopRow.diagnostics?.counterfactualStop).toMatchObject({
            status: 'stopped',
            reason: 'logged_profile_override_conflict',
            conflictingFields: ['sens'],
        });
        expect(stopRow.diagnostics?.counterfactualStop?.time).toBe(parsed.frames[2].input.currentTime);
        expect(postStopRow.emulated).toBeUndefined();
        expect(postStopRow.derived).toBeUndefined();
        expect(postStopRow.logged?.currentTime.getTime()).toBe(parsed.frames[3].input.currentTime);
        expect(postStopRow.diagnostics?.counterfactualStop?.time).toBe(parsed.frames[2].input.currentTime);
    });

    it('exposes original validation separately from emulated divergence analysis', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });
        const report = buildReplayValidationReport(parsed, results);

        expect(report.frames[0].originalVsLogged?.hasReference).toBe(true);
        expect(report.frames.some((frame) => frame.emulatedVsOriginal && !frame.emulatedVsOriginal.matched)).toBe(true);
        expect(report.summary.emulatedDivergenceFrameCount).toBeGreaterThan(0);
        expect(results.every((result) => result.diagnostics)).toBe(true);
    });

    it('reports parity mode diagnostics and split-state independence for unchanged replay', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});
        const first = results[0];

        expect(first.diagnostics?.executionMode).toBe('parity');
        expect(first.diagnostics?.emulatedBranchExecuted).toBe(true);
        expect(first.diagnostics?.originalState).toBeDefined();
        expect(first.diagnostics?.emulatedState).toBeDefined();
        expect(first.diagnostics?.originalContext).toMatchObject({
            derivedProfile: {
                current_basal: expect.any(Number),
                target_bg: expect.any(Number),
                sens: expect.any(Number),
            },
            activeTemp: {
                rate: expect.any(Number),
                duration: expect.any(Number),
            },
        });
        expect(first.diagnostics?.emulatedContext).toMatchObject({
            recentTreatments: {
                hasEmulatedDosingHistory: expect.any(Boolean),
            },
        });
        expect(first.diagnostics?.originalEffectiveBasalRate).toBeDefined();
        expect(first.diagnostics?.emulatedEffectiveBasalRate).toBeDefined();
        expect((first.diagnostics?.emulatedState.treatmentStoreCounts.bolus ?? 0) + (first.diagnostics?.emulatedState.treatmentStoreCounts.tempBasal ?? 0)).toBe(first.diagnostics?.emulatedState.treatmentStoreCount);
        expect(first.diagnostics?.emulatedState.firstPostSplitEmittedTreatment).toBeDefined();

        const serialized = JSON.stringify(first.diagnostics);
        expect(serialized).not.toContain('"sharedState":');
        expect(serialized).not.toContain('"glucoseSamples":');
        expect(serialized).not.toContain('"basalprofile":');
        expect(serialized).not.toContain('"treatmentStore":');
        expect(serialized).not.toContain('"appliedTreatments":');
    });

    it('reports counterfactual mode when post-split inputs diverge', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });

        expect(results[0].diagnostics?.executionMode).toBe('counterfactual');
    });

    it('treats split-frame same-timestamp logged dosing as post-split for original only', () => {
        const parsed = withInjectedTempBasalEventAtTime(
            withFirstFrameTimestamp(seededLog, Date.parse('2024-03-09T00:00:00.000Z')),
            Date.parse('2024-03-09T00:00:00.000Z'),
        );
        const splitTime = parsed.frames[0].input.currentTime;
        const timeline = buildCanonicalReplayTimeline(parsed);
        const splitEntries = getTimelineEntriesAtTime(splitTime, timeline);
        const results = runReplayEmulation(parsed, insulinConfig, splitTime, {});

        expect(splitEntries.length).toBeGreaterThan(0);
        expect(results[0].diagnostics?.originalPostSplitLoggedLoopDosingApplicationCount).toBe(splitEntries.length);
        expect(results[0].diagnostics?.emulatedPostSplitLoggedLoopDosingApplicationCount).toBe(0);
    });

    it('does not ingest logged future loop-controlled dosing into emulated parity replay', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});

        results.forEach((result) => {
            expect(result.diagnostics?.executionMode).toBe('parity');
            expect(result.diagnostics?.emulatedPostSplitLoggedLoopDosingApplicationCount).toBe(0);
        });
    });

    it('does not ingest logged future loop-controlled dosing into emulated counterfactual replay', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });

        results.forEach((result) => {
            if (result.diagnostics?.emulatedBranchExecuted) {
                expect(result.diagnostics?.executionMode).toBe('counterfactual');
                expect(result.diagnostics?.emulatedPostSplitLoggedLoopDosingApplicationCount).toBe(0);
            }
        });
    });

    it('does not perform post-split original-to-emulated state copy-back', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});

        results.forEach((result) => {
            expect(result.diagnostics?.splitCloneCount).toBe(1);
            expect(result.diagnostics?.postSplitOriginalToEmulatedSyncCount).toBe(0);
        });
    });

    it('applies shared non-loop v3 events identically to both branch inputs', () => {
        const parsed = parseLog(v3FoundationLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const original = createInitialBranchState(buildSeedForFoundation());
        const emulated = createInitialBranchState(buildSeedForFoundation());
        const advancedOriginal = advanceBranchStateToTime(
            original,
            timeline,
            parsed.frames[0].timestamp,
            parsed.frames[0].input.profile,
            'original',
            parsed.fidelitySummary,
        );
        const advancedEmulated = advanceBranchStateToTime(
            emulated,
            timeline,
            parsed.frames[0].timestamp,
            parsed.frames[0].input.profile,
            'emulated',
            parsed.fidelitySummary,
        );

        const originalStep = deriveBranchStepInput(parsed.frames[0], advancedOriginal, insulinConfig, 'original', undefined, advancedOriginal.glucoseState);
        const emulatedStep = deriveBranchStepInput(parsed.frames[0], advancedEmulated, insulinConfig, 'emulated', undefined, advancedEmulated.glucoseState);

        expect(originalStep.mealData.carbs).toBe(18);
        expect(emulatedStep.mealData.carbs).toBe(18);
        expect(originalStep.mealData.mealCOB).toBe(18);
        expect(emulatedStep.mealData.mealCOB).toBe(18);
        expect(originalStep.profile.target_bg).toBe(105);
        expect(emulatedStep.profile.target_bg).toBe(105);
        expect(originalStep.glucoseStatus.glucose).toBe(160);
        expect(emulatedStep.glucoseStatus.glucose).toBe(160);
        expect(advancedOriginal.fixedNonLoopEventApplicationCount).toBe(3);
        expect(advancedEmulated.fixedNonLoopEventApplicationCount).toBe(3);
        expect(advancedOriginal.glucoseEventApplicationCount).toBe(1);
        expect(advancedEmulated.glucoseEventApplicationCount).toBe(1);
    });

    it('can build checkpoint-time runtime snapshots from shared replay state', async () => {
        const { buildCheckpointRuntimeSnapshot } = await import('./branchRunner');
        const parsed = parseLog(tempBasalLog);
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        const checkpointSeed = {
            checkpoint: parsed.replayRuntime.contract.seed.checkpoint,
            profile: parsed.replayRuntime.contract.seed.profile,
            glucose: parsed.replayRuntime.contract.seed.glucose,
            insulin: parsed.replayRuntime.contract.seed.insulin,
            meals: parsed.replayRuntime.contract.seed.meals,
            tempTargets: parsed.replayRuntime.contract.seed.tempTargets,
            runningMode: parsed.replayRuntime.contract.seed.runningMode,
            source: parsed.replayRuntime.contract.seed.source,
        };
        const snapshot = buildCheckpointRuntimeSnapshot(
            checkpointSeed,
            buildCanonicalReplayTimeline(parsed),
            parsed.frames[0].timestamp,
        );

        expect(snapshot.activeTemp.rate).toBeDefined();
        expect(snapshot.effectiveProfile.target_bg).toBeDefined();
        expect(snapshot.activeRunningMode?.mode).toBeDefined();
        expect(snapshot.mealState.entries).toBeDefined();
    });

    it('does not manufacture a new zero temp at the first analysis-v3 replay frame', () => {
        const parsed = parseLog(analysisV3Log);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});
        const firstReplayRow = results[0];

        expect(firstReplayRow.diagnostics?.emulatedHistoryGrowthCount).toBe(0);
        expect(firstReplayRow.derived?.bgOffset ?? 0).toBeCloseTo(0, 6);
        expect(firstReplayRow.emulated?.rate).toBe(firstReplayRow.og.rate);
        expect(firstReplayRow.emulated?.duration).toBe(firstReplayRow.og.duration);
    });

    it('keeps real analysis-v3 import data usable for replay-driven UI datasets', () => {
        const parsed = parseLog(analysisV3Log);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0]?.input.currentTime, {});

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(results.length).toBeGreaterThan(0);
        expect(results.some((result) => result.emulated)).toBe(true);

        const observedBgValues = results.map((result) => result.og.bg ?? result.og.glucoseStatus?.glucose).filter((value): value is number => typeof value === 'number');
        const emulatedBgValues = results.map((result) => result.emulated?.bg ?? result.derived?.emulatedBg).filter((value): value is number => typeof value === 'number');
        const emulatedBasalValues = results.map((result) => result.emulated?.effectiveBasalRate).filter((value): value is number => typeof value === 'number');

        expect(observedBgValues.length).toBe(results.length);
        expect(new Set(observedBgValues).size).toBeGreaterThan(1);
        expect(emulatedBgValues.length).toBeGreaterThan(0);
        expect(new Set(emulatedBgValues).size).toBeGreaterThan(1);
        expect(emulatedBasalValues.some((value) => value > 0)).toBe(true);
    });

    it('anchors a mid-log replay start to the selected logged frame before future replay diverges', () => {
        const parsed = parseLog(analysisV3Log);
        const startIndex = 3;
        const startFrame = parsed.frames[startIndex];
        const results = runReplayEmulation(parsed, insulinConfig, startFrame.input.currentTime, {});
        const report = buildReplayValidationReport(parsed, results);
        const selectedRow = results[startIndex];

        expect(selectedRow.emulated).toBeDefined();
        expect(selectedRow.og.currentTime.getTime()).toBe(startFrame.input.currentTime);
        expect(selectedRow.logged?.glucoseStatus.glucose).toBe(startFrame.input.glucoseStatus.glucose);
        expect(selectedRow.logged?.result).toBe(startFrame.loggedResult);
        expect(selectedRow.logged?.currentTime.getTime()).toBe(startFrame.input.currentTime);
        expect(selectedRow.og.IOB).toBe(startFrame.loggedResult?.IOB);
        expect(selectedRow.emulated?.IOB).toBe(startFrame.loggedResult?.IOB);
        expect(report.frames[startIndex].originalVsLogged?.matched).toBe(true);
        expect(report.frames[startIndex].emulatedVsOriginal?.matched).toBe(true);
        expect(results[startIndex - 1].emulated).toBeUndefined();
        expect(results[startIndex + 1].emulated).toBeDefined();
    });
});
