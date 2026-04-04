import { describe, expect, it } from 'vitest';

import { generate } from './iob/index.js';

/**
 * These legacy tests exercise a JS-only AAPS port. We keep the typings local and
 * intentionally minimal so strict `checkJs` can validate the regression suite
 * without forcing a broader rewrite of the historical fixtures.
 *
 * @typedef {{ iob: number; activity: number; lastBolusTime?: number; lastTemp?: unknown }} IobSeriesPoint
 * @typedef {{ _type: 'Bolus'; amount: number; started_at: Date | string; timestamp: string }} BolusHistoryEntry
 * @typedef {{ _type: 'TempBasal'; rate: number; duration: number; started_at: Date | string; timestamp: string }} TempBasalHistoryEntry
 * @typedef {BolusHistoryEntry | TempBasalHistoryEntry} HistoryEntry
 */

/**
 * Verifies the common shape these legacy IOB scenarios depend on.
 * Keeping this centralized makes the assertions runner-agnostic and avoids
 * repeating the same brittle property checks in every test.
 *
 * @param {IobSeriesPoint[]} result
 */
function expectIobSeries(result) {
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
    expect(result[0]).toHaveProperty('iob');
    expect(result[0]).toHaveProperty('activity');
    expect(result[0]).toHaveProperty('lastBolusTime');
    expect(result[0]).toHaveProperty('lastTemp');
}

/**
 * These fixtures are plain data, so JSON cloning is sufficient and keeps the
 * tests easy to read while preserving the historical object shape.
 *
 * @template T
 * @param {T} value
 * @returns {T}
 */
function cloneJson(value) {
    return JSON.parse(JSON.stringify(value));
}

