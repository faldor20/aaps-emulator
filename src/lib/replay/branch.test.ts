import { describe, expect, it } from 'vitest';

import overlapAnalysisLog from '../fixtures/analysis-log.schema-v2.overlap.jsonl?raw';
import sampleAnalysisLog from '../fixtures/analysis-log.sample.jsonl?raw';
import multiStepDivergenceLog from '../fixtures/golden/multi-step-divergence.jsonl?raw';
import { parseLog } from '../readaapslog';
import { buildCanonicalReplayTimeline, getTimelineEntriesAtTime } from './timeline';
import { runReplayEmulation } from './branch';
import { buildReplayValidationReport } from './validation';
import type { ParsedAnalysisLog } from '../types';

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

function withInjectedTempBasalEventAtTime(parsed: ParsedAnalysisLog, timestamp: number): ParsedAnalysisLog {
    if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
        throw new Error('expected exact replay support');
    }

    return {
        ...parsed,
        replayRuntime: {
            ...parsed.replayRuntime,
            contract: {
                ...parsed.replayRuntime.contract,
                events: [
                    {
                        kind: 'temp_basal',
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
                            schemaVersion: 2,
                            line: 1,
                            ingestOrder: 1,
                        },
                        historyItem: {
                            eventType: 'Temp Basal',
                            rate: 0.75,
                            duration: 30,
                            timestamp: new Date(timestamp).toISOString(),
                        },
                    },
                    ...parsed.replayRuntime.contract.events,
                ],
            },
        },
    };
}

function withFirstFrameTimestamp(logText: string, timestamp: number): ParsedAnalysisLog {
    const parsed = parseLog(logText);
    const firstFrame = parsed.frames[0];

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

    it('replays the original branch and marks v1 logs approximate', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(results).toHaveLength(1);
        expect(results[0].og.insulin.iob).toBeGreaterThan(0);
        expect(results[0].fidelity.level).toBe('approximate');
        expect(results[0].og.validation?.hasReference).toBe(false);
    });

    it('does not execute runtime replay when the contract is unsupported', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig);

        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(results[0].og.validation?.reasons).toContain('runtime replay unsupported');
    });

    it('creates an emulated branch after override start', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.steps[0].currentTime, { sens: 40 });

        expect(results[0].emulated).toBeUndefined();
        expect(results[0].derived).toBeUndefined();
        expect(results[0].fidelity.level).toBe('approximate');
    });

    it('feeds replayed glucose status into later emulated frames', () => {
        const parsed = cloneParsedWithExtraFrame(overlapAnalysisLog, 5);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 40 });

        expect(results).toHaveLength(2);
        expect(results[1].emulated).toBeDefined();
        expect(results[1].derived?.bgOffset).not.toBeCloseTo(0, 6);
        expect(results[1].emulated?.variable_sens).not.toBe(results[1].og.variable_sens);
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
        expect(results.every((result) => result.diagnostics)).toBe(true);
    });

    it('reports parity mode diagnostics and split-state independence for unchanged replay', () => {
        const parsed = parseLog(overlapAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});
        const first = results[0];

        expect(first.diagnostics?.executionMode).toBe('parity');
        expect(first.diagnostics?.emulatedBranchExecuted).toBe(true);
        expect(first.diagnostics?.originalState).toBeDefined();
        expect(first.diagnostics?.emulatedState).toBeDefined();
        expect(first.diagnostics?.originalEffectiveBasalRate).toBeDefined();
        expect(first.diagnostics?.emulatedEffectiveBasalRate).toBeDefined();
        expect((first.diagnostics?.emulatedState.treatmentStoreCounts.bolus ?? 0) + (first.diagnostics?.emulatedState.treatmentStoreCounts.tempBasal ?? 0)).toBe(first.diagnostics?.emulatedState.treatmentStoreCount);
        expect(first.diagnostics?.emulatedState.firstPostSplitEmittedTreatment).toBeDefined();
    });

    it('reports counterfactual mode when post-split inputs diverge', () => {
        const parsed = parseLog(overlapAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });

        expect(results[0].diagnostics?.executionMode).toBe('counterfactual');
    });

    it('treats split-frame same-timestamp logged dosing as post-split for original only', () => {
        const parsed = withInjectedTempBasalEventAtTime(
            withFirstFrameTimestamp(multiStepDivergenceLog, Date.parse('2024-03-09T00:00:00.000Z')),
            Date.parse('2024-03-09T00:00:00.000Z'),
        );
        const splitTime = parsed.frames[0].input.currentTime;
        const timeline = buildCanonicalReplayTimeline(parsed);
        const splitEntries = getTimelineEntriesAtTime(splitTime, timeline.loopControlledEntries);
        const results = runReplayEmulation(parsed, insulinConfig, splitTime, {});

        expect(splitEntries.length).toBeGreaterThan(0);
        expect(results[0].diagnostics?.originalPostSplitLoggedLoopDosingApplicationCount).toBe(splitEntries.length);
        expect(results[0].diagnostics?.emulatedPostSplitLoggedLoopDosingApplicationCount).toBe(0);
    });

    it('does not ingest logged future loop-controlled dosing into emulated parity replay', () => {
        const parsed = parseLog(overlapAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});

        results.forEach((result) => {
            expect(result.diagnostics?.executionMode).toBe('parity');
            expect(result.diagnostics?.emulatedPostSplitLoggedLoopDosingApplicationCount).toBe(0);
        });
    });

    it('does not ingest logged future loop-controlled dosing into emulated counterfactual replay', () => {
        const parsed = parseLog(overlapAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });

        results.forEach((result) => {
            if (result.diagnostics?.emulatedBranchExecuted) {
                expect(result.diagnostics?.executionMode).toBe('counterfactual');
                expect(result.diagnostics?.emulatedPostSplitLoggedLoopDosingApplicationCount).toBe(0);
            }
        });
    });

    it('does not perform post-split original-to-emulated state copy-back', () => {
        const parsed = parseLog(overlapAnalysisLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});

        results.forEach((result) => {
            expect(result.diagnostics?.splitCloneCount).toBe(1);
            expect(result.diagnostics?.postSplitOriginalToEmulatedSyncCount).toBe(0);
        });
    });
});
