import { describe, expect, it } from 'vitest';

import { canonicalizeSeededCurrentTemp, mergeReplayHistorySorted, resolveCurrentTempFromHistory } from './replayHistory';
import type { ReplayHistoryItem } from './types';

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
});