describe('IOB Calculation Tests', () => {
    it('should calculate IOB correctly with dummy data', () => {
        const inputs = {
            clock: new Date('2023-04-15T12:00:00Z').toISOString(),
            profile: {
                dia: 5,
                peak: 75,
                useCustomPeakTime: false,
                insulinPeakTime: 75,
                curve: 'ultra-rapid',
                basalprofile: [
                    {
                        minutes: 0,
                        rate: 1.0,
                    },
                ],
            },
        };

        const treatments = [
            {
                _type: 'Bolus',
                insulin: 3,
                date: new Date('2023-04-15T11:30:00Z'),
                created_at: new Date('2023-04-15T11:30:00Z'),
            },
            {
                _type: 'TempBasal',
                temp: 'absolute',
                rate: 2,
                duration: 3,
                timestamp: new Date('2023-04-15T11:45:00Z'),
                started_at: new Date('2023-04-15T11:45:00Z'),
                date: new Date('2023-04-15T11:45:00Z').getTime(),
            },
        ];

        const result = generate(inputs, false, treatments);

        expectIobSeries(result);
    });

    it('should calculate IOB correctly with history data', () => {
        const inputs = {
            clock: new Date('2023-04-15T12:00:00Z').toISOString(),
            profile: {
                dia: 5,
                peak: 75,
                useCustomPeakTime: false,
                insulinPeakTime: 75,
                curve: 'rapid-acting',
                basalprofile: [
                    {
                        minutes: 0,
                        rate: 1.0,
                    },
                ],
            },
            history: [
                {
                    _type: 'Bolus',
                    amount: 3,
                    started_at: new Date('2023-04-15T11:45:00Z'),
                    timestamp: new Date('2023-04-15T11:30:00Z').toISOString(),
                },
                {
                    _type: 'TempBasal',
                    rate: 0.8,
                    duration: 120,
                    started_at: new Date('2023-04-15T11:45:00Z'),
                    timestamp: new Date('2023-04-15T11:45:00Z').toISOString(),
                },
                {
                    _type: 'TempBasal',
                    rate: 1.2,
                    duration: 60,
                    started_at: new Date('2023-04-15T13:45:00Z'),
                    timestamp: new Date('2023-04-15T13:45:00Z').toISOString(),
                },
            ],
        };

        const result = generate(inputs, false, null);

        expectIobSeries(result);
        expect(result[0].lastBolusTime).toBe(new Date('2023-04-15T11:30:00Z').getTime());
    });

    it('should caluclate the IOB difference correctly', () => {
        const inputs = {
            clock: new Date('2023-04-15T12:00:00Z').toISOString(),
            profile: {
                dia: 5,
                peak: 75,
                useCustomPeakTime: false,
                insulinPeakTime: 75,
                curve: 'rapid-acting',
                basalprofile: [
                    {
                        minutes: 0,
                        rate: 1.0,
                    },
                ],
            },
            history: /** @type {HistoryEntry[]} */ ([
                {
                    _type: 'Bolus',
                    amount: 3,
                    started_at: new Date('2023-04-15T11:45:00Z'),
                    timestamp: new Date('2023-04-15T11:30:00Z').toISOString(),
                },
                {
                    _type: 'TempBasal',
                    rate: 0.8,
                    duration: 120,
                    started_at: new Date('2023-04-15T11:45:00Z'),
                    timestamp: new Date('2023-04-15T11:45:00Z').toISOString(),
                },
                {
                    _type: 'TempBasal',
                    rate: 1.2,
                    duration: 60,
                    started_at: new Date('2023-04-15T11:50:00Z'),
                    timestamp: new Date('2023-04-15T11:50:00Z').toISOString(),
                },
            ]),
        };

        const result = generate(inputs, false, null);
        const originalHistory = /** @type {HistoryEntry[]} */ (cloneJson(inputs.history));
        /** @type {BolusHistoryEntry} */ (originalHistory[0]).amount = 2;
        /** @type {TempBasalHistoryEntry} */ (originalHistory[1]).rate = 0.7;
        /** @type {TempBasalHistoryEntry} */ (originalHistory[2]).rate = 1;

        const originalInputs = cloneJson(inputs);
        originalInputs.history = originalHistory;
        const originalResult = generate(originalInputs, false, null);

        expect(result[1].iob).toBeGreaterThan(originalResult[1].iob);

        const differenceHistory = originalHistory.map((item, index) => {
            const matchingInput = inputs.history[index];
            if (!matchingInput) {
                throw new Error(`Missing history input at index ${index}`);
            }

            if (item._type === 'Bolus' && matchingInput._type === 'Bolus') {
                return {
                    ...item,
                    amount: item.amount - matchingInput.amount,
                };
            }

            if (item._type === 'TempBasal' && matchingInput._type === 'TempBasal') {
                return {
                    ...item,
                    rate: item.rate - matchingInput.rate,
                };
            }

            throw new Error(`History item type changed at index ${index}`);
        });

        const differenceInputs = cloneJson(inputs);
        differenceInputs.history = differenceHistory;
        const differenceResult = generate(differenceInputs, false, null);

        // This guards the historical invariant the test is really about: replaying the
        // delta history should match subtracting the two independently generated curves.
        expect(-differenceResult[3].iob).toBeCloseTo(result[3].iob - originalResult[3].iob, 4);
        expect(-differenceResult[8].iob).toBeCloseTo(result[8].iob - originalResult[8].iob, 4);
    });

    it('should calculate IOB with a single bolus', () => {
        const history = [
            {
                _type: 'Bolus',
                amount: 0.5,
                started_at: new Date('2024-10-11T10:45:49.774Z'),
                date: new Date('2024-10-11T10:45:49.774Z'),
                timestamp: new Date('2024-10-11T10:45:49.774Z'),
                created_at: new Date('2024-10-11T10:45:49.774Z'),
            },
            {
                _type: 'Bolus',
                amount: 0.05,
                started_at: new Date('2024-10-11T10:42:49.774Z'),
                date: new Date('2024-10-11T10:42:49.774Z'),
                created_at: new Date('2024-10-11T10:42:49.774Z'),
                timestamp: new Date('2024-10-11T10:42:49.774Z'),
            },
        ];

        const inputs = {
            clock: '2024-10-11T10:50:52.137Z',
            profile: {
                dia: 9,
                peak: 55,
                useCustomPeakTime: false,
                insulinPeakTime: 55,
                curve: 'ultra-rapid',
                basalprofile: [
                    {
                        minutes: 0,
                        rate: 1.2,
                    },
                ],
            },
            history,
        };

        const result = generate(inputs, false, null);

        expectIobSeries(result);
        expect(result[0].iob).toBeGreaterThan(0.07);
    });

    it('should calculate IOB differently with different insulin curve', () => {
        const inputs = {
            clock: new Date('2023-04-15T12:00:00Z').toISOString(),
            profile: {
                dia: 5,
                peak: 75,
                useCustomPeakTime: false,
                insulinPeakTime: 75,
                curve: 'rapid-acting',
                basalprofile: [
                    {
                        minutes: 0,
                        rate: 1.0,
                    },
                ],
            },
            history: [
                {
                    _type: 'Bolus',
                    amount: 3,
                    started_at: new Date('2023-04-15T11:45:00Z'),
                    timestamp: new Date('2023-04-15T11:30:00Z').toISOString(),
                },
                {
                    _type: 'TempBasal',
                    rate: 0.8,
                    duration: 120,
                    started_at: new Date('2023-04-15T11:45:00Z'),
                    timestamp: new Date('2023-04-15T11:45:00Z').toISOString(),
                },
                {
                    _type: 'TempBasal',
                    rate: 1.2,
                    duration: 60,
                    started_at: new Date('2023-04-15T11:50:00Z'),
                    timestamp: new Date('2023-04-15T11:50:00Z').toISOString(),
                },
            ],
        };

        const result = generate(inputs, false, null);
        const newInputs = cloneJson(inputs);
        newInputs.profile = {
            ...inputs.profile,
            curve: 'ultra-rapid',
            dia: 9,
            peak: 55,
            useCustomPeakTime: false,
            insulinPeakTime: 55,
        };

        const newResult = generate(newInputs, false, null);

        expect(result[10].iob).toBeGreaterThan(newResult[10].iob);
    });
});
