import { describe, expect, it } from 'vitest';

import { buildReplayHistory } from './replayHistory';
import type { CurrentTemp, DetermineBasalResult } from './types';

function buildResult(overrides: Partial<DetermineBasalResult> = {}): DetermineBasalResult {
    return {
        temp: 'absolute',
        tick: '',
        deliverAt: new Date('2024-03-09T00:00:00.000Z'),
        reason: '',
        autoISF_msg: '',
        ...overrides,
    };
}

function buildCurrentTemp(overrides: Partial<CurrentTemp> = {}): CurrentTemp {
    return {
        temp: 'absolute',
        duration: 0,
        rate: 0,
        minutesrunning: 0,
        ...overrides,
    };
}

describe('replayHistory', () => {
    it('does not emit a duplicate temp basal when the same rate already runs long enough', () => {
        const history = buildReplayHistory(
            buildResult({ rate: 0, duration: 60 }),
            new Date('2024-03-09T00:00:00.000Z'),
            buildCurrentTemp({ rate: 0, duration: 90, minutesrunning: 30 }),
        );

        expect(history).toEqual([]);
    });

    it('still emits a bolus when the temp recommendation is a no-op', () => {
        const history = buildReplayHistory(
            buildResult({ rate: 0, duration: 30, units: 0.95 }),
            new Date('2024-03-09T00:00:00.000Z'),
            buildCurrentTemp({ rate: 0, duration: 85, minutesrunning: 35 }),
        );

        expect(history).toEqual([
            {
                _type: 'Bolus',
                amount: 0.95,
                timestamp: '2024-03-09T00:00:00.000Z',
                created_at: '2024-03-09T00:00:00.000Z',
            },
        ]);
    });

    it('emits a temp basal when the requested rate changes', () => {
        const history = buildReplayHistory(
            buildResult({ rate: 1.1, duration: 30 }),
            new Date('2024-03-09T00:00:00.000Z'),
            buildCurrentTemp({ rate: 0, duration: 85, minutesrunning: 35 }),
        );

        expect(history).toEqual([
            {
                eventType: 'Temp Basal',
                rate: 1.1,
                duration: 30,
                timestamp: '2024-03-09T00:00:00.000Z',
            },
        ]);
    });
});
