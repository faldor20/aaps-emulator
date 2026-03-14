import { describe, expect, it } from 'vitest';

import overlapLog from './fixtures/analysis-log.schema-v2.overlap.jsonl?raw';
import partialSeedLog from './fixtures/analysis-log.schema-v2.partial-seed.jsonl?raw';
import seededLog from './fixtures/analysis-log.schema-v2.seeded.jsonl?raw';
import tempBasalLog from './fixtures/analysis-log.schema-v2.temp-basal.jsonl?raw';
import sampleAnalysisLog from './fixtures/analysis-log.sample.jsonl?raw';
import { parseLog } from './readaapslog';

function localTimestamp(hours: number, minutes: number): number {
    return new Date(2024, 2, 9, hours, minutes, 0, 0).getTime();
}

describe('parseLog stage 1 replay import handling', () => {
    it('parses a fully seeded schema-v2 import as exact', () => {
        const parsed = parseLog(seededLog);

        expect(parsed.schemaVersion).toBe(2);
        expect(parsed.fidelitySummary.level).toBe('exact');
        expect(parsed.fidelitySummary.codes).toEqual([]);
        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(parsed.replaySeed?.history).toHaveLength(3);
        expect(parsed.replaySeed?.history24).toHaveLength(2);
        expect(parsed.replaySeed?.diagnostics.missing).toEqual([]);
        expect(parsed.replaySeed?.diagnostics.currentTempHasSafeAnchor).toBe(true);
    });

    it('classifies a partial seed import as approximate with explicit reasons', () => {
        const parsed = parseLog(partialSeedLog);

        expect(parsed.fidelitySummary.level).toBe('approximate');
        expect(parsed.fidelitySummary.codes).toEqual(expect.arrayContaining(['missing_history24', 'missing_basal_profile']));
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toEqual(expect.arrayContaining(['missing_seed_history24', 'missing_seed_current_temp', 'missing_seed_basalprofile']));
        expect(parsed.replaySeed?.diagnostics.missing).toEqual(expect.arrayContaining(['history24', 'basalprofile']));
        expect(parsed.fidelitySummary.reasons).toEqual(expect.arrayContaining([
            'history24 coverage is incomplete or missing',
            'basal profile coverage is incomplete or missing',
        ]));
    });

    it('normalizes temp basal events while preserving rate, duration, and timestamp', () => {
        const parsed = parseLog(tempBasalLog);
        const tempEvents = parsed.canonicalEvents.filter((event) => event.kind === 'temp_basal' && event.includedInMergedHistory);

        expect(tempEvents).toHaveLength(3);
        expect(tempEvents[0]).toMatchObject({
            kind: 'temp_basal',
            rate: 0.7,
            duration: 30,
            timestampIso: '2024-03-09T16:40:00.000Z',
        });
        expect(tempEvents[1]).toMatchObject({
            kind: 'temp_basal',
            rate: 1.4,
            duration: 30,
            timestampIso: '2024-03-09T16:10:00.000Z',
        });
        expect(tempEvents[2]).toMatchObject({
            kind: 'temp_basal',
            rate: 1.3,
            duration: 30,
            timestampIso: '2024-03-09T15:45:00.000Z',
        });
    });

    it('dedupes duplicate events across seed history, history24, and top-level imports', () => {
        const parsed = parseLog(overlapLog);
        const duplicateEvents = parsed.canonicalEvents.filter((event) => event.dedupeStatus === 'duplicate');

        expect(parsed.replaySeed?.history).toHaveLength(2);
        expect(parsed.replaySeed?.history24).toHaveLength(1);
        expect(parsed.replaySeed?.diagnostics.dedupedEvents).toBe(4);
        expect(parsed.fidelitySummary.codes).toContain('duplicate_events_detected');
        expect(duplicateEvents).toHaveLength(4);
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'duplicate_replay_events_detected')).toBe(true);
    });

    it('keeps v1 logs parseable while runtime replay stays unsupported', () => {
        const parsed = parseLog(sampleAnalysisLog);

        expect(parsed.steps).toHaveLength(1);
        expect(parsed.frames).toHaveLength(1);
        expect(parsed.bolusData).toHaveLength(1);
        expect(parsed.fidelitySummary.level).toBe('approximate');
        expect(parsed.fidelitySummary.codes).toEqual(expect.arrayContaining(['missing_seed_history', 'missing_history24']));
        expect(parsed.replaySeed).toBeUndefined();
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toEqual(expect.arrayContaining(['unsupported_schema_version', 'missing_replay_seed']));
    });

    it('downgrades seeded currentTemp without a safe anchor', () => {
        const parsed = parseLog([
            JSON.stringify({
                schemaVersion: 2,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    history: [{ _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T15:00:00.000Z', created_at: '2024-03-09T15:00:00.000Z' }],
                    history24: [{ _type: 'Bolus', amount: 1.2, timestamp: '2024-03-09T09:00:00.000Z', created_at: '2024-03-09T09:00:00.000Z' }],
                    currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 0 },
                    basalprofile: [{ minutes: 0, rate: 0.9 }],
                },
            }),
            sampleAnalysisLog,
        ].join('\n'));

        expect(parsed.replaySeed?.diagnostics.currentTempHasSafeAnchor).toBe(false);
        expect(parsed.fidelitySummary.level).toBe('approximate');
        expect(parsed.fidelitySummary.codes).toEqual(expect.arrayContaining(['missing_current_temp_anchor', 'partial_temp_coverage']));
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('seed_contract_invalid');
    });

    it('recomputes seeded neutral zero-rate currentTemp from the imported basal profile', () => {
        const parsed = parseLog([
            JSON.stringify({
                schemaVersion: 2,
                event: 'replay.seed',
                timestamp: localTimestamp(6, 30),
                replaySeed: {
                    history: [{ _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T15:00:00.000Z', created_at: '2024-03-09T15:00:00.000Z' }],
                    history24: [{ _type: 'Bolus', amount: 1.2, timestamp: '2024-03-09T09:00:00.000Z', created_at: '2024-03-09T09:00:00.000Z' }],
                    currentTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
                    basalprofile: [{ minutes: 0, rate: 0.9 }, { minutes: 360, rate: 1.2 }],
                },
            }),
            sampleAnalysisLog,
        ].join('\n'));

        expect(parsed.replaySeed?.currentTemp).toEqual({ temp: 'absolute', duration: 0, rate: 1.2, minutesrunning: 0 });
        expect(parsed.replaySeed?.diagnostics.currentTempHasSafeAnchor).toBe(true);
    });

    it('drops invalid timestamps with a downgrade instead of crashing', () => {
        const parsed = parseLog([
            JSON.stringify({
                schemaVersion: 2,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    history: [
                        { _type: 'Bolus', amount: 0.5, timestamp: 'not-a-date', created_at: 'not-a-date' },
                        { _type: 'Bolus', amount: 0.4, timestamp: '2024-03-09T15:00:00.000Z', created_at: '2024-03-09T15:00:00.000Z' },
                    ],
                    history24: [{ _type: 'Bolus', amount: 1.2, timestamp: '2024-03-09T09:00:00.000Z', created_at: '2024-03-09T09:00:00.000Z' }],
                    basalprofile: [{ minutes: 0, rate: 0.9 }],
                },
            }),
            sampleAnalysisLog,
        ].join('\n'));

        expect(parsed.replaySeed?.history).toHaveLength(1);
        expect(parsed.fidelitySummary.level).toBe('approximate');
        expect(parsed.fidelitySummary.codes).toContain('invalid_timestamp_normalized');
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'invalid_replay_seed_history_item')).toBe(true);
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
    });

    it('handles mixed schema versions and multiple replay.seed records deterministically', () => {
        const parsed = parseLog([
            JSON.stringify({
                schemaVersion: 2,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    history: [{ _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T15:00:00.000Z', created_at: '2024-03-09T15:00:00.000Z' }],
                    history24: [],
                    basalprofile: [{ minutes: 0, rate: 0.9 }],
                    source: 'fixture-a',
                },
            }),
            JSON.stringify({
                schemaVersion: 2,
                event: 'replay.seed',
                timestamp: 1710000060000,
                replaySeed: {
                    history: [{ _type: 'Bolus', amount: 0.75, timestamp: '2024-03-09T15:05:00.000Z', created_at: '2024-03-09T15:05:00.000Z' }],
                    history24: [{ _type: 'Bolus', amount: 1.5, timestamp: '2024-03-09T09:00:00.000Z', created_at: '2024-03-09T09:00:00.000Z' }],
                    basalprofile: [{ minutes: 0, rate: 1.0 }],
                    source: 'fixture-b',
                },
            }),
            sampleAnalysisLog,
        ].join('\n').replace('"schemaVersion":1', '"schemaVersion":1'));

        expect(parsed.replaySeed?.history.map((item) => ('_type' in item ? item.amount : item.rate))).toEqual([0.75, 0.5]);
        expect(parsed.replaySeed?.history24).toHaveLength(1);
        expect(parsed.replaySeed?.source).toBe('fixture-b');
        expect(parsed.fidelitySummary.level).toBe('approximate');
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).not.toContain('unsupported_schema_version');
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'multiple_replay_seed_records')).toBe(true);
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'mixed_schema_versions')).toBe(true);
    });

    it('keeps equal timestamps in deterministic canonical order', () => {
        const equalTimestamp = Date.parse('2024-03-09T16:00:00.000Z');
        const parsed = parseLog([
            JSON.stringify({
                schemaVersion: 2,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    history: [
                        { _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T16:00:00.000Z', created_at: '2024-03-09T16:00:00.000Z' },
                        { eventType: 'Temp Basal', rate: 1.1, duration: 30, timestamp: '2024-03-09T16:00:00.000Z' },
                    ],
                    history24: [{ _type: 'Bolus', amount: 1.5, timestamp: '2024-03-09T10:00:00.000Z', created_at: '2024-03-09T10:00:00.000Z' }],
                    basalprofile: [{ minutes: 0, rate: 0.9 }],
                },
            }),
            JSON.stringify({
                schemaVersion: 2,
                event: 'treatment.bolus',
                timestamp: 1710000000000,
                bolus: { id: 1, timestamp: 1710000000000, amount: 0.6, type: 'SMB', isBasalInsulin: false },
            }),
            sampleAnalysisLog,
        ].join('\n'));

        expect(parsed.canonicalEvents.filter((event) => event.timestamp === equalTimestamp).map((event) => [event.bucket, event.kind])).toEqual([
            ['seed.history', 'bolus'],
            ['seed.history', 'temp_basal'],
            ['top_level', 'bolus'],
        ]);
    });

    it('rejects unsupported schema versions', () => {
        expect(() => parseLog('{"schemaVersion":99,"event":"treatment.bolus","timestamp":1,"bolus":{"id":1,"timestamp":1,"amount":1,"type":"NORMAL","isBasalInsulin":false}}')).toThrow(
            'Unsupported analysis log schema version: 99'
        );
    });

    it('marks contradictory seed and top-level events as runtime conflicts', () => {
        const parsed = parseLog([
            JSON.stringify({
                schemaVersion: 2,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    history: [{ _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T16:00:00.000Z', created_at: '2024-03-09T16:00:00.000Z' }],
                    history24: [{ _type: 'Bolus', amount: 1.0, timestamp: '2024-03-09T10:00:00.000Z', created_at: '2024-03-09T10:00:00.000Z' }],
                    currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 },
                    basalprofile: [{ minutes: 0, rate: 0.9 }],
                    source: 'fixture',
                },
            }),
            JSON.stringify({
                schemaVersion: 2,
                event: 'treatment.bolus',
                timestamp: 1710000000000,
                bolus: { id: 1, timestamp: 1710000000000, amount: 0.6, type: 'SMB', isBasalInsulin: false },
            }),
            seededLog,
        ].join('\n'));

        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('seed_event_conflict');
    });

    it('rejects frame-less seeded logs for runtime replay', () => {
        const parsed = parseLog(JSON.stringify({
            schemaVersion: 2,
            event: 'replay.seed',
            timestamp: 1710000000000,
            replaySeed: {
                history: [{ _type: 'Bolus', amount: 0.5, timestamp: '2024-03-09T15:00:00.000Z', created_at: '2024-03-09T15:00:00.000Z' }],
                history24: [{ _type: 'Bolus', amount: 1.0, timestamp: '2024-03-09T10:00:00.000Z', created_at: '2024-03-09T10:00:00.000Z' }],
                currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 },
                basalprofile: [{ minutes: 0, rate: 0.9 }],
            },
        }));

        expect(parsed.frames).toEqual([]);
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('missing_replay_frames');
    });
});
