import { describe, expect, it } from 'vitest';

import { deriveAcceleration, deriveDelta, deriveGlucoseStatusFromSamples } from './glucoseStatus';

describe('glucoseStatus', () => {
    it('derives deltas and acceleration from replayed samples', () => {
        const samples = [
            { time: Date.parse('2024-03-09T00:00:00Z'), bg: 140 },
            { time: Date.parse('2024-03-09T00:05:00Z'), bg: 145 },
            { time: Date.parse('2024-03-09T00:10:00Z'), bg: 153 },
        ];

        expect(deriveDelta(samples)).toBe(8);
        expect(deriveAcceleration(samples)).toBe(3);
    });

    it('handles irregular spacing in normalized five-minute units', () => {
        const derivation = deriveGlucoseStatusFromSamples(
            { noise: 0, useFSL1minuteRaw: false },
            [
                { time: Date.parse('2024-03-09T00:00:00Z'), bg: 100 },
                { time: Date.parse('2024-03-09T00:07:30Z'), bg: 109 },
                { time: Date.parse('2024-03-09T00:12:30Z'), bg: 114 },
            ],
            { targetBg: 100, time: Date.parse('2024-03-09T00:12:30Z') },
        );

        expect(derivation.glucoseStatus.date).toBe(Date.parse('2024-03-09T00:12:30Z'));
        expect(derivation.glucoseStatus.delta).toBe(5);
        expect(derivation.glucoseStatus.short_avgdelta).toBeCloseTo(5.5, 5);
        expect(derivation.glucoseStatus.long_avgdelta).toBeCloseTo(5.5, 5);
    });

    it('marks warm-up and conservative approximations', () => {
        const derivation = deriveGlucoseStatusFromSamples(
            { noise: 1, useFSL1minuteRaw: true },
            [{ time: Date.parse('2024-03-09T00:00:00Z'), bg: 123 }],
            { targetBg: 100, time: Date.parse('2024-03-09T00:00:00Z') },
        );

        expect(derivation.glucoseStatus.glucose).toBe(123);
        expect(derivation.glucoseStatus.date).toBe(Date.parse('2024-03-09T00:00:00Z'));
        expect(derivation.reasons).toEqual([
            'delta approximated: 1 glucose sample available, 2 required',
            'short_avgdelta approximated: 1 glucose sample available, 2 required',
            'long_avgdelta approximated: 1 glucose sample available, 2 required',
            'bg_acceleration approximated: 1 glucose sample available, 3 required',
        ]);
    });

    it('marks partially filled replay windows as approximate', () => {
        const derivation = deriveGlucoseStatusFromSamples(
            { noise: 0, useFSL1minuteRaw: false },
            [
                { time: Date.parse('2024-03-09T00:00:00Z'), bg: 100 },
                { time: Date.parse('2024-03-09T00:05:00Z'), bg: 105 },
            ],
            { targetBg: 100, time: Date.parse('2024-03-09T00:05:00Z') },
        );

        expect(derivation.glucoseStatus.delta).toBe(5);
        expect(derivation.glucoseStatus.short_avgdelta).toBe(5);
        expect(derivation.glucoseStatus.long_avgdelta).toBe(5);
        expect(derivation.glucoseStatus.bg_acceleration).toBe(0);
        expect(derivation.reasons).toEqual([
            'short_avgdelta approximated: 5m glucose history available, 15m window incomplete',
            'long_avgdelta approximated: 5m glucose history available, 45m window incomplete',
            'bg_acceleration approximated: 2 glucose samples available, 3 required',
        ]);
    });
});
