import { describe, expect, it } from 'vitest';

import { advanceBgReplay, applyBgReplayToGlucoseStatus, branchGlucoseReplayMode, integrateBgReplay, projectBgReplay, seedBranchGlucoseState, seedBranchGlucoseStateFromSeed } from './glucoseReplay';

function baseGlucoseStatus(time: number, glucose = 150) {
    return {
        glucose,
        noise: 0,
        delta: 0,
        short_avgdelta: 0,
        long_avgdelta: 0,
        date: time,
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
    };
}

describe('glucoseReplay', () => {
    it('keeps zero activity delta at zero BG drift', () => {
        const state = integrateBgReplay([
            {
                time: Date.parse('2024-03-09T00:00:00Z'),
                originalBg: 150,
                originalActivity: 0.01,
                emulatedActivity: 0.01,
                originalSensitivity: 45,
                emulatedSensitivity: 45,
            },
            {
                time: Date.parse('2024-03-09T00:05:00Z'),
                originalBg: 151,
                originalActivity: 0.01,
                emulatedActivity: 0.01,
                originalSensitivity: 45,
                emulatedSensitivity: 45,
            },
        ]);

        expect(state.latest?.bgOffset).toBe(0);
        expect(state.latest?.emulatedBg).toBe(151);
    });

    it('accumulates divergence incrementally with persistent activity delta', () => {
        let state = seedBranchGlucoseState(baseGlucoseStatus(Date.parse('2024-03-09T00:00:00Z')), branchGlucoseReplayMode);

        state = projectBgReplay(state, {
            time: Date.parse('2024-03-09T00:05:00Z'),
            originalBg: 152,
        });
        state = advanceBgReplay(state, {
            time: Date.parse('2024-03-09T00:05:00Z'),
            originalBg: 152,
            originalActivity: 0.01,
            emulatedActivity: 0.015,
            originalSensitivity: 45,
            emulatedSensitivity: 45,
        });
        const firstOffset = state.latest?.bgOffset ?? 0;

        state = projectBgReplay(state, {
            time: Date.parse('2024-03-09T00:10:00Z'),
            originalBg: 154,
        });
        state = advanceBgReplay(state, {
            time: Date.parse('2024-03-09T00:10:00Z'),
            originalBg: 154,
            originalActivity: 0.01,
            emulatedActivity: 0.015,
            originalSensitivity: 45,
            emulatedSensitivity: 45,
        });

        expect(firstOffset).toBe(0);
        expect((state.latest?.bgOffset ?? 0)).toBeLessThan(firstOffset);
    });

    it('applies derived glucose status from replay state', () => {
        const state = seedBranchGlucoseState(baseGlucoseStatus(Date.parse('2024-03-09T00:00:00Z'), 147));
        const replayed = {
            ...state,
            lastDerivation: {
                glucoseStatus: {
                    ...baseGlucoseStatus(Date.parse('2024-03-09T00:05:00Z'), 145),
                    delta: -2,
                    short_avgdelta: -2,
                    long_avgdelta: -2,
                    bg_acceleration: -1,
                },
                reasons: ['warm-up underfilled'],
            },
        };

        const updated = applyBgReplayToGlucoseStatus(baseGlucoseStatus(Date.parse('2024-03-09T00:05:00Z'), 150), replayed, 100);

        expect(updated.glucose).toBe(145);
        expect(updated.delta).toBe(-2);
        expect(updated.short_avgdelta).toBe(-2);
        expect(updated.long_avgdelta).toBe(-2);
        expect(updated.bg_acceleration).toBe(-1);
    });

    it('bootstraps replay from the imported seed glucose window', () => {
        const state = seedBranchGlucoseStateFromSeed({
            atTime: Date.parse('2024-03-09T00:15:00Z'),
            glucoseStatus: {
                ...baseGlucoseStatus(Date.parse('2024-03-09T00:15:00Z'), 135),
                delta: 5,
            },
            history: [
                { time: Date.parse('2024-03-09T00:05:00Z'), glucose: 120 },
                { time: Date.parse('2024-03-09T00:10:00Z'), glucose: 130 },
                { time: Date.parse('2024-03-09T00:15:00Z'), glucose: 135 },
            ],
        });

        expect(state.seeded).toBe(true);
        expect(state.samples).toEqual([
            { time: Date.parse('2024-03-09T00:05:00Z'), bg: 120 },
            { time: Date.parse('2024-03-09T00:10:00Z'), bg: 130 },
            { time: Date.parse('2024-03-09T00:15:00Z'), bg: 135 },
        ]);
        expect(state.latest).toMatchObject({
            time: Date.parse('2024-03-09T00:15:00Z'),
            originalBg: 135,
            emulatedBg: 135,
            bgOffset: 0,
        });
        expect(state.lastSyncedSharedGlucoseTime).toBe(Date.parse('2024-03-09T00:15:00Z'));
    });
});
