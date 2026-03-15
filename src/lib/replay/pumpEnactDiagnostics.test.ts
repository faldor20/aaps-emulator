import { describe, expect, it } from 'vitest';
import { buildPumpEnactDiagnostics } from './pumpEnactDiagnostics';
import type {
    ReplayCanonicalPumpEnactEvent,
    ReplayCanonicalLoopEvent,
    ReplayDiagnostic,
    ReplayFrame,
    ReplayEventProvenance,
} from '../types';

function makePumpEnactEvent(
    overrides: Partial<ReplayCanonicalPumpEnactEvent> = {},
): ReplayCanonicalPumpEnactEvent {
    const timestamp = overrides.timestamp ?? 1710000600000;
    const provenance: ReplayEventProvenance = {
        source: 'pump.enact',
        rawEvent: '{}',
        schemaVersion: 3,
        line: 1,
        ingestOrder: 1,
        sourceName: 'test',
        sourceOrder: 1,
        recordTimestamp: timestamp,
    };

    return {
        family: 'pump_enact',
        kind: 'pump_enact',
        action: 'result',
        commandType: 'tempBasal',
        status: 'success',
        timestamp,
        timestampIso: new Date(timestamp).toISOString(),
        provenance,
        ...overrides,
    };
}

function makeFrame(timestamp: number, rate?: number, units?: number): ReplayFrame {
    return {
        timestamp,
        input: {
            currentTime: timestamp,
            glucoseStatus: { glucose: 120, noise: 0, delta: 0, short_avgdelta: 0, long_avgdelta: 0, date: timestamp, dura_ISF_minutes: 0, dura_ISF_average: 0, useFSL1minuteRaw: false, parabola_fit_correlation: 0, parabola_fit_minutes: 0, parabola_fit_last_delta: 0, parabola_fit_next_delta: 0, parabola_fit_a0: 0, parabola_fit_a1: 0, parabola_fit_a2: 0, bg_acceleration: 0 },
            iobData: [],
            currentTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
            profile: {} as never,
            mealData: { carbs: 0, mealCOB: 0, slopeFromMaxDeviation: 0, slopeFromMinDeviation: 0, lastBolusTime: 0, lastCarbTime: 0 },
            autosensData: { ratio: 1 },
            reservoirData: undefined,
            microBolusAllowed: true,
            smbAlwaysAllowed: false,
            flatBGsDetected: false,
        },
        loggedResult: {
            bg: 120,
            rate,
            units,
        },
    };
}

