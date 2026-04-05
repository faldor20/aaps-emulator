import { describe, expect, it } from 'vitest';

import { calculateCanonicalReplayIob } from './calcEngine';
import type { AutoSensData, ReplayHistoryItem, ReplayInsulinHistoryExtendedBolusEntryV3 } from '../types';

const now = new Date('2024-03-09T06:15:00Z');

const baseProfile = {
    dia: 9,
    peak: 55,
    insulinPeakTime: 55,
    useCustomPeakTime: false,
    curve: 'ultra-rapid',
    basalprofile: [
        { minutes: 0, rate: 0.8 },
        { minutes: 360, rate: 1.2 },
    ],
    min_bg: 90,
    max_bg: 110,
    target_bg: 100,
    out_units: 'mg/dL',
    autosens_max: 1.2,
    exercise_mode: false,
    half_basal_exercise_target: 160,
    temptargetSet: false,
    high_temptarget_raises_sensitivity: false,
    low_temptarget_lowers_sensitivity: false,
};

const replayHistory: ReplayHistoryItem[] = [
    {
        eventType: 'Temp Basal',
        rate: 0,
        duration: 30,
        timestamp: '2024-03-09T06:00:00.000Z',
    },
];

const autosens: AutoSensData = { ratio: 1.1 };

describe('kmp replay iob', () => {
    it('keeps iobWithZeroTemp on replay output without TS synthesis', () => {
        const replayedIob = calculateCanonicalReplayIob(
            now,
            baseProfile,
            replayHistory,
            { ratio: 1 },
            false
        );

        expect(replayedIob[0].iobWithZeroTemp).toBeDefined();
        expect(replayedIob[0].iobWithZeroTemp?.time).toBe(replayedIob[0].time);
        expect(replayedIob[0].iobWithZeroTemp?.iobWithZeroTemp).toBeUndefined();
    });

    it('replay zero-temp branch differs from primary path when temp basal exists', () => {
        const replayedIob = calculateCanonicalReplayIob(
            now,
            baseProfile,
            replayHistory,
            { ratio: 1 },
            false
        );

        expect(replayedIob.some((entry, index) => (entry.iobWithZeroTemp?.basaliob ?? entry.basaliob) !== entry.basaliob && index > 0)).toBe(true);
    });

    it('applies temp-target sensitivity semantics for replay iob', () => {
        const highTempTarget = calculateCanonicalReplayIob(
            now,
            {
                ...baseProfile,
                min_bg: 110,
                max_bg: 130,
                target_bg: 120,
                temptargetSet: true,
                high_temptarget_raises_sensitivity: true,
            },
            replayHistory,
            autosens,
            false
        );

        const autosensOnly = calculateCanonicalReplayIob(
            now,
            {
                ...baseProfile,
                min_bg: 110,
                max_bg: 130,
                target_bg: 120,
                temptargetSet: true,
            },
            replayHistory,
            autosens,
            false
        );

        expect(highTempTarget[0].basaliob).toBeGreaterThan(autosensOnly[0].basaliob);
        expect(highTempTarget[0].iobWithZeroTemp?.basaliob).toBeGreaterThan(autosensOnly[0].iobWithZeroTemp?.basaliob ?? 0);
    });

    it('normalizes half_basal_exercise_target zero to AndroidAPS fallback on replay path', () => {
        const zeroFallback = calculateCanonicalReplayIob(
            now,
            {
                ...baseProfile,
                min_bg: 110,
                max_bg: 130,
                target_bg: 120,
                temptargetSet: true,
                exercise_mode: true,
                half_basal_exercise_target: 0,
            },
            replayHistory,
            autosens,
            false
        );

        const explicitFallback = calculateCanonicalReplayIob(
            now,
            {
                ...baseProfile,
                min_bg: 110,
                max_bg: 130,
                target_bg: 120,
                temptargetSet: true,
                exercise_mode: true,
                half_basal_exercise_target: 160,
            },
            replayHistory,
            autosens,
            false
        );

        expect(zeroFallback[0].basaliob).toBeCloseTo(explicitFallback[0].basaliob);
        expect(zeroFallback[0].iobWithZeroTemp?.basaliob).toBeCloseTo(explicitFallback[0].iobWithZeroTemp?.basaliob ?? 0);
    });

    it('extended bolus history item contributes IOB to canonical replay', () => {
        const extendedBolusHistory: ReplayHistoryItem[] = [
            {
                kind: 'extended_bolus',
                timestamp: '2024-03-09T05:15:00.000Z',
                amount: 2.0,
                duration: 60,
            } satisfies ReplayInsulinHistoryExtendedBolusEntryV3,
        ];

        const withExtendedBolus = calculateCanonicalReplayIob(now, baseProfile, extendedBolusHistory, { ratio: 1 }, false);
        const withoutHistory = calculateCanonicalReplayIob(now, baseProfile, [], { ratio: 1 }, false);

        // An extended bolus delivered 1h ago with 2U should contribute non-trivial IOB
        expect(withExtendedBolus[0].iob).toBeGreaterThan(withoutHistory[0].iob);
    });

    it('extended bolus emulating temp basal sets pumpFakingTempsByExtendedBoluses on the kotlin engine', () => {
        const emulatingHistory: ReplayHistoryItem[] = [
            {
                kind: 'extended_bolus',
                timestamp: '2024-03-09T05:45:00.000Z',
                amount: 1.0,
                duration: 30,
                isEmulatingTempBasal: true,
            } satisfies ReplayInsulinHistoryExtendedBolusEntryV3,
        ];
        const nonEmulatingHistory: ReplayHistoryItem[] = [
            {
                kind: 'extended_bolus',
                timestamp: '2024-03-09T05:45:00.000Z',
                amount: 1.0,
                duration: 30,
                isEmulatingTempBasal: false,
            } satisfies ReplayInsulinHistoryExtendedBolusEntryV3,
        ];

        const emulating = calculateCanonicalReplayIob(now, baseProfile, emulatingHistory, { ratio: 1 }, false);
        const nonEmulating = calculateCanonicalReplayIob(now, baseProfile, nonEmulatingHistory, { ratio: 1 }, false);

        // When isEmulatingTempBasal=true, the engine uses temp-basal-like IOB calculation
        // which distributes the dose across the duration, leading to different basaliob
        expect(emulating[0].basaliob).not.toBeCloseTo(nonEmulating[0].basaliob, 3);
    });

    it('applies low temp target lowering sensitivity semantics for replay iob', () => {
        const lowTempTarget = calculateCanonicalReplayIob(
            now,
            {
                ...baseProfile,
                min_bg: 70,
                max_bg: 90,
                target_bg: 80,
                temptargetSet: true,
                low_temptarget_lowers_sensitivity: true,
            },
            replayHistory,
            { ratio: 0.8 },
            false
        );

        const autosensOnly = calculateCanonicalReplayIob(
            now,
            {
                ...baseProfile,
                min_bg: 70,
                max_bg: 90,
                target_bg: 80,
                temptargetSet: true,
            },
            replayHistory,
            { ratio: 0.8 },
            false
        );

        expect(lowTempTarget[0].basaliob).toBeLessThan(autosensOnly[0].basaliob);
        expect(lowTempTarget[0].iobWithZeroTemp?.basaliob).toBeLessThan(autosensOnly[0].iobWithZeroTemp?.basaliob ?? 0);
    });
});
