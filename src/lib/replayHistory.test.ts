import { describe, expect, it } from 'vitest';

import { buildNeutralCurrentTemp, canonicalizeSeededCurrentTemp, getReplayHistoryItemDedupeKey, mergeReplayHistorySorted, resolveCurrentTempFromHistory, resolveScheduledBasalAtTime } from './replayHistory';
import type { ReplayHistoryItem, ReplayInsulinHistoryExtendedBolusEntryV3 } from './types';

function localTimestamp(hours: number, minutes: number): number {
    return new Date(2024, 2, 9, hours, minutes, 0, 0).getTime();
}

describe('replayHistory stage 1 helpers', () => {
    it('merges and dedupes replay history deterministically', () => {
        const seedHistory: ReplayHistoryItem[] = [
            { _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T16:00:00.000Z', created_at: '2024-03-09T16:00:00.000Z' },
            { eventType: 'Temp Basal', rate: 1.1, duration: 30, timestamp: '2024-03-09T15:50:00.000Z' },
        ];
        const importedEvents: ReplayHistoryItem[] = [
            { _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T16:00:00.000Z', created_at: '2024-03-09T16:00:00.000Z' },
            { _type: 'Bolus', amount: 0.4, timestamp: '2024-03-09T16:05:00.000Z', created_at: '2024-03-09T16:05:00.000Z' },
        ];

        expect(mergeReplayHistorySorted(seedHistory, importedEvents)).toEqual([
            { _type: 'Bolus', amount: 0.4, timestamp: '2024-03-09T16:05:00.000Z', created_at: '2024-03-09T16:05:00.000Z' },
            { _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T16:00:00.000Z', created_at: '2024-03-09T16:00:00.000Z' },
            { eventType: 'Temp Basal', rate: 1.1, duration: 30, timestamp: '2024-03-09T15:50:00.000Z' },
        ]);
    });

    it('canonicalizes seeded currentTemp and flags unsafe anchors', () => {
        expect(canonicalizeSeededCurrentTemp({ temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 0 })).toEqual({
            currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 0 },
            hasSafeAnchor: false,
        });
        expect(canonicalizeSeededCurrentTemp({ temp: 'absolute', duration: 10, rate: 1.2, minutesrunning: 20 })).toEqual({
            currentTemp: { temp: 'absolute', duration: 10, rate: 1.2, minutesrunning: 20 },
            hasSafeAnchor: true,
        });
    });

    it('recomputes seeded duration-0 zero-rate currentTemp from available schedule data', () => {
        expect(canonicalizeSeededCurrentTemp(
            { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
            {
                basalprofile: [
                    { minutes: 0, rate: 0.9 },
                    { minutes: 360, rate: 1.2 },
                ],
                targetTime: localTimestamp(6, 30),
            },
        )).toEqual({
            currentTemp: { temp: 'absolute', duration: 0, rate: 1.2, minutesrunning: 0 },
            hasSafeAnchor: true,
        });
    });

    it('resolves current temp from latest temp basal history', () => {
        const history: ReplayHistoryItem[] = [
            { eventType: 'Temp Basal', rate: 1.1, duration: 30, timestamp: '2024-03-09T16:00:00.000Z' },
        ];

        expect(resolveCurrentTempFromHistory(history, { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 }, Date.parse('2024-03-09T16:10:00.000Z'))).toEqual({
            temp: 'absolute',
            duration: 20,
            rate: 1.1,
            minutesrunning: 10,
        });
    });

    it('resolves scheduled basal at the target timestamp across schedule boundaries', () => {
        const profile = {
            current_basal: 0.9,
            basalprofile: [
                { minutes: 0, rate: 0.9 },
                { minutes: 360, rate: 1.2 },
                { minutes: 480, rate: 0.7 },
            ],
        } as any;

        expect(resolveScheduledBasalAtTime(profile, localTimestamp(5, 59))).toBe(0.9);
        expect(resolveScheduledBasalAtTime(profile, localTimestamp(6, 0))).toBe(1.2);
        expect(resolveScheduledBasalAtTime(profile, localTimestamp(8, 0))).toBe(0.7);
    });

    it('builds a neutral current temp from the scheduled/profile basal instead of zero', () => {
        const profile = {
            current_basal: 0.9,
            basalprofile: [
                { minutes: 0, rate: 0.9 },
                { minutes: 360, rate: 1.2 },
            ],
        } as any;

        expect(buildNeutralCurrentTemp(profile, localTimestamp(6, 30))).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 1.2,
            minutesrunning: 0,
        });
    });

    it('falls back to the provided scheduled basal when the latest temp has expired', () => {
        const history: ReplayHistoryItem[] = [
            { eventType: 'Temp Basal', rate: 1.3, duration: 30, timestamp: '2024-03-09T06:00:00.000Z' },
        ];

        expect(resolveCurrentTempFromHistory(history, { temp: 'absolute', duration: 0, rate: 1.2, minutesrunning: 0 }, Date.parse('2024-03-09T06:45:00.000Z'))).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 1.2,
            minutesrunning: 0,
        });
    });

    it('ignores future temp basal events when resolving earlier current temp state', () => {
        const history: ReplayHistoryItem[] = [
            { eventType: 'Temp Basal', rate: 1.5, duration: 30, timestamp: '2024-03-09T06:30:00.000Z' },
            { eventType: 'Temp Basal', rate: 1.1, duration: 30, timestamp: '2024-03-09T06:00:00.000Z' },
        ];

        expect(resolveCurrentTempFromHistory(history, { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 }, Date.parse('2024-03-09T06:10:00.000Z'))).toEqual({
            temp: 'absolute',
            duration: 20,
            rate: 1.1,
            minutesrunning: 10,
        });
    });

    it('resolveCurrentTempFromHistory ignores extended bolus entries', () => {
        const history: ReplayHistoryItem[] = [
            {
                kind: 'extended_bolus',
                timestamp: '2024-03-09T06:05:00.000Z',
                amount: 2.0,
                duration: 60,
            } satisfies ReplayInsulinHistoryExtendedBolusEntryV3,
            { eventType: 'Temp Basal', rate: 1.1, duration: 30, timestamp: '2024-03-09T06:00:00.000Z' },
        ];

        expect(resolveCurrentTempFromHistory(history, { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 }, Date.parse('2024-03-09T06:10:00.000Z'))).toEqual({
            temp: 'absolute',
            duration: 20,
            rate: 1.1,
            minutesrunning: 10,
        });
    });

    it('getReplayHistoryItemDedupeKey returns a stable key for extended bolus', () => {
        const extBolus: ReplayHistoryItem = {
            kind: 'extended_bolus',
            timestamp: '2024-03-09T06:00:00.000Z',
            amount: 2.0,
            duration: 60,
        } satisfies ReplayInsulinHistoryExtendedBolusEntryV3;

        const key = getReplayHistoryItemDedupeKey(extBolus);
        expect(key).toBe('extended_bolus|2024-03-09T06:00:00.000Z|2|60');

        // Same values = same key (deduplication works)
        const duplicate: ReplayHistoryItem = {
            kind: 'extended_bolus',
            timestamp: '2024-03-09T06:00:00.000Z',
            amount: 2.0,
            duration: 60,
        } satisfies ReplayInsulinHistoryExtendedBolusEntryV3;
        expect(getReplayHistoryItemDedupeKey(duplicate)).toBe(key);
    });
});
