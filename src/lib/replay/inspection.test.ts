import { describe, expect, it } from 'vitest';

import analysisV3Log from '../../../test-data/analysis-v3.log?raw';
import partialApproximateLog from '../fixtures/analysis-log.schema-v3.partial-seed.jsonl?raw';
import tempBasalLog from '../fixtures/analysis-log.schema-v3.temp-basal.jsonl?raw';
import { parseLog } from '../readaapslog';
import { runReplayEmulation } from './branch';
import { buildReplayInspectionModel, buildSelectedFrameInspection } from './inspection';
import { buildReplayValidationReport } from './validation';
import type { ParsedAnalysisLog } from '../types';

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: true,
    insulinPeakTime: 55,
} as const;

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

/**
 * Pull one named delta out of the compact inspection payload.
 * The report is intentionally field-oriented, so field lookup captures the
 * contract more clearly than a whole-array deep equality assertion.
 */
function findDeltaByField(
    deltas: Array<{ field: string; delta?: number }> | undefined,
    field: string,
) {
    return deltas?.find((entry) => entry.field === field);
}

/**
 * The helper only touches a narrow slice of the frame/result/report shape. These small
 * fixtures keep the focused inspection tests readable while still exercising the same
 * payload the browser will consume later.
 */
function buildManualInspectionFixture() {
    const time = Date.parse('2024-03-09T16:00:00.000Z');
    const frame = {
        input: {
            currentTime: time,
            currentTemp: { temp: 'absolute', rate: 1.1, duration: 25, minutesrunning: 5 },
            profile: {
                current_basal: 1.1,
                target_bg: 100,
                min_bg: 90,
                max_bg: 110,
                sens: 45,
                carb_ratio: 9,
                profile_percentage: 100,
                temptargetSet: false,
            },
        },
        loggedResult: {
            bg: 110,
            eventualBG: 118,
            IOB: 1.4,
            rate: 1.1,
            duration: 30,
            variable_sens: 45,
            reason: 'logged baseline',
        },
    } as any;

    const originalContext = {
        activeTemp: { temp: 'absolute', rate: 1.1, duration: 25, minutesrunning: 5 },
        derivedProfile: {
            current_basal: 1.1,
            target_bg: 100,
            min_bg: 90,
            max_bg: 110,
            sens: 45,
            carb_ratio: 9,
            profile_percentage: 100,
            temptargetSet: false,
        },
        recentTreatments: {
            latestTreatment: { type: 'temp_basal', timestamp: time - 300_000, rate: 1.1, duration: 30 },
            latestAppliedTreatment: undefined,
            firstPostSplitEmittedTreatment: undefined,
            hasEmulatedDosingHistory: false,
        },
    } as const;

    const emulatedContext = {
        ...originalContext,
        recentTreatments: {
            ...originalContext.recentTreatments,
            hasEmulatedDosingHistory: true,
        },
    } as const;

    const originalBranch = {
        bg: 110,
        eventualBG: 118,
        currentBasal: 1.1,
        insulin: { iob: 1.4 },
        rate: 1.1,
        duration: 30,
        variable_sens: 45,
        reason: 'original replay',
        autoISF_msg: '',
        effectiveBasalRate: 1.1,
        effectiveBasalDuration: 30,
    } as any;

    const emulatedBranch = {
        ...originalBranch,
        reason: 'emulated replay',
    } as any;

    const results = [
        {
            diagnostics: {
                executionMode: 'parity',
                emulatedBranchExecuted: true,
                originalContext,
                emulatedContext,
            },
        },
    ] as any;

    const report = {
        fidelity: { level: 'exact', reasons: [] },
        runtime: { mode: 'exact_replay_supported', unsupportedReasons: [] },
        tolerances: {},
        missingEventClasses: [],
        frames: [
            {
                time,
                logged: frame.loggedResult,
                original: originalBranch,
                emulated: emulatedBranch,
                originalVsLogged: { matched: true, hasReference: true, deltas: {}, reasons: [] },
                emulatedVsOriginal: { matched: true, hasReference: true, deltas: {}, reasons: [] },
            },
        ],
        sections: {
            runtimeUnsupported: [],
            runtimeNotes: [],
            importFidelity: [],
            checkpointContinuity: [],
            originalParity: [],
            emulatedDivergence: [],
            pumpEnactment: [],
        },
        summary: {
            totalFrames: 1,
            loggedFrameCount: 1,
            originalWithinToleranceCount: 1,
            originalWithinToleranceRatio: 1,
            meanAbsBgDelta: 0,
            meanAbsEventualBgDelta: 0,
            maxAbsEventualBgDelta: 0,
            maxAbsCurrentBasalDelta: 0,
            maxAbsIobDelta: 0,
            maxAbsRateDelta: 0,
            maxAbsDurationDelta: 0,
            maxAbsUnitsDelta: 0,
            maxAbsVariableSensDelta: 0,
            parityStatus: 'exact_parity',
            emulationStatus: 'aligned_with_original',
            emulatedDivergenceFrameCount: 0,
            warnings: [],
        },
    } as any;

    return { frames: [frame], results, report, time };
}

