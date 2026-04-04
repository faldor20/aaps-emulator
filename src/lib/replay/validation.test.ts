import { describe, expect, it } from 'vitest';

import partialApproximateLog from '../fixtures/analysis-log.schema-v3.partial-seed.jsonl?raw';
import seededExactLog from '../fixtures/analysis-log.schema-v3.seeded.jsonl?raw';
import tempBasalLog from '../fixtures/analysis-log.schema-v3.temp-basal.jsonl?raw';
import analysisV3Log from '../../../test-data/analysis-v3.log?raw';
import { parseLog } from '../readaapslog';
import { runReplayEmulation } from './branch';
import { compareLoggedAndReplayed } from './branchComparison';
import { buildReplayValidationReport, summarizeValidationWarnings } from './validation';
import { buildReplayValidationGrading } from './validationGrades';
import type { ParsedAnalysisLog } from '../types';

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: true,
    insulinPeakTime: 55,
};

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

describe('replay validation reporting', () => {
    it('reports seeded v3 fixtures as exact with runtime support for the currently executed families', () => {
        const parsed = parseLog(seededExactLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(report.fidelity.level).toBe('exact');
        expect(report.runtime.mode).toBe('exact_replay_supported');
        expect(report.summary.parityStatus).toBe('drift_detected');
        expect(report.sections.runtimeUnsupported).toEqual([]);
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.seed.insulin.currentTemp).toEqual(
            parsed.bootstrapSeed?.payload.insulin.currentTemp,
        );
        expect(parsed.replayRuntime.contract.checkpoints).toEqual(parsed.checkpointSeeds);
    });

    it('downgrades foundational v3 logs that include unsupported runtime families', () => {
        const parsed = parseLog(tempBasalLog.replace(
            '{"schemaVersion":3,"event":"treatment.bolus"',
            '{"schemaVersion":3,"event":"treatment.extended_bolus","action":"start","entityId":"eb-x","extendedBolus":{"startTime":1710000660000,"amount":0.5,"duration":30,"isEmulatingTempBasal":false}}\n{"schemaVersion":3,"event":"treatment.bolus"'
        ));
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(report.runtime.mode).toBe('validation_only_unsupported');
        expect(report.sections.runtimeUnsupported.map((warning) => warning.code)).toContain('unsupported_v3_event_family');
    });

    it('reports partial v3 fixtures with stable missing coverage warnings', () => {
        const parsed = parseLog(partialApproximateLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(report.fidelity.level).toBe('approximate');
        expect(report.runtime.mode).toBe('validation_only_unsupported');
        expect(report.summary.parityStatus).toBe('runtime_unsupported');
        expect(report.grading.runtime.band).toBe('runtime_unsupported');
        expect(report.grading.parity.band).toBe('runtime_unsupported');
        expect(report.grading.overall.band).toBe('runtime_unsupported');
        expect(report.sections.runtimeUnsupported.map((warning) => warning.code)).toEqual(expect.arrayContaining([
            'runtime_replay_unsupported',
            'missing_seed_insulin_history24h',
            'missing_seed_profile_basal_schedule',
            'insufficient_v3_coverage',
        ]));
        expect(report.inspection.support.level).toBe('limited');
        expect(report.inspection.firstOriginalDrift.status).toBe('runtime_unsupported');
        expect(report.inspection.firstEmulatedDivergence.status).toBe('runtime_unsupported');
        expect(summarizeValidationWarnings(report)).toContain('Runtime replay did not execute for this log.');
    });

    it('keeps real-log drift metadata and grouped sections mechanically inspectable', () => {
        const parsed = parseLog(analysisV3Log);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));
        const firstDriftFrame = report.frames.find(
            (frame) => frame.originalVsLogged?.hasReference && !frame.originalVsLogged.matched,
        );

        expect(report.runtime.mode).toBe('exact_replay_supported');
        expect(parsed.checkpointValidations.every((validation) => validation.matched)).toBe(true);
        expect(report.summary.parityStatus).toBe('drift_detected');
        expect(report.grading.runtime.band).toBe('supported');
        expect(report.grading.parity.band).toBe('out_of_band');
        expect(report.grading.overall.band).toBe('out_of_band');
        expect(report.summary.maxAbsCurrentBasalDelta).toBe(0);
        expect(report.summary.firstOriginalDriftTime).toBe(firstDriftFrame?.time);
        expect(report.inspection.support.level).toBe('guarded');
        expect(report.inspection.firstOriginalDrift.time).toBe(report.summary.firstOriginalDriftTime);
        expect(report.inspection.firstOriginalDrift.label).toBe('Original replay vs logged baseline');
        expect(firstDriftFrame?.originalVsLogged?.deltas.currentBasal).toBeUndefined();
        expect(firstDriftFrame?.originalVsLogged?.reasons.some((reason) => reason.includes('currentBasal'))).toBe(false);
        expect(report.sections.runtimeNotes.map((warning) => warning.code)).toEqual(expect.arrayContaining([
            'runtime_support_note_checkpoint_meals',
            'runtime_support_note_checkpoint_temp_rounding',
            'runtime_support_note_extended_bolus',
        ]));
        expect(report.sections.originalParity.map((warning) => warning.code)).toContain('large_original_drift');
        expect(report.sections.checkpointContinuity).toEqual([]);
    });

    it('reports emulated divergence on override runs for v3 fixtures', () => {
        const parsed = parseLog(tempBasalLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });
        const report = buildReplayValidationReport(parsed, results);

        expect(report.frames).toHaveLength(parsed.frames.length);
        expect(report.summary.emulationStatus).toBe('diverged_from_original');
        expect(report.summary.emulatedDivergenceFrameCount).toBeGreaterThan(0);
        expect(report.inspection.firstEmulatedDivergence.status).toBe('diverged');
        expect(report.inspection.firstEmulatedDivergence.time).toBe(report.summary.firstEmulatedDivergenceTime);
        expect(report.inspection.firstEmulatedDivergence.label).toBe('Emulated branch vs original branch');
        expect(report.sections.emulatedDivergence.map((warning) => warning.code)).toContain('emulated_divergence_detected');
    });

    it('reports a late logged override conflict as an explicit counterfactual stop', () => {
        const parsed = cloneParsedWithFrameSequence(tempBasalLog, [
            { minutesLater: 5 },
            { minutesLater: 10, profilePatch: { target_bg: 104 } },
            { minutesLater: 15, profilePatch: { target_bg: 104 } },
        ]);
        const report = buildReplayValidationReport(
            parsed,
            runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38, target_bg: 95 }),
        );

        expect(report.summary.emulationStatus).toBe('stopped_by_override_conflict');
        expect(report.summary.counterfactualStop).toMatchObject({
            status: 'stopped',
            reason: 'logged_profile_override_conflict',
            conflictingFields: ['target_bg'],
        });
        expect(report.summary.counterfactualStop?.time).toBe(parsed.frames[2].input.currentTime);
        expect(report.summary.emulatedDivergenceFrameCount).toBeGreaterThan(0);
        expect(report.summary.firstEmulatedDivergenceTime).toBe(parsed.frames[0].input.currentTime);
        expect(report.frames[2].counterfactualStop?.time).toBe(parsed.frames[2].input.currentTime);
        expect(report.sections.emulatedDivergence.map((warning) => warning.code)).toEqual(expect.arrayContaining([
            'emulated_divergence_detected',
            'counterfactual_stopped',
        ]));
    });

    it('keeps stopped counterfactual runs distinct from diverged runs when the stop happens at the first split frame', () => {
        const parsed = cloneParsedWithFrameSequence(tempBasalLog, [
            { minutesLater: 5, profilePatch: { sens: 44 } },
        ]);
        const splitTime = parsed.frames[1].input.currentTime;
        const report = buildReplayValidationReport(
            parsed,
            runReplayEmulation(parsed, insulinConfig, splitTime, { sens: 38 }),
        );

        expect(report.summary.emulationStatus).toBe('stopped_by_override_conflict');
        expect(report.summary.firstEmulatedDivergenceTime).toBeUndefined();
        expect(report.summary.counterfactualStop?.time).toBe(splitTime);
        expect(report.inspection.firstEmulatedDivergence.status).toBe('stopped');
        expect(report.inspection.firstEmulatedDivergence.time).toBe(splitTime);
    });

    it('surfaces checkpoint conflict warnings in validation sections', () => {
        const parsed = parseLog([
            '{"schemaVersion":3,"event":"replay.seed","timestamp":1710000000000,"replaySeed":{"source":"seed-a","coverage":{"insulinHistory":"complete","insulinHistory24h":"complete","currentTemp":"complete","extendedBolus":"missing","basalProfile":"complete","glucoseHistory":"complete","mealState":"complete","tempTargets":"complete","runningMode":"complete","sensitivityState":"missing","activityState":"missing","pumpEnactment":"missing"},"continuity":{"reason":"export_start"},"profile":{"basalprofile":[{"minutes":0,"rate":0.9}],"current_basal":0.9,"target_bg":100,"min_bg":90,"max_bg":110,"sens":45,"carb_ratio":9,"dia":9,"profile":{"target_bg":100,"sens":45}},"glucose":{"atTime":1710000000000,"glucoseStatus":{"glucose":140,"noise":0,"delta":1,"short_avgdelta":1,"long_avgdelta":1,"date":1710000000000},"history":[]},"insulin":{"history":[{"kind":"temp_basal","timestamp":"2024-03-09T15:55:00.000Z","rate":1.2,"duration":30}],"history24":[{"kind":"temp_basal","timestamp":"2024-03-09T15:55:00.000Z","rate":1.2,"duration":30}],"currentTemp":{"temp":"absolute","duration":25,"rate":1.2,"minutesrunning":5}},"meals":{"carbs":0,"mealCOB":0,"lastCarbTime":0,"lastBolusTime":0,"entries":[]},"tempTargets":{"history":[]},"runningMode":{"active":{"mode":"CLOSED_LOOP","startTime":1710000000000}}}}',
            '{"schemaVersion":3,"event":"replay.seed","timestamp":1710000600000,"replaySeed":{"source":"seed-b","coverage":{"insulinHistory":"complete","insulinHistory24h":"complete","currentTemp":"complete","extendedBolus":"missing","basalProfile":"complete","glucoseHistory":"complete","mealState":"complete","tempTargets":"complete","runningMode":"complete","sensitivityState":"missing","activityState":"missing","pumpEnactment":"missing"},"continuity":{"reason":"manual_export"},"profile":{"basalprofile":[{"minutes":0,"rate":0.9}],"current_basal":0.9,"target_bg":100,"min_bg":90,"max_bg":110,"sens":45,"carb_ratio":9,"dia":9,"profile":{"target_bg":100,"sens":45}},"glucose":{"atTime":1710000600000,"glucoseStatus":{"glucose":145,"noise":0,"delta":1,"short_avgdelta":1,"long_avgdelta":1,"date":1710000600000},"history":[]},"insulin":{"history":[{"kind":"temp_basal","timestamp":"2024-03-09T15:55:00.000Z","rate":1.2,"duration":30}],"history24":[{"kind":"temp_basal","timestamp":"2024-03-09T15:55:00.000Z","rate":1.2,"duration":30}],"currentTemp":{"temp":"absolute","duration":10,"rate":0.4,"minutesrunning":20}},"meals":{"carbs":0,"mealCOB":0,"lastCarbTime":0,"lastBolusTime":0,"entries":[]},"tempTargets":{"history":[]},"runningMode":{"active":{"mode":"CLOSED_LOOP","startTime":1710000600000}}}}',
            '{"schemaVersion":3,"event":"aps.determine_basal","timestamp":1710000600000,"algorithm":"AUTO_ISF","inputs":{"glucoseStatus":{"glucose":145,"noise":0,"delta":1,"short_avgdelta":1,"long_avgdelta":1,"date":1710000600000,"dura_ISF_minutes":0,"dura_ISF_average":0,"useFSL1minuteRaw":false,"parabola_fit_correlation":0,"parabola_fit_minutes":0,"parabola_fit_last_delta":0,"parabola_fit_next_delta":0,"parabola_fit_a0":0,"parabola_fit_a1":0,"parabola_fit_a2":0,"bg_acceleration":0},"iobData":[{"iob":0.3,"basaliob":0.2,"bolussnooze":0,"activity":0.01,"lastBolusTime":0,"time":1710000600000}],"currentTemp":{"temp":"absolute","duration":10,"rate":1.2,"minutesrunning":20},"profile":{"max_iob":3,"type":"current","max_daily_basal":0.9,"max_basal":3,"min_bg":90,"max_bg":110,"target_bg":100,"carb_ratio":9,"sens":45,"max_daily_safety_multiplier":3,"current_basal_safety_multiplier":4,"high_temptarget_raises_sensitivity":false,"low_temptarget_lowers_sensitivity":false,"sensitivity_raises_target":false,"resistance_lowers_target":false,"adv_target_adjustments":false,"exercise_mode":false,"half_basal_exercise_target":160,"maxCOB":120,"skip_neutral_temps":false,"remainingCarbsCap":90,"enableUAM":true,"A52_risk_enable":false,"SMBInterval":3,"enableSMB_with_COB":true,"enableSMB_with_temptarget":true,"allowSMB_with_high_temptarget":false,"enableSMB_always":false,"enableSMB_after_carbs":true,"maxSMBBasalMinutes":30,"maxUAMSMBBasalMinutes":30,"bolus_increment":0.1,"carbsReqThreshold":1,"current_basal":0.9,"temptargetSet":false,"autosens_max":1.2,"autoISF_version":"test","enable_autoISF":true,"autoISF_max":1.2,"autoISF_min":0.8,"bgAccel_ISF_weight":0,"bgBrake_ISF_weight":0,"pp_ISF_weight":0,"lower_ISFrange_weight":0,"higher_ISFrange_weight":0,"dura_ISF_weight":0,"smb_delivery_ratio":0.5,"smb_delivery_ratio_min":0.5,"smb_delivery_ratio_max":0.5,"smb_delivery_ratio_bg_range":0,"smb_max_range_extension":0,"enableSMB_EvenOn_OddOff_always":false,"iob_threshold_percent":100,"profile_percentage":100,"out_units":"mg/dL","recentSteps5Minutes":0,"recentSteps10Minutes":0,"recentSteps15Minutes":0,"recentSteps30Minutes":0,"recentSteps60Minutes":0,"activity_detection":false,"phone_moved":false,"activity_scale_factor":1,"inactivity_scale_factor":1,"ignore_inactivity_overnight":false,"inactivity_idle_start":0,"inactivity_idle_end":0,"time_since_start":0,"basalprofile":[{"minutes":0,"rate":0.9}],"dia":9},"mealData":{"carbs":0,"mealCOB":0,"slopeFromMaxDeviation":0,"slopeFromMinDeviation":0,"lastBolusTime":0,"lastCarbTime":0,"bwFound":false,"bwCarbs":false},"autosensData":{"ratio":1},"microBolusAllowed":true,"reservoirData":0,"smbAlwaysAllowed":false,"currentTime":1710000600000,"flatBGsDetected":false},"result":{}}',
        ].join('\n'));
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(parsed.checkpointValidations.some((validation) => !validation.matched)).toBe(true);
        expect(report.sections.checkpointContinuity.map((warning) => warning.code)).toContain('checkpoint_temp_conflict');
    });

    it('keeps checkpoint diagnostics out of import-fidelity warnings', () => {
        const parsed = parseLog([
            '{"schemaVersion":3,"event":"replay.seed","timestamp":1710000000000,"replaySeed":{"source":"seed-a","coverage":{"insulinHistory":"complete","insulinHistory24h":"complete","currentTemp":"complete","extendedBolus":"missing","basalProfile":"complete","glucoseHistory":"complete","mealState":"complete","tempTargets":"complete","runningMode":"complete","sensitivityState":"missing","activityState":"missing","pumpEnactment":"missing"},"continuity":{"reason":"export_start"},"profile":{"basalprofile":[{"minutes":0,"rate":0.9}],"current_basal":0.9,"target_bg":100,"min_bg":90,"max_bg":110,"sens":45,"carb_ratio":9,"dia":9,"profile":{"target_bg":100,"sens":45}},"glucose":{"atTime":1710000000000,"glucoseStatus":{"glucose":140,"noise":0,"delta":1,"short_avgdelta":1,"long_avgdelta":1,"date":1710000000000},"history":[]},"insulin":{"history":[{"kind":"temp_basal","timestamp":"2024-03-09T15:55:00.000Z","rate":1.2,"duration":30}],"history24":[{"kind":"temp_basal","timestamp":"2024-03-09T15:55:00.000Z","rate":1.2,"duration":30}],"currentTemp":{"temp":"absolute","duration":25,"rate":1.2,"minutesrunning":5}},"meals":{"carbs":0,"mealCOB":0,"lastCarbTime":0,"lastBolusTime":0,"entries":[]},"tempTargets":{"history":[]},"runningMode":{"active":{"mode":"CLOSED_LOOP","startTime":1710000000000}}}}',
            '{"schemaVersion":3,"event":"replay.seed","timestamp":1710000600000,"replaySeed":{"source":"seed-b","coverage":{"insulinHistory":"complete","insulinHistory24h":"complete","currentTemp":"complete","extendedBolus":"missing","basalProfile":"complete","glucoseHistory":"complete","mealState":"complete","tempTargets":"complete","runningMode":"complete","sensitivityState":"missing","activityState":"missing","pumpEnactment":"missing"},"continuity":{"reason":"manual_export"},"profile":{"basalprofile":[{"minutes":0,"rate":0.9}],"current_basal":0.9,"target_bg":100,"min_bg":90,"max_bg":110,"sens":45,"carb_ratio":9,"dia":9,"profile":{"target_bg":100,"sens":45}},"glucose":{"atTime":1710000600000,"glucoseStatus":{"glucose":145,"noise":0,"delta":1,"short_avgdelta":1,"long_avgdelta":1,"date":1710000600000},"history":[]},"insulin":{"history":[{"kind":"temp_basal","timestamp":"2024-03-09T15:55:00.000Z","rate":1.2,"duration":30}],"history24":[{"kind":"temp_basal","timestamp":"2024-03-09T15:55:00.000Z","rate":1.2,"duration":30}],"currentTemp":{"temp":"absolute","duration":10,"rate":0.4,"minutesrunning":20}},"meals":{"carbs":0,"mealCOB":0,"lastCarbTime":0,"lastBolusTime":0,"entries":[]},"tempTargets":{"history":[]},"runningMode":{"active":{"mode":"CLOSED_LOOP","startTime":1710000600000}}}}',
            '{"schemaVersion":3,"event":"aps.determine_basal","timestamp":1710000600000,"algorithm":"AUTO_ISF","inputs":{"glucoseStatus":{"glucose":145,"noise":0,"delta":1,"short_avgdelta":1,"long_avgdelta":1,"date":1710000600000,"dura_ISF_minutes":0,"dura_ISF_average":0,"useFSL1minuteRaw":false,"parabola_fit_correlation":0,"parabola_fit_minutes":0,"parabola_fit_last_delta":0,"parabola_fit_next_delta":0,"parabola_fit_a0":0,"parabola_fit_a1":0,"parabola_fit_a2":0,"bg_acceleration":0},"iobData":[{"iob":0.3,"basaliob":0.2,"bolussnooze":0,"activity":0.01,"lastBolusTime":0,"time":1710000600000}],"currentTemp":{"temp":"absolute","duration":10,"rate":1.2,"minutesrunning":20},"profile":{"max_iob":3,"type":"current","max_daily_basal":0.9,"max_basal":3,"min_bg":90,"max_bg":110,"target_bg":100,"carb_ratio":9,"sens":45,"max_daily_safety_multiplier":3,"current_basal_safety_multiplier":4,"high_temptarget_raises_sensitivity":false,"low_temptarget_lowers_sensitivity":false,"sensitivity_raises_target":false,"resistance_lowers_target":false,"adv_target_adjustments":false,"exercise_mode":false,"half_basal_exercise_target":160,"maxCOB":120,"skip_neutral_temps":false,"remainingCarbsCap":90,"enableUAM":true,"A52_risk_enable":false,"SMBInterval":3,"enableSMB_with_COB":true,"enableSMB_with_temptarget":true,"allowSMB_with_high_temptarget":false,"enableSMB_always":false,"enableSMB_after_carbs":true,"maxSMBBasalMinutes":30,"maxUAMSMBBasalMinutes":30,"bolus_increment":0.1,"carbsReqThreshold":1,"current_basal":0.9,"temptargetSet":false,"autosens_max":1.2,"autoISF_version":"test","enable_autoISF":true,"autoISF_max":1.2,"autoISF_min":0.8,"bgAccel_ISF_weight":0,"bgBrake_ISF_weight":0,"pp_ISF_weight":0,"lower_ISFrange_weight":0,"higher_ISFrange_weight":0,"dura_ISF_weight":0,"smb_delivery_ratio":0.5,"smb_delivery_ratio_min":0.5,"smb_delivery_ratio_max":0.5,"smb_delivery_ratio_bg_range":0,"smb_max_range_extension":0,"enableSMB_EvenOn_OddOff_always":false,"iob_threshold_percent":100,"profile_percentage":100},"autosensData":{"ratio":1},"mealData":{"carbs":0,"mealCOB":0,"lastCarbTime":0,"lastBolusTime":0,"slopeFromMaxDeviation":0,"slopeFromMinDeviation":0},"tempTarget":{},"microBolusAllowed":false,"reservoir_data":0,"currentTime":1710000600000,"flatBGsDetected":false},"result":{}}',
        ].join('\n'));
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(report.sections.checkpointContinuity.map((warning) => warning.code)).toContain('checkpoint_temp_conflict');
        expect(report.sections.importFidelity.map((warning) => warning.code)).not.toContain('checkpoint_temp_conflict');
        expect(report.sections.importFidelity.every((warning) => !warning.message.includes('Checkpoint'))).toBe(true);
    });

    it('tolerates one-minute checkpoint active temp duration drift', () => {
        const parsed = parseLog([
            JSON.stringify({
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: {
                        insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'temp_basal', timestamp: '2024-03-09T16:00:31.000Z', rate: 1.2, duration: 30 }],
                        history24: [{ kind: 'temp_basal', timestamp: '2024-03-09T16:00:31.000Z', rate: 1.2, duration: 30 }],
                        currentTemp: { temp: 'absolute', duration: 29, rate: 1.2, minutesrunning: 1 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'aps.determine_basal',
                timestamp: 1710000000000,
                algorithm: 'AUTO_ISF',
                inputs: JSON.parse(JSON.stringify(parseLog(tempBasalLog).frames[0].input)),
                result: {},
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: {
                        insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'temp_basal', timestamp: '2024-03-09T16:00:31.000Z', rate: 1.2, duration: 30 }],
                        history24: [{ kind: 'temp_basal', timestamp: '2024-03-09T16:00:31.000Z', rate: 1.2, duration: 30 }],
                        currentTemp: { temp: 'absolute', duration: 20, rate: 1.2, minutesrunning: 10 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            }),
        ].join('\n'));
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(report.sections.checkpointContinuity.map((warning) => warning.code)).not.toContain('checkpoint_temp_conflict');
    });

    it('accepts current_basal drift at the 0.01 tolerance boundary', () => {
        const validation = compareLoggedAndReplayed(
            { bg: 100 },
            { bg: 100 } as any,
            1.2,
            1.21,
        );

        expect(validation.matched).toBe(true);
        expect(validation.deltas.currentBasal).toBeUndefined();
    });

    it('fails current_basal drift just beyond the 0.01 tolerance boundary', () => {
        const validation = compareLoggedAndReplayed(
            { bg: 100 },
            { bg: 100 } as any,
            1.2,
            1.211,
        );

        expect(validation.matched).toBe(false);
        expect(validation.deltas.currentBasal).toBeCloseTo(0.011, 6);
        expect(validation.reasons.some((reason) => reason.includes('currentBasal'))).toBe(true);
    });

    it('surfaces replay support notes about current emulator limits', () => {
        const parsed = parseLog(tempBasalLog.replace(
            '{"schemaVersion":3,"event":"treatment.bolus"',
            '{"schemaVersion":3,"event":"treatment.extended_bolus","action":"start","entityId":"eb-x","extendedBolus":{"startTime":1710000660000,"amount":0.5,"duration":30,"isEmulatingTempBasal":false}}\n{"schemaVersion":3,"event":"treatment.bolus"'
        ));
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(report.sections.runtimeNotes.map((warning) => warning.code)).toEqual(expect.arrayContaining([
            'runtime_support_note_loop_families',
            'runtime_support_note_checkpoint_meals',
            'runtime_support_note_checkpoint_temp_rounding',
            'runtime_support_note_extended_bolus',
        ]));
        expect(summarizeValidationWarnings(report)).toContain('Checkpoint meal continuity currently validates meal entries and lastBolusTime only; exact mealCOB/carbs snapshot parity is not yet modeled.');
    });

    it('includes checkpoint split diagnostics in checkpoint continuity reporting', () => {
        const firstFrame = parseLog(tempBasalLog).frames[0];
        const parsed = parseLog([
            JSON.stringify({
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'missing',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'partial',
                        tempTargets: 'partial',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: { history: [], history24: [], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } },
                    meals: {},
                    tempTargets: {},
                    runningMode: {},
                },
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'aps.determine_basal',
                timestamp: 1710000000000,
                algorithm: 'AUTO_ISF',
                inputs: JSON.parse(JSON.stringify({
                    ...firstFrame.input,
                    currentTime: 1710000000000,
                    glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710000000000 },
                })),
                result: {},
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'aps.determine_basal',
                timestamp: 1710001800000,
                algorithm: 'AUTO_ISF',
                inputs: JSON.parse(JSON.stringify({
                    ...firstFrame.input,
                    currentTime: 1710001800000,
                    glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710001800000 },
                })),
                result: {},
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710003600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'missing',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'partial',
                        tempTargets: 'partial',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } },
                    glucose: { atTime: 1710003600000, glucoseStatus: { glucose: 150, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710003600000 }, history: [] },
                    insulin: { history: [], history24: [], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } },
                    meals: {},
                    tempTargets: {},
                    runningMode: {},
                },
            }),
        ].join('\n'));
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'checkpoint_reason_requires_split')).toBe(true);
        expect(report.sections.checkpointContinuity.map((warning) => warning.code)).toContain('checkpoint_reason_requires_split');
        expect(report.sections.importFidelity.map((warning) => warning.code)).not.toContain('checkpoint_reason_requires_split');
    });

    it('grades drift bands from the shared threshold contract', () => {
        const exactGrading = buildReplayValidationGrading('exact_replay_supported', {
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
            emulationStatus: 'not_run',
            emulatedDivergenceFrameCount: 0,
            warnings: [],
        });
        const driftedGrading = buildReplayValidationGrading('exact_replay_supported', {
            totalFrames: 1,
            loggedFrameCount: 1,
            originalWithinToleranceCount: 0,
            originalWithinToleranceRatio: 0,
            meanAbsBgDelta: 0,
            meanAbsEventualBgDelta: 4,
            maxAbsEventualBgDelta: 14.999,
            maxAbsCurrentBasalDelta: 0,
            maxAbsIobDelta: 0,
            maxAbsRateDelta: 0,
            maxAbsDurationDelta: 0,
            maxAbsUnitsDelta: 0,
            maxAbsVariableSensDelta: 0,
            parityStatus: 'drift_detected',
            firstOriginalDriftTime: 1710000000000,
            emulationStatus: 'not_run',
            emulatedDivergenceFrameCount: 0,
            warnings: [],
        });
        const outOfBandGrading = buildReplayValidationGrading('exact_replay_supported', {
            totalFrames: 1,
            loggedFrameCount: 1,
            originalWithinToleranceCount: 0,
            originalWithinToleranceRatio: 0,
            meanAbsBgDelta: 0,
            meanAbsEventualBgDelta: 15,
            maxAbsEventualBgDelta: 15,
            maxAbsCurrentBasalDelta: 0,
            maxAbsIobDelta: 0,
            maxAbsRateDelta: 0,
            maxAbsDurationDelta: 0,
            maxAbsUnitsDelta: 0,
            maxAbsVariableSensDelta: 0,
            parityStatus: 'drift_detected',
            firstOriginalDriftTime: 1710000000000,
            emulationStatus: 'not_run',
            emulatedDivergenceFrameCount: 0,
            warnings: [],
        });

        expect(exactGrading.overall.band).toBe('exact');
        expect(driftedGrading.parity.band).toBe('drifted');
        expect(driftedGrading.overall.band).toBe('drifted');
        expect(outOfBandGrading.parity.band).toBe('out_of_band');
        expect(outOfBandGrading.overall.band).toBe('out_of_band');
    });

    it('dedupes validation warnings for UI consumption', () => {
        const parsed = parseLog(partialApproximateLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));
        const messages = summarizeValidationWarnings(report);

        expect(new Set(messages).size).toBe(messages.length);
    });
});