describe('buildPumpEnactDiagnostics', () => {
    it('returns empty array when there are no pump enact events', () => {
        const result = buildPumpEnactDiagnostics([], [], []);
        expect(result).toEqual([]);
    });

    it('emits pump_enact_failure warning for failed enactment', () => {
        const event = makePumpEnactEvent({ status: 'failed', message: 'Pump comms error' });
        const result = buildPumpEnactDiagnostics([event], [], []);

        expect(result).toHaveLength(1);
        expect(result[0].code).toBe('pump_enact_failure');
        expect(result[0].severity).toBe('warning');
        expect(result[0].message).toContain('failed');
    });

    it('emits pump_enact_failure warning for rejected enactment', () => {
        const event = makePumpEnactEvent({ status: 'rejected' });
        const result = buildPumpEnactDiagnostics([event], [], []);

        expect(result).toHaveLength(1);
        expect(result[0].code).toBe('pump_enact_failure');
        expect(result[0].severity).toBe('warning');
        expect(result[0].message).toContain('rejected');
    });

    it('emits pump_enact_modified info diagnostic when status is modified', () => {
        const event = makePumpEnactEvent({
            status: 'modified',
            requested: { rate: 1.2, duration: 30 },
            enacted: { rate: 1.0, duration: 30 },
        });
        const result = buildPumpEnactDiagnostics([event], [], []);

        expect(result).toHaveLength(1);
        expect(result[0].code).toBe('pump_enact_modified');
        expect(result[0].severity).toBe('info');
    });

    it('does not emit diagnostics for successful enactments with no linkedTreatmentEntityId', () => {
        const event = makePumpEnactEvent({ status: 'success' });
        const result = buildPumpEnactDiagnostics([event], [], []);

        expect(result).toHaveLength(0);
    });

    it('does not emit diagnostics for successful enactments where the linked treatment exists', () => {
        const treatmentId = 'bolus-1';
        const event = makePumpEnactEvent({ status: 'success', linkedTreatmentEntityId: treatmentId });
        const loopEvent: ReplayCanonicalLoopEvent = {
            family: 'loop',
            kind: 'bolus',
            amount: 0.35,
            createdAt: 1710000660000,
            createdAtIso: new Date(1710000660000).toISOString(),
            timestamp: 1710000660000,
            timestampIso: new Date(1710000660000).toISOString(),
            dedupeKey: treatmentId,
            bucket: 'top_level',
            dedupeStatus: 'kept',
            includedInMergedHistory: true,
            lifecycle: 'active',
            entityId: treatmentId,
            provenance: {
                source: 'treatment.bolus',
                rawEvent: '{}',
                schemaVersion: 3,
                line: 2,
                ingestOrder: 2,
                sourceName: 'test',
                sourceOrder: 1,
            },
            historyItem: { _type: 'Bolus', amount: 0.35, timestamp: '2024-03-10T00:01:00.000Z', created_at: '2024-03-10T00:01:00.000Z' },
        };

        const result = buildPumpEnactDiagnostics([event], [], [loopEvent]);
        expect(result).toHaveLength(0);
    });

    it('emits pump_enact_treatment_missing warning when linked treatment is not found', () => {
        const event = makePumpEnactEvent({
            status: 'success',
            linkedTreatmentEntityId: 'missing-entity-id',
        });

        const result = buildPumpEnactDiagnostics([event], [], []);

        expect(result).toHaveLength(1);
        expect(result[0].code).toBe('pump_enact_treatment_missing');
        expect(result[0].severity).toBe('warning');
    });

    it('does not emit diagnostics for attempt or invalidate actions', () => {
        const attempt = makePumpEnactEvent({ action: 'attempt', status: 'success' });
        const invalidate = makePumpEnactEvent({ action: 'invalidate', status: 'failed' });

        const result = buildPumpEnactDiagnostics([attempt, invalidate], [], []);
        expect(result).toHaveLength(0);
    });

    it('emits pump_enact_no_enactment info for frames with non-zero rate but no nearby enactment', () => {
        const frameTime = 1710000600000;
        const frame = makeFrame(frameTime, 1.4, undefined);

        const result = buildPumpEnactDiagnostics([], [frame], []);

        expect(result).toHaveLength(1);
        expect(result[0].code).toBe('pump_enact_no_enactment');
        expect(result[0].severity).toBe('info');
    });

    it('emits pump_enact_no_enactment info for frames with non-zero units but no nearby enactment', () => {
        const frameTime = 1710000600000;
        const frame = makeFrame(frameTime, undefined, 0.35);

        const result = buildPumpEnactDiagnostics([], [frame], []);

        expect(result).toHaveLength(1);
        expect(result[0].code).toBe('pump_enact_no_enactment');
        expect(result[0].severity).toBe('info');
    });

    it('does not emit pump_enact_no_enactment when enactment event exists within 2 minutes', () => {
        const frameTime = 1710000600000;
        const frame = makeFrame(frameTime, 1.4, undefined);
        // Enactment 60 seconds after frame
        const event = makePumpEnactEvent({ timestamp: frameTime + 60_000, status: 'success' });

        const result = buildPumpEnactDiagnostics([event], [frame], []);
        expect(result).toHaveLength(0);
    });

    it('does not emit pump_enact_no_enactment when loggedResult has zero rate and zero units', () => {
        const frameTime = 1710000600000;
        const frame = makeFrame(frameTime, 0, 0);

        const result = buildPumpEnactDiagnostics([], [frame], []);
        expect(result).toHaveLength(0);
    });

    it('does not emit pump_enact_no_enactment when loggedResult is absent', () => {
        const frameTime = 1710000600000;
        const frame: ReplayFrame = {
            timestamp: frameTime,
            input: {
                currentTime: frameTime,
                glucoseStatus: { glucose: 120, noise: 0, delta: 0, short_avgdelta: 0, long_avgdelta: 0, date: frameTime, dura_ISF_minutes: 0, dura_ISF_average: 0, useFSL1minuteRaw: false, parabola_fit_correlation: 0, parabola_fit_minutes: 0, parabola_fit_last_delta: 0, parabola_fit_next_delta: 0, parabola_fit_a0: 0, parabola_fit_a1: 0, parabola_fit_a2: 0, bg_acceleration: 0 },
                iobData: [],
                currentTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
                profile: {} as never,
                mealData: { carbs: 0, mealCOB: 0, slopeFromMaxDeviation: 0, slopeFromMinDeviation: 0, lastBolusTime: 0, lastCarbTime: 0 },
                autosensData: { ratio: 1 },
                reservoirData: undefined,
                microBolusAllowed: true,
                smbAlwaysAllowed: false,
                flatBGsDetected: false,
            },
        };

        const result = buildPumpEnactDiagnostics([], [frame], []);
        expect(result).toHaveLength(0);
    });

    it('does not emit duplicates when multiple frames lack enactment events', () => {
        const frame1 = makeFrame(1710000600000, 1.4);
        const frame2 = makeFrame(1710000900000, 0.8);

        const result = buildPumpEnactDiagnostics([], [frame1, frame2], []);
        // Should emit one per frame, not dedupe across frames
        expect(result.filter((d: ReplayDiagnostic) => d.code === 'pump_enact_no_enactment')).toHaveLength(2);
    });

    it('handles noop and cancelled status without emitting failure diagnostics', () => {
        const noopEvent = makePumpEnactEvent({ status: 'noop' });
        const cancelledEvent = makePumpEnactEvent({ status: 'cancelled', timestamp: 1710000700000 });

        const result = buildPumpEnactDiagnostics([noopEvent, cancelledEvent], [], []);
        expect(result).toHaveLength(0);
    });
});