describe('replay inspection helper', () => {
    it('builds a high-confidence no-drift summary for aligned frames', () => {
        const { frames, results, report, time } = buildManualInspectionFixture();
        const inspection = buildReplayInspectionModel(frames, results, report);
        const selected = buildSelectedFrameInspection(frames, results, report, time);

        expect(inspection.support.level).toBe('high');
        expect(inspection.firstOriginalDrift.status).toBe('within_tolerance');
        expect(inspection.firstEmulatedDivergence.status).toBe('aligned');
        expect(selected?.comparisons.originalVsLogged.status).toBe('within_tolerance');
        expect(selected?.comparisons.emulatedVsOriginal.status).toBe('aligned');
        expect(selected?.branches.original?.context?.activeTemp.rate).toBe(1.1);
    });

    it('returns undefined when the selected timestamp is absent from replay results', () => {
        const { frames, results, report } = buildManualInspectionFixture();

        expect(buildSelectedFrameInspection(frames, results, report, Date.parse('2024-03-09T16:05:00.000Z'))).toBeUndefined();
    });

    it('keeps baseline drift and emulated divergence separately labeled on the same real-log frame', () => {
        const parsed = parseLog(analysisV3Log);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, {});
        const report = buildReplayValidationReport(parsed, results);

        expect(report.inspection.firstOriginalDrift.timeIso).toBe('2026-03-16T23:04:48.068Z');
        expect(report.inspection.firstEmulatedDivergence.timeIso).toBe('2026-03-16T23:04:48.068Z');
        expect(report.inspection.firstOriginalDrift.label).toBe('Original replay vs logged baseline');
        expect(report.inspection.firstEmulatedDivergence.label).toBe('Emulated branch vs original branch');
        const originalCurrentBasalDelta = findDeltaByField(
            report.inspection.firstOriginalDrift.deltas,
            'currentBasal',
        );
        const originalDurationDelta = findDeltaByField(
            report.inspection.firstOriginalDrift.deltas,
            'duration',
        );
        const emulatedDurationDelta = findDeltaByField(
            report.inspection.firstEmulatedDivergence.deltas,
            'duration',
        );

        // The contract here is localization and labeling, not one exact numeric drift
        // value. The real log can shift as replay fidelity changes, but these fields must
        // stay visible on the first-drift frame for both baseline and emulated branches.
        expect(originalCurrentBasalDelta).toMatchObject({ field: 'currentBasal' });
        expect(typeof originalCurrentBasalDelta?.delta).toBe('number');
        expect(originalDurationDelta).toMatchObject({ field: 'duration' });
        expect(originalDurationDelta?.delta).not.toBe(0);
        expect(emulatedDurationDelta).toMatchObject({ field: 'duration' });
        expect(emulatedDurationDelta?.delta).not.toBe(0);
        expect(report.inspection.firstOriginalDrift.explanation?.branches.original?.context?.derivedProfile.current_basal).toBeDefined();
        expect(report.inspection.firstEmulatedDivergence.explanation?.branches.emulated?.context?.recentTreatments.hasEmulatedDosingHistory).toBe(true);
    });

    it('marks the stop boundary explicitly when counterfactual replay truncates', () => {
        const parsed = cloneParsedWithFrameSequence(tempBasalLog, [
            { minutesLater: 5 },
            { minutesLater: 10, profilePatch: { sens: 44 } },
        ]);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });
        const report = buildReplayValidationReport(parsed, results);
        const selected = buildSelectedFrameInspection(
            parsed.frames,
            results,
            report,
            parsed.frames[2].input.currentTime,
        );

        expect(selected?.comparisons.emulatedVsOriginal.status).toBe('stopped');
        expect(selected?.comparisons.emulatedVsOriginal.counterfactualStop).toMatchObject({
            conflictingFields: ['sens'],
        });
        expect(selected?.comparisons.emulatedVsOriginal.reasons).toEqual([
            'Counterfactual replay stopped because logged profile changed beneath overridden field: sens.',
        ]);
        expect(selected?.branches.emulated).toBeUndefined();
    });

    it('uses the stop boundary as the first emulated event when replay never gets to diverge', () => {
        const parsed = cloneParsedWithFrameSequence(tempBasalLog, [
            { minutesLater: 5, profilePatch: { sens: 44 } },
        ]);
        const splitTime = parsed.frames[1].input.currentTime;
        const results = runReplayEmulation(parsed, insulinConfig, splitTime, { sens: 38 });
        const report = buildReplayValidationReport(parsed, results);

        expect(report.inspection.firstEmulatedDivergence.status).toBe('stopped');
        expect(report.inspection.firstEmulatedDivergence.time).toBe(splitTime);
        expect(report.inspection.firstEmulatedDivergence.counterfactualStop?.reason).toBe('logged_profile_override_conflict');
    });

    it('labels unsupported-runtime logs with limited confidence instead of a fake first frame', () => {
        const parsed = parseLog(partialApproximateLog);
        const results = runReplayEmulation(parsed, insulinConfig);
        const report = buildReplayValidationReport(parsed, results);

        expect(report.inspection.support.level).toBe('limited');
        expect(report.inspection.firstOriginalDrift.status).toBe('runtime_unsupported');
        expect(report.inspection.firstEmulatedDivergence.status).toBe('runtime_unsupported');
        expect(report.inspection.firstOriginalDrift.time).toBeUndefined();
        expect(report.inspection.firstEmulatedDivergence.time).toBeUndefined();
    });

    it('keeps missing logged results and absent emulated branches visible in the selected-frame payload', () => {
        const { frames, report, time } = buildManualInspectionFixture();
        const results = [
            {
                diagnostics: {
                    executionMode: 'parity',
                    emulatedBranchExecuted: false,
                    originalContext: report.frames[0].original ? buildManualInspectionFixture().results[0].diagnostics.originalContext : undefined,
                },
            },
        ] as any;
        const sparseReport = {
            ...report,
            frames: [
                {
                    ...report.frames[0],
                    logged: undefined,
                    emulated: undefined,
                    originalVsLogged: { matched: true, hasReference: false, deltas: {}, reasons: ['no logged determine-basal result available'] },
                    emulatedVsOriginal: undefined,
                },
            ],
        } as any;

        const selected = buildSelectedFrameInspection(frames, results, sparseReport, time);

        expect(selected?.comparisons.originalVsLogged.status).toBe('no_logged_reference');
        expect(selected?.comparisons.emulatedVsOriginal.status).toBe('not_run');
        expect(selected?.branches.emulated).toBeUndefined();
    });
});
