import { describe, expect, it } from 'vitest';

import determineOnlyLog from './fixtures/analysis-log.schema-v3.determine-only.jsonl?raw';
import { generate } from './aaps/iob';
import { applyIobDelta, buildIobDelta, calculateBgi, mirrorIobToZeroTemp } from './iobOverride';
import { buildReplayHistory, resolveBasalProfile } from './replayHistory';
import { parseLog } from './readaapslog';
import type { IobData } from './types';

function buildBolusOnlyIob(stepTime: number, currentBasal: number, insulinAmount: number): IobData {
    return mirrorIobToZeroTemp(
        generate(
            {
                clock: new Date(stepTime).toISOString(),
                profile: {
                    dia: 9,
                    peak: 55,
                    insulinModel: 'ultra-rapid',
                    useCustomPeakTime: false,
                    insulinPeakTime: 55,
                    curve: 'ultra-rapid',
                    basalprofile: [{ minutes: 0, rate: currentBasal }],
                },
            },
            false,
            [
                {
                    date: new Date(stepTime),
                    started_at: new Date(stepTime),
                    insulin: insulinAmount,
                },
            ]
        )
    );
}

describe('iobOverride', () => {
    it('builds deltas with the canonical iobWithZeroTemp shape', () => {
        const baseline: IobData = [
            {
                iob: 0.6,
                basaliob: 0.2,
                bolussnooze: 0.1,
                activity: 0.01,
                lastBolusTime: 1000,
                time: 2000,
                iobWithZeroTemp: {
                    iob: 0.55,
                    basaliob: 0.18,
                    bolussnooze: 0.1,
                    activity: 0.009,
                    lastBolusTime: 1000,
                    time: 2000,
                },
            },
        ];
        const current: IobData = [
            {
                iob: 0.9,
                basaliob: 0.32,
                bolussnooze: 0.1,
                activity: 0.015,
                lastBolusTime: 1000,
                time: 2000,
                iobWithZeroTemp: {
                    iob: 0.82,
                    basaliob: 0.28,
                    bolussnooze: 0.1,
                    activity: 0.014,
                    lastBolusTime: 1000,
                    time: 2000,
                },
            },
        ];

        const delta = buildIobDelta(current, baseline);

        expect(delta[0].iob).toBeCloseTo(0.3);
        expect(delta[0].activity).toBeCloseTo(0.005);
        expect(delta[0].iobWithZeroTemp?.iob).toBeCloseTo(0.27);
        expect(delta[0].iobWithZeroTemp?.activity).toBeCloseTo(0.005);
    });

    it('merges the delta back into iobData without losing zero-temp values', () => {
        const parsed = parseLog(determineOnlyLog);
        const [step] = parsed.steps;

        const current = buildBolusOnlyIob(step.iobData[0].time, step.profile.current_basal, 1);
        const baseline = buildBolusOnlyIob(step.iobData[0].time, step.profile.current_basal, 0);
        const delta = buildIobDelta(current, baseline);
        const merged = applyIobDelta(step.iobData, delta);

        // The merge invariant is additive, not "strictly larger". When the baseline iob is
        // neutral the merged value can land exactly on the projected delta boundary.
        expect(merged[0].iob).toBeCloseTo(step.iobData[0].iob + delta[0].iob, 6);
        expect(merged[0].activity).toBeCloseTo(step.iobData[0].activity + delta[0].activity);
        expect(merged[0].iobWithZeroTemp?.iob).toBeTypeOf('number');
        expect(merged[0].iobWithZeroTemp?.activity).toBeTypeOf('number');
        expect(merged.every((item) => Number.isFinite(item.iobWithZeroTemp?.iob))).toBe(true);
        expect(merged.every((item) => Number.isFinite(item.iobWithZeroTemp?.activity))).toBe(true);
        expect(merged[0].iobWithZeroTemp?.iob).toBeCloseTo(
            (step.iobData[0].iobWithZeroTemp?.iob ?? 0) + (delta[0].iobWithZeroTemp?.iob ?? 0),
            6,
        );
        expect(merged[0].iobWithZeroTemp?.activity).toBeCloseTo(
            (step.iobData[0].iobWithZeroTemp?.activity ?? 0) + (delta[0].iobWithZeroTemp?.activity ?? 0)
        );
    });

    it('moves projected activity in the same direction as projected IOB for added treatments', () => {
        const stepTime = Date.parse('2024-03-09T00:00:00Z');
        const baseline = buildBolusOnlyIob(stepTime, 1.2, 0);
        const current = buildBolusOnlyIob(stepTime, 1.2, 1);

        const hasHigherProjectedIobAndActivity = current.some(
            (item, index) => item.iob > baseline[index].iob && item.activity > baseline[index].activity
        );
        const hasHigherProjectedZeroTempIobAndActivity = current.some(
            (item, index) =>
                (item.iobWithZeroTemp?.iob ?? 0) > (baseline[index].iobWithZeroTemp?.iob ?? 0)
                && (item.iobWithZeroTemp?.activity ?? 0) > (baseline[index].iobWithZeroTemp?.activity ?? 0)
        );

        expect(hasHigherProjectedIobAndActivity).toBe(true);
        expect(hasHigherProjectedZeroTempIobAndActivity).toBe(true);
    });

    it('mirrors bolus-only recalculations into the zero-temp branch', () => {
        const mirrored = mirrorIobToZeroTemp([
            {
                iob: 0.4,
                basaliob: 0.12,
                bolussnooze: 0.04,
                activity: 0.008,
                lastBolusTime: 1000,
                time: 2000,
            },
        ]);

        expect(mirrored[0].iobWithZeroTemp?.iob).toBeCloseTo(0.4);
        expect(mirrored[0].iobWithZeroTemp?.basaliob).toBeCloseTo(0.12);
        expect(mirrored[0].iobWithZeroTemp?.activity).toBeCloseTo(0.008);
    });

    it('calculates BGI with the determine-basal sign convention', () => {
        expect(calculateBgi(0.01, 45)).toBeCloseTo(-2.25);
    });

    it('builds replay history for both boluses and temp basals', () => {
        const replayHistory = buildReplayHistory(
            {
                temp: 'absolute',
                bg: 120,
                tick: '+2',
                eventualBG: 110,
                targetBG: 100,
                insulinReq: 0,
                deliverAt: new Date('2024-03-09T06:00:00Z'),
                sensitivityRatio: 1,
                variable_sens: 45,
                predBGs: { IOB: [], ZT: [], UAM: [] },
                COB: 0,
                IOB: 0,
                reason: '',
                autoISF_msg: '',
                units: 0.3,
                rate: 1.2,
                duration: 30,
            },
            new Date('2024-03-09T06:00:00Z')
        );

        expect(replayHistory).toEqual([
            {
                _type: 'Bolus',
                amount: 0.3,
                timestamp: '2024-03-09T06:00:00.000Z',
                created_at: '2024-03-09T06:00:00.000Z',
            },
            {
                eventType: 'Temp Basal',
                rate: 1.2,
                duration: 30,
                timestamp: '2024-03-09T06:00:00.000Z',
            },
        ]);
    });

    it('uses the basal schedule when replaying temp basal history', () => {
        const currentTime = new Date('2024-03-09T06:15:00Z');
        const replayHistory = buildReplayHistory(
            {
                temp: 'absolute',
                bg: 120,
                tick: '+2',
                eventualBG: 110,
                targetBG: 100,
                insulinReq: 0,
                deliverAt: currentTime,
                sensitivityRatio: 1,
                variable_sens: 45,
                predBGs: { IOB: [], ZT: [], UAM: [] },
                COB: 0,
                IOB: 0,
                reason: '',
                autoISF_msg: '',
                rate: 1.2,
                duration: 30,
            },
            currentTime
        );
        const replayProfile = {
            dia: 9,
            peak: 55,
            insulinModel: 'ultra-rapid',
            useCustomPeakTime: false,
            insulinPeakTime: 55,
            curve: 'ultra-rapid',
            current_basal: 0.8,
            min_bg: 90,
            max_bg: 110,
            half_basal_exercise_target: 160,
            exercise_mode: false,
            temptargetSet: false,
            basalprofile: resolveBasalProfile({
                current_basal: 0.8,
                basalprofile: [
                    { minutes: 0, rate: 0.8 },
                    { minutes: 360, rate: 1.2 },
                ],
            } as any),
        };

        const replayedIob = generate(
            {
                clock: currentTime.toISOString(),
                history: replayHistory,
                history24: [],
                autosens: { ratio: 1 },
                profile: replayProfile,
            },
            false,
            null
        );

        expect(replayedIob[0].basaliob).toBeCloseTo(0, 4);
        expect(replayedIob[0].iobWithZeroTemp?.basaliob).toBeCloseTo(0, 4);
    });
});
