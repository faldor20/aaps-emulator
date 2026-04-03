import { describe, expect, it } from 'vitest';

import determineOnlyLog from './fixtures/analysis-log.schema-v3.determine-only.jsonl?raw';
import partialSeedLog from './fixtures/analysis-log.schema-v3.partial-seed.jsonl?raw';
import seededLog from './fixtures/analysis-log.schema-v3.seeded.jsonl?raw';
import tempBasalLog from './fixtures/analysis-log.schema-v3.temp-basal.jsonl?raw';
import v3FoundationLog from './fixtures/analysis-log.schema-v3.foundation.jsonl?raw';
import newestDirectoryFixturePart0 from '../../test-data/2026-04-03/2026-03-16.00.analysis.log?raw';
import newestDirectoryFixturePart1 from '../../test-data/2026-04-03/2026-03-16.01.analysis.log?raw';
import analysisV3Log from '../../test-data/analysis-v3.log?raw';
import { createImportedAnalysisSources, parseAnalysisImport } from './analysisImport';
import { normalizeSavedLogEntry } from './indexdb';
import { parseLog, rehydrateParsedLog } from './readaapslog';
import type { ReplayGlucoseSeedV3 } from './types';

function stringifyRecords(...records: unknown[]): string {
    return records.map((record) => JSON.stringify(record)).join('\n');
}

function buildMinimalSeedRecord(timestamp: number, source = 'seed') {
    return {
        schemaVersion: 3 as const,
        event: 'replay.seed' as const,
        timestamp,
        replaySeed: {
            source,
            coverage: {
                insulinHistory: 'complete',
                insulinHistory24h: 'complete',
                currentTemp: 'complete',
                extendedBolus: 'missing',
                basalProfile: 'complete',
                glucoseHistory: 'complete',
                mealState: 'partial',
                tempTargets: 'partial',
                runningMode: 'complete',
                sensitivityState: 'missing',
                activityState: 'missing',
                pumpEnactment: 'missing',
            },
            continuity: { reason: 'export_start' },
            profile: {
                basalprofile: [{ minutes: 0, rate: 0.9 }],
                current_basal: 0.9,
                target_bg: 100,
                min_bg: 90,
                max_bg: 110,
                sens: 45,
                carb_ratio: 9,
                dia: 9,
                profile: { target_bg: 100 },
            },
            glucose: {
                atTime: timestamp,
                glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: timestamp },
                history: [],
            },
            insulin: {
                history: [{ kind: 'bolus' as const, timestamp: new Date(timestamp - 300_000).toISOString(), created_at: new Date(timestamp - 300_000).toISOString(), amount: 1 }],
                history24: [{ kind: 'bolus' as const, timestamp: new Date(timestamp - 300_000).toISOString(), created_at: new Date(timestamp - 300_000).toISOString(), amount: 1 }],
                currentTemp: { temp: 'absolute' as const, duration: 0, rate: 0.9, minutesrunning: 0 },
            },
            meals: {},
            tempTargets: {},
            runningMode: { active: { mode: 'CLOSED_LOOP', startTime: timestamp } },
        },
    };
}

describe('parseLog v3-only import handling', () => {
    it('parses a fully seeded schema-v3 import as exact', () => {
        const parsed = parseLog(seededLog);

        expect(parsed.schemaVersion).toBe(3);
        expect(parsed.fidelitySummary.level).toBe('exact');
        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(parsed.bootstrapSeed?.payload.insulin.history).toHaveLength(3);
        expect(parsed.bootstrapSeed?.payload.insulin.history24).toHaveLength(2);
        expect(parsed).not.toHaveProperty('replaySeed');
    });

    it('does not flag seed_event_conflict when a matching overlap shares a timestamp with another distinct bolus', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const matchedBolusTime = seedTimestamp - 300_000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-a');

        seedRecord.replaySeed.insulin.history = [{
            kind: 'bolus',
            timestamp: new Date(matchedBolusTime).toISOString(),
            created_at: new Date(matchedBolusTime).toISOString(),
            amount: 1,
        }];
        seedRecord.replaySeed.insulin.history24 = [{
            kind: 'bolus',
            timestamp: new Date(matchedBolusTime).toISOString(),
            created_at: new Date(matchedBolusTime).toISOString(),
            amount: 1,
        }];

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: matchedBolusTime, action: 'add', entityId: 'bolus-match', bolus: { timestamp: matchedBolusTime, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: matchedBolusTime, action: 'add', entityId: 'bolus-extra', bolus: { timestamp: matchedBolusTime, amount: 0.4, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).not.toEqual(expect.arrayContaining([
            'seed_event_conflict',
            'unsupported_v3_event_family',
        ]));
    });

    it('preserves seeded extended bolus entries through the temporary runtime bridge', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const extendedTimestamp = new Date(seedTimestamp - 300_000).toISOString();
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-extended');

        seedRecord.replaySeed.insulin.history = [{ kind: 'extended_bolus', timestamp: extendedTimestamp, amount: 1.2, duration: 60, isEmulatingTempBasal: false }] as unknown as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{ kind: 'extended_bolus', timestamp: extendedTimestamp, amount: 0.8, duration: 45, isEmulatingTempBasal: true }] as unknown as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: seedTimestamp, action: 'add', entityId: 'bolus-1', bolus: { timestamp: seedTimestamp, amount: 0.4, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp + 60_000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp + 60_000, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.seed.insulin.history[0]).toMatchObject({ kind: 'extended_bolus', amount: 1.2, duration: 60 });
        expect(parsed.replayRuntime.contract.seed.insulin.history24[0]).toMatchObject({ kind: 'extended_bolus', amount: 0.8, duration: 45 });
    });

    it('preserves seeded extended bolus entries in bootstrap seed payload and runtime seed', () => {
        const seedTimestamp = 1710000000000;
        const extendedTimestamp = new Date(seedTimestamp - 300_000).toISOString();
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-extended-bootstrap');

        seedRecord.replaySeed.coverage.extendedBolus = 'complete';
        seedRecord.replaySeed.insulin.history = [{ kind: 'extended_bolus', entityId: 'eb-bootstrap', timestamp: extendedTimestamp, amount: 1.2, duration: 60, isEmulatingTempBasal: false }] as unknown as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{ kind: 'extended_bolus', entityId: 'eb-bootstrap-24', timestamp: extendedTimestamp, amount: 0.8, duration: 45, isEmulatingTempBasal: true }] as unknown as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(seedRecord));

        expect(parsed.bootstrapSeed?.payload.insulin.history[0]).toMatchObject({ kind: 'extended_bolus', entityId: 'eb-bootstrap', amount: 1.2, duration: 60 });
        expect(parsed.bootstrapSeed?.payload.insulin.history24[0]).toMatchObject({ kind: 'extended_bolus', entityId: 'eb-bootstrap-24', amount: 0.8, duration: 45, isEmulatingTempBasal: true });
    });

    it('does not duplicate synthetic active extended bolus when bootstrap history already contains it', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const extendedTimestamp = new Date(seedTimestamp).toISOString();
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-dup-extended');

        seedRecord.replaySeed.coverage.extendedBolus = 'complete';
        seedRecord.replaySeed.insulin.history = [{
            kind: 'extended_bolus',
            timestamp: extendedTimestamp,
            amount: 1.2,
            duration: 60,
            isEmulatingTempBasal: false,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{
            kind: 'extended_bolus',
            timestamp: extendedTimestamp,
            amount: 1.2,
            duration: 60,
            isEmulatingTempBasal: false,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history24;
        (seedRecord.replaySeed.insulin as typeof seedRecord.replaySeed.insulin & {
            activeExtendedBolus?: {
                startTime: number;
                duration: number;
                remainingDuration: number;
                amount: number;
                deliveredSoFar: number;
                isEmulatingTempBasal: boolean;
            };
        }).activeExtendedBolus = {
            startTime: seedTimestamp,
            duration: 60,
            remainingDuration: 60,
            amount: 1.2,
            deliveredSoFar: 0,
            isEmulatingTempBasal: false,
        };

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: seedTimestamp + 60_000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: seedTimestamp + 60_000, amount: 0.4, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp + 120_000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp + 120_000, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.seed.insulin.history.filter((item) => 'kind' in item && item.kind === 'extended_bolus')).toHaveLength(1);
        expect(parsed.replayRuntime.contract.seed.insulin.history24.filter((item) => 'kind' in item && item.kind === 'extended_bolus')).toHaveLength(1);
    });

    it('does not suppress synthetic active extended bolus when only entity or emulation mode differs', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const extendedTimestamp = new Date(seedTimestamp).toISOString();
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-extended-identity');

        seedRecord.replaySeed.coverage.extendedBolus = 'complete';
        seedRecord.replaySeed.insulin.history = [{
            kind: 'extended_bolus',
            entityId: 'eb-history',
            timestamp: extendedTimestamp,
            amount: 1.2,
            duration: 60,
            isEmulatingTempBasal: true,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history;
        (seedRecord.replaySeed.insulin as typeof seedRecord.replaySeed.insulin & {
            activeExtendedBolus?: {
                entityId?: string;
                startTime: number;
                duration: number;
                remainingDuration: number;
                amount: number;
                deliveredSoFar: number;
                isEmulatingTempBasal: boolean;
            };
        }).activeExtendedBolus = {
            entityId: 'eb-active',
            startTime: seedTimestamp,
            duration: 60,
            remainingDuration: 60,
            amount: 1.2,
            deliveredSoFar: 0,
            isEmulatingTempBasal: false,
        };

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: seedTimestamp + 60_000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: seedTimestamp + 60_000, amount: 0.4, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp + 120_000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp + 120_000, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.seed.insulin.history.filter((item) => 'kind' in item && item.kind === 'extended_bolus')).toHaveLength(2);
    });

    it('normalizes bootstrap history ordering and dedupe while preserving seeded extended bolus entries', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-normalized');
        const newerExtended = new Date(seedTimestamp - 60_000).toISOString();
        const olderBolus = new Date(seedTimestamp - 300_000).toISOString();

        seedRecord.replaySeed.coverage.extendedBolus = 'complete';
        seedRecord.replaySeed.insulin.history = [
            { kind: 'bolus', timestamp: olderBolus, created_at: olderBolus, amount: 1 },
            { kind: 'extended_bolus', timestamp: newerExtended, amount: 1.2, duration: 60, isEmulatingTempBasal: false },
            { kind: 'bolus', timestamp: olderBolus, created_at: olderBolus, amount: 1 },
        ] as unknown as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [
            { kind: 'bolus', timestamp: olderBolus, created_at: olderBolus, amount: 1 },
            { kind: 'extended_bolus', timestamp: newerExtended, amount: 1.2, duration: 60, isEmulatingTempBasal: false },
            { kind: 'bolus', timestamp: olderBolus, created_at: olderBolus, amount: 1 },
        ] as unknown as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: seedTimestamp + 60_000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: seedTimestamp + 60_000, amount: 0.4, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp + 120_000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp + 120_000, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.seed.insulin.history).toHaveLength(2);
        expect(parsed.replayRuntime.contract.seed.insulin.history.map((item) => ('kind' in item ? item.kind : '_type' in item ? 'bolus' : 'temp_basal'))).toEqual(['extended_bolus', 'bolus']);
        expect(parsed.replayRuntime.contract.seed.insulin.history24).toHaveLength(2);
        expect(parsed.replayRuntime.contract.seed.insulin.history24.map((item) => ('kind' in item ? item.kind : '_type' in item ? 'bolus' : 'temp_basal'))).toEqual(['extended_bolus', 'bolus']);
    });

    it('preserves parser-normalized currentTemp semantics through the runtime seed', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-current-temp');

        seedRecord.replaySeed.insulin.currentTemp = {
            temp: 'absolute',
            duration: 0,
            rate: 0,
            minutesrunning: 0,
        };

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: seedTimestamp + 60_000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: seedTimestamp + 60_000, amount: 0.4, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp + 120_000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp + 120_000, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 }, currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } })), result: {} },
        ));

        expect(parsed.fidelitySummary.coverage?.currentTempHasSafeAnchor).toBe(true);
        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.seed.insulin.currentTemp).toEqual({
            temp: 'absolute',
            duration: 0,
            rate: 0.9,
            minutesrunning: 0,
        });
    });

    it('keeps determine-basal frame currentTemp neutral semantics normalized for mmol v3 logs', () => {
        const parsed = parseLog(analysisV3Log);

        expect(parsed.frames.length).toBeGreaterThan(0);
        parsed.frames.forEach((frame) => {
            if (frame.input.currentTemp.duration === 0) {
                expect(frame.input.currentTemp.rate).toBeGreaterThan(0);
            }
        });
    });

    it('allows exact replay for seeded v3 logs when the replay window has no bolus stream', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-no-bolus-stream');

        // Keep only temp-basal loop history so this boundary does not pass because
        // the helper accidentally carried a bolus stream in from its defaults.
        seedRecord.replaySeed.insulin.history = [{
            kind: 'temp_basal',
            entityId: 'seed-temp-only',
            timestamp: new Date(seedTimestamp - 300_000).toISOString(),
            rate: 0.9,
            duration: 30,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{
            kind: 'temp_basal',
            entityId: 'seed-temp-only-24',
            timestamp: new Date(seedTimestamp - 600_000).toISOString(),
            rate: 0.8,
            duration: 30,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 }, currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } })), result: {} },
        ));

        expect(parsed.loopEvents.map((event) => event.kind)).toEqual(['temp_basal']);
        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(parsed.replayRuntime.unsupportedReasons).toEqual([]);
        expect(parsed.checkpointValidations.every((validation) => validation.matched)).toBe(true);
    });

    it('reuses parser-normalized bootstrap currentTemp semantics for runtime gating', () => {
        const seedTimestamp = 1710000000000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-current-temp-safe-anchor');

        seedRecord.replaySeed.insulin.currentTemp = {
            temp: 'absolute',
            duration: 0,
            rate: 0,
            minutesrunning: 0,
        };

        const parsed = parseLog(stringifyRecords(seedRecord));

        expect(parsed.fidelitySummary.coverage?.currentTempHasSafeAnchor).toBe(true);
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).not.toContain('seed_contract_invalid');
    });

    it('accepts bootstrap seeds without glucoseStatus when history contains the latest glucose anchor', () => {
        const seedTimestamp = 1710000000000;
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-history-glucose-anchor');

        delete (seedRecord.replaySeed.glucose as { glucoseStatus?: unknown }).glucoseStatus;
        (seedRecord.replaySeed.glucose as ReplayGlucoseSeedV3).history = [
            { time: seedTimestamp - 300_000, glucose: 136 },
            { time: seedTimestamp, glucose: 140, noise: 0 },
        ];

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: seedTimestamp - 60_000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: seedTimestamp - 60_000, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp - 30_000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp - 30_000, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.seed.glucose.glucoseStatus).toMatchObject({
            glucose: 140,
            noise: 0,
            date: seedTimestamp,
        });
    });

    it('downgrades bootstrap seeds with no glucoseStatus and no latest glucose history anchor', () => {
        const seedTimestamp = 1710000000000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-missing-glucose-anchor');

        delete (seedRecord.replaySeed.glucose as { glucoseStatus?: unknown }).glucoseStatus;
        (seedRecord.replaySeed.glucose as ReplayGlucoseSeedV3).history = [{ time: seedTimestamp + 60_000, glucose: 145 }];

        const parsed = parseLog(stringifyRecords(seedRecord));

        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('missing_seed_glucose_anchor');
    });

    it('rehydrates cached parsed logs so runtime seed glucoseStatus is rebuilt from history', () => {
        const seedTimestamp = 1710000000000;
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-rehydrate-glucose-anchor');

        delete (seedRecord.replaySeed.glucose as { glucoseStatus?: unknown }).glucoseStatus;
        (seedRecord.replaySeed.glucose as ReplayGlucoseSeedV3).history = [
            { time: seedTimestamp - 300_000, glucose: 136 },
            { time: seedTimestamp, glucose: 140, noise: 0 },
        ];

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: seedTimestamp - 60_000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: seedTimestamp - 60_000, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp - 30_000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp - 30_000, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        const cached = JSON.parse(JSON.stringify(parsed)) as typeof parsed;
        if (cached.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support in cached log');
        }
        delete (cached.replayRuntime.contract.seed.glucose as { glucoseStatus?: unknown }).glucoseStatus;

        const rehydrated = rehydrateParsedLog(cached);

        expect(rehydrated.replayRuntime.mode).toBe('exact_replay_supported');
        if (rehydrated.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support after rehydrate');
        }

        expect(rehydrated.replayRuntime.contract.seed.glucose.glucoseStatus).toMatchObject({
            glucose: 140,
            date: seedTimestamp,
        });
    });

    it('treats lifecycle-changing overlap against seeded history as seed_event_conflict', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const overlapTime = seedTimestamp - 300_000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-a');

        seedRecord.replaySeed.insulin.history = [{
            kind: 'bolus',
            timestamp: new Date(overlapTime).toISOString(),
            created_at: new Date(overlapTime).toISOString(),
            amount: 1,
        }];
        seedRecord.replaySeed.insulin.history24 = [{
            kind: 'bolus',
            timestamp: new Date(overlapTime).toISOString(),
            created_at: new Date(overlapTime).toISOString(),
            amount: 1,
        }];

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: overlapTime, action: 'invalidate', entityId: 'bolus-1-invalidated', targetEntityId: 'bolus-1', bolus: { timestamp: overlapTime, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('seed_event_conflict');
    });

    it('does not treat unrelated same-timestamp invalidate overlap as seed_event_conflict', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const overlapTime = seedTimestamp - 300_000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-a');

        seedRecord.replaySeed.insulin.history = [{
            kind: 'bolus',
            entityId: 'bolus-1',
            timestamp: new Date(overlapTime).toISOString(),
            created_at: new Date(overlapTime).toISOString(),
            amount: 1,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{
            kind: 'bolus',
            entityId: 'bolus-1',
            timestamp: new Date(overlapTime).toISOString(),
            created_at: new Date(overlapTime).toISOString(),
            amount: 1,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: overlapTime, action: 'invalidate', entityId: 'bolus-other-invalidated', targetEntityId: 'bolus-other', bolus: { timestamp: overlapTime, amount: 0.4, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).not.toEqual(expect.arrayContaining([
            'seed_event_conflict',
            'unsupported_v3_event_family',
        ]));
    });

    it('does not treat same-shape unrelated invalidate overlap as seed_event_conflict', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const overlapTime = seedTimestamp - 300_000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-a');

        seedRecord.replaySeed.insulin.history = [{
            kind: 'bolus',
            entityId: 'bolus-1',
            timestamp: new Date(overlapTime).toISOString(),
            created_at: new Date(overlapTime).toISOString(),
            amount: 1,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{
            kind: 'bolus',
            entityId: 'bolus-1',
            timestamp: new Date(overlapTime).toISOString(),
            created_at: new Date(overlapTime).toISOString(),
            amount: 1,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: overlapTime, action: 'invalidate', entityId: 'bolus-other-invalidated', targetEntityId: 'bolus-other', bolus: { timestamp: overlapTime, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).not.toContain('seed_event_conflict');
    });

    it('excludes non-active bolus and temp-basal loop events from exact runtime replay contract', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const overlapTime = seedTimestamp - 300_000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-non-active-loop');

        seedRecord.replaySeed.insulin.history = [{ kind: 'bolus', timestamp: new Date(overlapTime).toISOString(), created_at: new Date(overlapTime).toISOString(), amount: 1 }] as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{ kind: 'bolus', timestamp: new Date(overlapTime).toISOString(), created_at: new Date(overlapTime).toISOString(), amount: 1 }] as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: overlapTime, action: 'add', entityId: 'bolus-1', bolus: { timestamp: overlapTime, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: overlapTime + 60_000, action: 'invalidate', entityId: 'bolus-1-invalidated', targetEntityId: 'bolus-1', bolus: { timestamp: overlapTime, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp + 60_000, action: 'cancel', entityId: 'temp-1-cancel', targetEntityId: 'temp-1', tempBasal: { startTime: seedTimestamp, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp + 120_000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp + 120_000, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp + 120_000, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.loopEvents.filter((event) => event.kind === 'bolus' || event.kind === 'temp_basal').map((event) => event.lifecycle)).toEqual([
            'active',
            'invalidated',
            'active',
            'cancelled',
        ]);
        expect(parsed.replayRuntime.unsupportedReasons).toEqual([]);
        expect(parsed.replayRuntime.contract.loopEvents).toHaveLength(2);
        expect(parsed.replayRuntime.contract.loopEvents.every((event) => event.lifecycle === 'active')).toBe(true);
    });

    it('does not treat post-bootstrap temp cancel for seeded temp as seed_event_conflict', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const bootstrapTimestamp = 1710000000000;
        const seededTempStart = bootstrapTimestamp - 600_000;
        const cancelTimestamp = bootstrapTimestamp + 60_000;
        const seedRecord = buildMinimalSeedRecord(bootstrapTimestamp, 'seed-temp-cancel');

        seedRecord.replaySeed.insulin.history = [{
            kind: 'temp_basal',
            entityId: 'temp-1',
            timestamp: new Date(seededTempStart).toISOString(),
            rate: 0.9,
            duration: 60,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{
            kind: 'temp_basal',
            entityId: 'temp-1',
            timestamp: new Date(seededTempStart).toISOString(),
            rate: 0.9,
            duration: 60,
        }] as unknown as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: cancelTimestamp, action: 'cancel', entityId: 'temp-1-cancel', targetEntityId: 'temp-1', tempBasal: { startTime: seededTempStart, rate: 0.9, duration: 60, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: cancelTimestamp + 60_000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: cancelTimestamp + 60_000, glucoseStatus: { ...frameInput.glucoseStatus, date: cancelTimestamp + 60_000, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).not.toContain('seed_event_conflict');
    });

    it('classifies a partial v3 seed as approximate with runtime gating reasons', () => {
        const parsed = parseLog(partialSeedLog);

        expect(parsed.fidelitySummary.level).toBe('approximate');
        expect(parsed.fidelitySummary.codes).toEqual(expect.arrayContaining(['missing_history24', 'missing_basal_profile']));
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toEqual(expect.arrayContaining([
            'missing_seed_insulin_history24h',
            'missing_seed_profile_basal_schedule',
            'insufficient_v3_coverage',
        ]));
    });

    it('normalizes temp basal events while preserving rate, duration, and timestamp', () => {
        const parsed = parseLog(tempBasalLog);
        const tempEvents = parsed.canonicalEvents.filter((event) => event.kind === 'temp_basal' && event.includedInMergedHistory);

        expect(tempEvents).toHaveLength(3);
        expect(tempEvents.map((event) => [('rate' in event ? event.rate : undefined), ('duration' in event ? event.duration : undefined)])).toEqual([
            [0.7, 30],
            [1.4, 30],
            [1.3, 30],
        ]);
    });

    it('rejects schema v1 and v2 imports', () => {
        expect(() => parseLog('{"schemaVersion":1,"event":"aps.determine_basal","timestamp":1,"inputs":{},"result":{}}')).toThrow(
            'Unsupported analysis log schema version: 1. analysis.log v3 is required.'
        );
        expect(() => parseLog('{"schemaVersion":2,"event":"treatment.bolus","timestamp":1,"bolus":{"id":1,"timestamp":1,"amount":1,"type":"SMB","isBasalInsulin":false}}')).toThrow(
            'Unsupported analysis log schema version: 2. analysis.log v3 is required.'
        );
    });

    it('rejects unsupported schema versions', () => {
        expect(() => parseLog('{"schemaVersion":99,"event":"treatment.bolus","timestamp":1,"action":"add","entityId":"x","bolus":{"timestamp":1,"amount":1,"deliveryType":"smb","isBasalInsulin":false}}')).toThrow(
            'Unsupported analysis log schema version: 99. analysis.log v3 is required.'
        );
    });

    it('preserves structured import source boundaries in parsed output', () => {
        const parsed = parseAnalysisImport([
            { name: 'a.analysis.log', order: 0, content: seededLog },
            { name: 'b.analysis.log', order: 1, content: determineOnlyLog },
        ]);

        expect(parsed.importedSources.map((source) => source.name)).toEqual(['a.analysis.log', 'b.analysis.log']);
        expect(parsed.logicalRanges[0]?.sourceSpan).toEqual([
            { sourceName: 'a.analysis.log', sourceOrder: 0 },
            { sourceName: 'b.analysis.log', sourceOrder: 1 },
        ]);
    });

    it('preserves source file provenance on canonical events', () => {
        const parsed = parseAnalysisImport([
            { name: 'a.analysis.log', order: 0, content: seededLog },
            { name: 'b.analysis.log', order: 1, content: stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp: 1710000300000, action: 'add', entityId: 'bolus-9', bolus: { timestamp: 1710000300000, amount: 0.6, deliveryType: 'smb', isBasalInsulin: false } }) },
        ]);

        const topLevelBolus = parsed.canonicalEvents.find((event) => event.bucket === 'top_level' && event.kind === 'bolus');
        expect(topLevelBolus?.provenance.sourceName).toBe('b.analysis.log');
        expect(topLevelBolus?.provenance.sourceOrder).toBe(1);
    });

    it('parses foundational schema-v3 families even when runtime exact support is downgraded', () => {
        const parsed = parseLog(v3FoundationLog);

        expect(parsed.schemaVersion).toBe(3);
        expect(parsed.bootstrapSeed?.source).toBe('v3-seed');
        expect(parsed.frames).toHaveLength(1);
        expect(parsed.loopEvents.map((event) => event.kind)).toEqual(['bolus', 'temp_basal', 'extended_bolus']);
        expect(parsed.fixedEvents.map((event) => event.kind)).toEqual(['carbs', 'temp_target', 'running_mode']);
        expect(parsed.glucoseEvents).toHaveLength(1);
        expect(parsed.pumpEnactEvents).toHaveLength(1);
        expect(parsed.fixedEvents.map((event) => event.kind)).toEqual(['carbs', 'temp_target', 'running_mode']);
        expect(parsed.glucoseEvents.map((event) => event.kind)).toEqual(['glucose_sample']);
        expect(parsed.pumpEnactEvents.map((event) => event.kind)).toEqual(['pump_enact']);
    });

    it('downgrades runtime exact support when unsupported loop families are present', () => {
        const parsed = parseLog(v3FoundationLog);

        expect(parsed.loopEvents.map((event) => event.kind)).toContain('extended_bolus');
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('unsupported_v3_event_family');
    });

    it('exposes explicit runtime contract family arrays for supported logs', () => {
        const parsed = parseLog(seededLog);

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.loopEvents.map((event) => event.kind)).toEqual(['temp_basal', 'bolus']);
        expect(parsed.replayRuntime.contract.fixedEvents).toEqual([]);
        expect(parsed.replayRuntime.contract.glucoseEvents).toEqual([]);
        expect(parsed.replayRuntime.contract.pumpEnactEvents).toEqual([]);
        expect(parsed.replayRuntime.contract.checkpoints).toEqual(parsed.checkpointSeeds);
        expect(parsed.replayRuntime.contract.ranges).toEqual(parsed.supportedRanges);
    });

    it('wraps string imports in a default inline source', () => {
        const parsed = parseLog(determineOnlyLog);

        expect(parsed.importedSources).toEqual([{ name: 'inline.log', order: 0, content: determineOnlyLog }]);
    });

    it('keeps same-timestamp top-level events in source-file order', () => {
        const timestamp = Date.parse('2024-03-09T16:00:00.000Z');
        const parsed = parseAnalysisImport([
            { name: 'later-file.analysis.log', order: 1, content: stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp, action: 'add', entityId: 'bolus-2', bolus: { timestamp, amount: 0.7, deliveryType: 'smb', isBasalInsulin: false } }) },
            { name: 'earlier-file.analysis.log', order: 0, content: stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp, action: 'add', entityId: 'bolus-1', bolus: { timestamp, amount: 0.5, deliveryType: 'smb', isBasalInsulin: false } }) },
        ]);

        expect(parsed.canonicalEvents.map((event) => event.provenance.sourceName)).toEqual([
            'earlier-file.analysis.log',
            'later-file.analysis.log',
        ]);
    });

    it('creates deterministic source ordering from filenames before parsing', async () => {
        const importedSources = await createImportedAnalysisSources([
            { name: 'b.analysis.log', async text() { return stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp: 2, action: 'add', entityId: 'bolus-2', bolus: { timestamp: 2, amount: 0.2, deliveryType: 'smb', isBasalInsulin: false } }); } },
            { name: 'a.analysis.log', async text() { return stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp: 1, action: 'add', entityId: 'bolus-1', bolus: { timestamp: 1, amount: 0.1, deliveryType: 'smb', isBasalInsulin: false } }); } },
        ]);

        expect(importedSources.map((source) => ({ name: source.name, order: source.order }))).toEqual([
            { name: 'a.analysis.log', order: 0 },
            { name: 'b.analysis.log', order: 1 },
        ]);
    });

    it('orders dated filenames lexically before parsing', async () => {
        const importedSources = await createImportedAnalysisSources([
            { name: '2026-03-16.10.analysis.log', async text() { return stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp: 10, action: 'add', entityId: 'bolus-10', bolus: { timestamp: 10, amount: 0.2, deliveryType: 'smb', isBasalInsulin: false } }); } },
            { name: '2026-03-16.02.analysis.log', async text() { return stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp: 2, action: 'add', entityId: 'bolus-02', bolus: { timestamp: 2, amount: 0.1, deliveryType: 'smb', isBasalInsulin: false } }); } },
        ]);

        expect(importedSources.map((source) => source.name)).toEqual([
            '2026-03-16.02.analysis.log',
            '2026-03-16.10.analysis.log',
        ]);
    });

    it('parses the newest dated directory fixture with the same replay timeline as the flat source log', () => {
        const importedSources = [
            { name: '2026-03-16.00.analysis.log', order: 0, content: newestDirectoryFixturePart0 },
            { name: '2026-03-16.01.analysis.log', order: 1, content: newestDirectoryFixturePart1 },
        ];
        const directoryParsed = parseAnalysisImport(importedSources);
        const sourceParsed = parseLog(analysisV3Log);

        expect(importedSources.map((source) => source.name)).toEqual([
            '2026-03-16.00.analysis.log',
            '2026-03-16.01.analysis.log',
        ]);
        expect({
            frameTimestamps: directoryParsed.frames.map((frame) => frame.timestamp),
            stepTimes: directoryParsed.steps.map((step) => step.currentTime),
            loopEvents: directoryParsed.loopEvents.map((event) => ({
                kind: event.kind,
                lifecycle: event.lifecycle,
                timestamp: event.timestamp,
                entityId: 'entityId' in event ? event.entityId : undefined,
                targetEntityId: 'targetEntityId' in event ? event.targetEntityId : undefined,
            })),
            fixedEvents: directoryParsed.fixedEvents.map((event) => ({ kind: event.kind, action: event.action, entityId: event.entityId, targetEntityId: event.targetEntityId })),
            glucoseEvents: directoryParsed.glucoseEvents.map((event) => ({ action: event.action, entityId: event.entityId, targetEntityId: event.targetEntityId })),
            pumpEnactEvents: directoryParsed.pumpEnactEvents.map((event) => ({ commandType: event.commandType, status: event.status, timestamp: event.timestamp })),
            checkpointTimestamps: directoryParsed.checkpointSeeds.map((seed) => seed.timestamp),
            fidelitySummary: directoryParsed.fidelitySummary,
            runtimeMode: directoryParsed.replayRuntime.mode,
            runtimeCodes: directoryParsed.replayRuntime.unsupportedReasons.map((reason) => reason.code),
            diagnosticCodes: directoryParsed.diagnostics.map((diagnostic) => diagnostic.code),
        }).toEqual({
            frameTimestamps: sourceParsed.frames.map((frame) => frame.timestamp),
            stepTimes: sourceParsed.steps.map((step) => step.currentTime),
            loopEvents: sourceParsed.loopEvents.map((event) => ({
                kind: event.kind,
                lifecycle: event.lifecycle,
                timestamp: event.timestamp,
                entityId: 'entityId' in event ? event.entityId : undefined,
                targetEntityId: 'targetEntityId' in event ? event.targetEntityId : undefined,
            })),
            fixedEvents: sourceParsed.fixedEvents.map((event) => ({ kind: event.kind, action: event.action, entityId: event.entityId, targetEntityId: event.targetEntityId })),
            glucoseEvents: sourceParsed.glucoseEvents.map((event) => ({ action: event.action, entityId: event.entityId, targetEntityId: event.targetEntityId })),
            pumpEnactEvents: sourceParsed.pumpEnactEvents.map((event) => ({ commandType: event.commandType, status: event.status, timestamp: event.timestamp })),
            checkpointTimestamps: sourceParsed.checkpointSeeds.map((seed) => seed.timestamp),
            fidelitySummary: sourceParsed.fidelitySummary,
            runtimeMode: sourceParsed.replayRuntime.mode,
            runtimeCodes: sourceParsed.replayRuntime.unsupportedReasons.map((reason) => reason.code),
            diagnosticCodes: sourceParsed.diagnostics.map((diagnostic) => diagnostic.code),
        });
    });

    it('dedupes identical rollover events across files while keeping earlier provenance', () => {
        const timestamp = Date.parse('2024-03-09T16:00:00.000Z');
        const duplicatedRecord = { schemaVersion: 3, event: 'treatment.bolus' as const, timestamp, action: 'add' as const, entityId: 'bolus-1', bolus: { timestamp, amount: 0.5, deliveryType: 'smb', isBasalInsulin: false } };
        const parsed = parseAnalysisImport([
            { name: 'a.analysis.log', order: 0, content: stringifyRecords(duplicatedRecord) },
            { name: 'b.analysis.log', order: 1, content: stringifyRecords(duplicatedRecord) },
        ]);

        expect(parsed.canonicalEvents.map((event) => event.dedupeStatus)).toEqual(['kept', 'duplicate']);
    });

    it('dedupes fixed events by stable entity identity across rollover overlap', () => {
        const timestamp = Date.parse('2024-03-09T16:00:00.000Z');
        const duplicatedRecord = {
            schemaVersion: 3,
            event: 'treatment.carbs' as const,
            timestamp,
            action: 'add' as const,
            entityId: 'carbs-1',
            carbs: { time: timestamp, carbs: 24, absorptionTime: 180 },
        };
        const parsed = parseAnalysisImport([
            { name: 'a.analysis.log', order: 0, content: stringifyRecords(buildMinimalSeedRecord(timestamp - 60_000, 'seed-a'), duplicatedRecord) },
            { name: 'b.analysis.log', order: 1, content: stringifyRecords(duplicatedRecord) },
        ]);

        expect(parsed.fixedEvents).toHaveLength(1);
        expect(parsed.fixedEvents[0]).toMatchObject({ kind: 'carbs', entityId: 'carbs-1', carbs: 24 });
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'concatenated_overlap_deduped')).toBe(true);
    });

    it('keeps identity-targeted invalidations as canonical events across overlap', () => {
        const timestamp = Date.parse('2024-03-09T16:00:00.000Z');
        const addRecord = {
            schemaVersion: 3,
            event: 'glucose.sample' as const,
            timestamp,
            action: 'add' as const,
            entityId: 'glucose-1',
            glucoseSample: { time: timestamp, glucose: 140 },
        };
        const invalidateRecord = {
            schemaVersion: 3,
            event: 'glucose.sample' as const,
            timestamp: timestamp + 60_000,
            action: 'invalidate' as const,
            entityId: 'glucose-1-invalidated',
            targetEntityId: 'glucose-1',
            glucoseSample: { time: timestamp, glucose: 140 },
        };
        const parsed = parseAnalysisImport([
            { name: 'a.analysis.log', order: 0, content: stringifyRecords(buildMinimalSeedRecord(timestamp - 60_000, 'seed-a'), addRecord, invalidateRecord) },
            { name: 'b.analysis.log', order: 1, content: stringifyRecords(addRecord, invalidateRecord) },
        ]);

        expect(parsed.glucoseEvents).toHaveLength(2);
        expect(parsed.glucoseEvents.map((event) => [event.action, event.entityId, event.targetEntityId])).toEqual([
            ['add', 'glucose-1', undefined],
            ['invalidate', 'glucose-1-invalidated', 'glucose-1'],
        ]);
        expect(parsed.diagnostics.filter((diagnostic) => diagnostic.code === 'concatenated_overlap_deduped')).toHaveLength(2);
    });

    it('surfaces contradictory overlap conflicts when stable identities disagree on payload', () => {
        const timestamp = Date.parse('2024-03-09T16:00:00.000Z');
        const firstRecord = {
            schemaVersion: 3,
            event: 'treatment.carbs' as const,
            timestamp,
            action: 'update' as const,
            entityId: 'carbs-1',
            carbs: { time: timestamp, carbs: 24, absorptionTime: 180 },
        };
        const conflictingRecord = {
            ...firstRecord,
            carbs: { time: timestamp, carbs: 42, absorptionTime: 180 },
        };
        const parsed = parseAnalysisImport([
            { name: 'a.analysis.log', order: 0, content: stringifyRecords(buildMinimalSeedRecord(timestamp - 60_000, 'seed-a'), firstRecord) },
            { name: 'b.analysis.log', order: 1, content: stringifyRecords(conflictingRecord) },
        ]);

        expect(parsed.fixedEvents).toHaveLength(2);
        expect(parsed.fixedEvents.map((event) => event.kind)).toEqual(['carbs', 'carbs']);
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'concatenated_overlap_conflict')).toBe(true);
    });

    it('does not treat overlapping pump enact temp basal and bolus results as conflicting when only determine basal identity overlaps', () => {
        const timestamp = 1773704093257;
        const determineBasalEntityId = 'db:synthetic:timestamp=1773704093257;algorithm=AUTO_ISF';
        const tempBasalRecord = {
            schemaVersion: 3,
            event: 'pump.enact' as const,
            timestamp,
            action: 'result' as const,
            entityId: 'pump-enact-temp-basal',
            targetEntityId: determineBasalEntityId,
            pumpEnact: {
                commandType: 'temp_basal',
                status: 'success' as const,
                enacted: { rate: 0.9, durationMinutes: 30, isPercent: false },
                requested: { rate: 0.9, durationMinutes: 30 },
            },
        };
        const bolusRecord = {
            schemaVersion: 3,
            event: 'pump.enact' as const,
            timestamp,
            action: 'result' as const,
            entityId: 'pump-enact-bolus',
            targetEntityId: determineBasalEntityId,
            pumpEnact: {
                commandType: 'bolus',
                status: 'success' as const,
                enacted: { rate: -1, durationMinutes: -1, units: 2.5, isPercent: false },
                requested: { units: 2.5 },
            },
        };

        const parsed = parseAnalysisImport([
            { name: 'a.analysis.log', order: 0, content: stringifyRecords(buildMinimalSeedRecord(timestamp - 60_000, 'seed-a'), tempBasalRecord) },
            { name: 'b.analysis.log', order: 1, content: stringifyRecords(bolusRecord) },
        ]);

        expect(parsed.pumpEnactEvents).toHaveLength(2);
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'concatenated_overlap_conflict')).toBe(false);
    });

    it('downgrades later ranges when replay.seed continuity metadata marks a real gap', () => {
        const parsed = parseLog(stringifyRecords(
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000000000, replaySeed: { source: 'seed-a', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] }, insulin: { history: [], history24: [], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: {} } },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710003600000, replaySeed: { source: 'seed-b', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'data_gap', hadPriorGap: true }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710003600000, glucoseStatus: { glucose: 150, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710003600000 }, history: [] }, insulin: { history: [], history24: [], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: {} } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710003900000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify(parseLog(determineOnlyLog).frames[0].input)), result: {} },
        ));

        expect(parsed.supportedRanges.some((range) => range.mode === 'validation_only_unsupported')).toBe(true);
        expect(parsed.supportedRanges.some((range) => range.reasons.some((reason) => reason.code === 'continuity_conflict'))).toBe(true);
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('continuity_conflict');
    });

    it('warns when later source timestamps conflict with source order', () => {
        const parsed = parseAnalysisImport([
            { name: 'a.analysis.log', order: 0, content: stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp: 200, action: 'add', entityId: 'bolus-1', bolus: { timestamp: 200, amount: 0.5, deliveryType: 'smb', isBasalInsulin: false } }) },
            { name: 'b.analysis.log', order: 1, content: stringifyRecords({ schemaVersion: 3, event: 'treatment.bolus', timestamp: 100, action: 'add', entityId: 'bolus-2', bolus: { timestamp: 100, amount: 0.6, deliveryType: 'smb', isBasalInsulin: false } }) },
        ]);

        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'source_order_timestamp_conflict')).toBe(true);
    });

    it('extends logical ranges across non-frame v3 event families', () => {
        const timestamp = Date.parse('2024-03-09T16:00:00.000Z');
        const parsed = parseAnalysisImport([
            {
                name: 'events-only.analysis.log',
                order: 0,
                content: stringifyRecords(
                    { schemaVersion: 3, event: 'replay.seed', timestamp, replaySeed: { source: 'seed', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: timestamp, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: timestamp }, history: [] }, insulin: { history: [], history24: [], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: {} } },
                    { schemaVersion: 3, event: 'glucose.sample', timestamp: timestamp + 30_000, action: 'add', entityId: 'g1', glucoseSample: { time: timestamp + 30_000, glucose: 141 } },
                ),
            },
        ]);

        expect(parsed.logicalRanges[0]?.startTime).toBe(timestamp);
        expect(parsed.logicalRanges[0]?.endTime).toBe(timestamp + 30_000);
    });

    it('rejects Android transitional v3 top-level event fields but surfaces alias details', () => {
        const parsed = parseLog([
            JSON.stringify(buildMinimalSeedRecord(1773669066460, 'android-seed')),
            JSON.stringify({
                schemaVersion: 3,
                event: 'treatment.bolus',
                timestamp: 1773669066460,
                entityId: 'bs:965',
                source: 'NSClient',
                bolus: {
                    id: 965,
                    amount: 0.1,
                    type: 'SMB',
                    isBasalInsulin: false,
                },
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'treatment.temp_basal',
                timestamp: 1773669721492,
                entityId: 'tb:2109',
                source: 'Pump',
                tempBasal: {
                    id: 2109,
                    rate: 0,
                    durationMinutes: 30,
                    type: 'NORMAL',
                    isAbsolute: true,
                },
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'glucose.sample',
                timestamp: 1773670170717,
                entityId: 'gv:31771',
                source: 'Xdrip',
                glucoseSample: {
                    glucose: 98,
                    noise: 0,
                    sampleSource: 'Unknown',
                },
            }),
        ].join('\n'));

        expect(parsed.loopEvents.some((event) => event.kind === 'bolus' && event.timestamp === 1773669066460)).toBe(false);
        expect(parsed.loopEvents.some((event) => event.kind === 'temp_basal' && event.timestamp === 1773669721492 && event.duration === 30)).toBe(false);
        expect(parsed.glucoseEvents.some((event) => event.timestamp === 1773670170717)).toBe(false);

        const bolusDiagnostic = parsed.diagnostics.find((diagnostic) => diagnostic.code === 'invalid_v3_top_level_bolus');
        const tempBasalDiagnostic = parsed.diagnostics.find((diagnostic) => diagnostic.code === 'invalid_v3_top_level_temp_basal');
        const glucoseDiagnostic = parsed.diagnostics.find((diagnostic) => diagnostic.code === 'invalid_v3_glucose_sample');

        expect(bolusDiagnostic?.message).toContain('androidTypeAlias="SMB"');
        expect(tempBasalDiagnostic?.message).toContain('durationMinutes=present as 30');
        expect(glucoseDiagnostic?.message).toContain('androidSampleSourceAlias="Unknown"');
    });

    it('adds field-level details for invalid transitional v3 records', () => {
        const parsed = parseLog([
            JSON.stringify(buildMinimalSeedRecord(1710000000000, 'detail-seed')),
            JSON.stringify({
                schemaVersion: 3,
                event: 'treatment.bolus',
                timestamp: Number.NaN,
                entityId: 'bolus-bad',
                bolus: {
                    amount: 'oops',
                    isBasalInsulin: false,
                },
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'treatment.temp_basal',
                timestamp: 1710000000000,
                entityId: 'temp-bad',
                tempBasal: {
                    rate: 1.2,
                    durationMinutes: 0,
                    isAbsolute: true,
                },
            }),
            JSON.stringify({
                schemaVersion: 3,
                event: 'glucose.sample',
                timestamp: 1710000000000,
                entityId: 'glucose-bad',
                glucoseSample: {
                    glucose: Number.NaN,
                },
            }),
        ].join('\n'));

        expect(parsed.diagnostics.find((diagnostic) => diagnostic.code === 'invalid_v3_top_level_bolus')?.message).toContain('Details:');
        expect(parsed.diagnostics.find((diagnostic) => diagnostic.code === 'invalid_v3_top_level_temp_basal')?.message).toContain('durationMinutes=');
        expect(parsed.diagnostics.find((diagnostic) => diagnostic.code === 'invalid_v3_glucose_sample')?.message).toContain('sampleTime=');
    });

    it('downgrades continuity when a large pre-checkpoint frame gap appears', () => {
        const firstFrame = parseLog(determineOnlyLog).frames[0];
        const parsed = parseLog(stringifyRecords(
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000000000, replaySeed: { source: 'seed-a', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000000000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify(firstFrame.input)), result: {} },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710001800000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...firstFrame.input, currentTime: 1710001800000, glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710001800000 } })), result: {} },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710003600000, replaySeed: { source: 'seed-b', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'manual_export' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710003600000, glucoseStatus: { glucose: 150, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710003600000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710003600000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710003900000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...firstFrame.input, currentTime: 1710003900000, glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710003900000 } })), result: {} },
        ));

        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'checkpoint_reason_requires_split')).toBe(true);
        expect(parsed.supportedRanges.some((range) => range.reasons.some((reason) => reason.message.includes('Frame gap')))).toBe(true);
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
    });

    it('splits by checkpoint time even when two seeds are in the same source', () => {
        const firstFrame = parseLog(determineOnlyLog).frames[0];
        const parsed = parseLog(stringifyRecords(
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000000000, replaySeed: { source: 'seed-a', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000000000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify(firstFrame.input)), result: {} },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710003600000, replaySeed: { source: 'seed-b', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'data_gap' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710003600000, glucoseStatus: { glucose: 150, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710003600000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710003600000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710003900000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...firstFrame.input, currentTime: 1710003900000, glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710003900000 } })), result: {} },
        ));

        expect(parsed.supportedRanges).toHaveLength(2);
        expect(parsed.supportedRanges[0]).toMatchObject({ startTime: 1710000000000, endTime: 1710003600000, mode: parsed.replayRuntime.mode });
        expect(parsed.supportedRanges[1]?.startTime).toBe(1710003600000);
        expect(parsed.supportedRanges[1]?.reasons.some((reason) => reason.code === 'continuity_conflict')).toBe(true);
    });

    it('supports multiple deterministic checkpoint-driven splits in one import', () => {
        const firstFrame = parseLog(determineOnlyLog).frames[0];
        const parsed = parseLog(stringifyRecords(
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000000000, replaySeed: { source: 'seed-a', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000000000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify(firstFrame.input)), result: {} },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710003600000, replaySeed: { source: 'seed-b', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'data_gap' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710003600000, glucoseStatus: { glucose: 150, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710003600000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710003600000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710003900000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...firstFrame.input, currentTime: 1710003900000, glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710003900000 } })), result: {} },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710007200000, replaySeed: { source: 'seed-c', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'pump_reconnect' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710007200000, glucoseStatus: { glucose: 155, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710007200000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710007200000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710007500000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...firstFrame.input, currentTime: 1710007500000, glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710007500000 } })), result: {} },
        ));

        expect(parsed.supportedRanges).toHaveLength(3);
        expect(parsed.supportedRanges.map((range) => [range.startTime, range.endTime])).toEqual([
            [1710000000000, 1710003600000],
            [1710003600000, 1710007200000],
            [1710007200000, 1710007500000],
        ]);
        expect(parsed.supportedRanges[1]?.reasons.some((reason) => reason.message.includes('data_gap'))).toBe(true);
        expect(parsed.supportedRanges[2]?.reasons.some((reason) => reason.message.includes('pump_reconnect'))).toBe(true);
    });

    it('preserves supported-range coverage from start to end without omissions', () => {
        const firstFrame = parseLog(determineOnlyLog).frames[0];
        const parsed = parseLog(stringifyRecords(
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000000000, replaySeed: { source: 'seed-a', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000000000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify(firstFrame.input)), result: {} },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710003600000, replaySeed: { source: 'seed-b', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'data_gap' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710003600000, glucoseStatus: { glucose: 150, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710003600000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710003600000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710003900000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...firstFrame.input, currentTime: 1710003900000, glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710003900000 } })), result: {} },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710007200000, replaySeed: { source: 'seed-c', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'pump_reconnect' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710007200000, glucoseStatus: { glucose: 155, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710007200000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710007200000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710007500000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...firstFrame.input, currentTime: 1710007500000, glucoseStatus: { ...firstFrame.input.glucoseStatus, date: 1710007500000 } })), result: {} },
        ));

        expect(parsed.supportedRanges[0]?.startTime).toBe(parsed.logicalRanges[0]?.startTime);
        expect(parsed.supportedRanges.at(-1)?.endTime).toBe(parsed.logicalRanges[0]?.endTime);
        for (let index = 1; index < parsed.supportedRanges.length; index += 1) {
            expect(parsed.supportedRanges[index - 1]?.endTime).toBe(parsed.supportedRanges[index]?.startTime);
        }
    });

    it('uses fixed non-loop events in continuity treatment/context gap checks', () => {
        const parsed = parseLog(stringifyRecords(
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000000000, replaySeed: { source: 'seed-a', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } } } },
            { schemaVersion: 3, event: 'treatment.carbs', timestamp: 1710000000000, action: 'add', entityId: 'carbs-1', carbs: { time: 1710000000000, carbs: 10 } },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710028800000, replaySeed: { source: 'seed-b', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'manual_export' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710028800000, glucoseStatus: { glucose: 150, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710028800000 }, history: [] }, insulin: { history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710028800000 } } } },
            { schemaVersion: 3, event: 'treatment.temp_target', timestamp: 1710029100000, action: 'start', entityId: 'target-1', tempTarget: { startTime: 1710029100000, targetBottom: 100, targetTop: 110 } },
        ));

        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'checkpoint_reason_requires_split')).toBe(true);
        expect(parsed.supportedRanges.some((range) => range.reasons.some((reason) => reason.message.includes('Treatment/context gap')))).toBe(true);
    });

    it('uses the earliest v3 seed as stitched bootstrap across rollover-only boundaries', () => {
        const parsed = parseLog(stringifyRecords(
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000000000, replaySeed: { source: 'seed-a', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] }, insulin: { history: [], history24: [], currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: {} } },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000300000, replaySeed: { source: 'seed-b', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'partial', tempTargets: 'partial', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'manual_export' }, profile: { basalprofile: [{ minutes: 0, rate: 1.1 }], current_basal: 1.1, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100 } }, glucose: { atTime: 1710000300000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000300000 }, history: [] }, insulin: { history: [], history24: [], currentTemp: { temp: 'absolute', duration: 0, rate: 1.1, minutesrunning: 0 } }, meals: {}, tempTargets: {}, runningMode: {} } },
        ));

        expect(parsed.bootstrapSeed?.source).toBe('seed-a');
        expect(parsed.bootstrapSeed?.payload.insulin.currentTemp?.rate).toBe(0.9);
        expect(parsed.bootstrapSeed?.payload.profile.basalprofile).toHaveLength(1);
        expect(parsed.checkpointSeeds).toHaveLength(1);
        expect(parsed.checkpointSeeds[0]?.source).toBe('seed-b');
        expect(parsed).not.toHaveProperty('replaySeed');
    });

    it('records semantic checkpoint conflicts and downgrades later ranges conservatively', () => {
        const parsed = parseLog(stringifyRecords(
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000000000, replaySeed: { source: 'seed-a', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'export_start' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } }, glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] }, insulin: { history: [{ kind: 'temp_basal', timestamp: new Date(1709999700000).toISOString(), rate: 1.2, duration: 30 }], history24: [{ kind: 'temp_basal', timestamp: new Date(1709999700000).toISOString(), rate: 1.2, duration: 30 }], currentTemp: { temp: 'absolute', duration: 25, rate: 1.2, minutesrunning: 5 } }, meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] }, tempTargets: { history: [] }, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } } } },
            { schemaVersion: 3, event: 'replay.seed', timestamp: 1710000600000, replaySeed: { source: 'seed-b', coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' }, continuity: { reason: 'manual_export' }, profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } }, glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] }, insulin: { history: [{ kind: 'temp_basal', timestamp: new Date(1709999700000).toISOString(), rate: 1.2, duration: 30 }], history24: [{ kind: 'temp_basal', timestamp: new Date(1709999700000).toISOString(), rate: 1.2, duration: 30 }], currentTemp: { temp: 'absolute', duration: 10, rate: 0.4, minutesrunning: 20 } }, meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] }, tempTargets: { history: [] }, runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } } } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000600000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...parseLog(determineOnlyLog).frames[0].input, currentTime: 1710000600000, glucoseStatus: { ...parseLog(determineOnlyLog).frames[0].input.glucoseStatus, date: 1710000600000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 10, rate: 1.2, minutesrunning: 20 } })), result: {} },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000900000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...parseLog(determineOnlyLog).frames[0].input, currentTime: 1710000900000, glucoseStatus: { ...parseLog(determineOnlyLog).frames[0].input.glucoseStatus, date: 1710000900000, glucose: 150 }, currentTemp: { temp: 'absolute', duration: 5, rate: 1.2, minutesrunning: 25 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).toContain('checkpoint_temp_conflict');
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'checkpoint_temp_conflict')).toBe(true);
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('continuity_conflict');
    });

    it('downgrades checkpoints with active extended bolus state conservatively', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const parsed = parseLog(stringifyRecords(
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'missing',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'complete',
                        tempTargets: 'complete',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 },
                        activeExtendedBolus: { startTime: 1710000000000, duration: 60, remainingDuration: 60, amount: 1.2, deliveredSoFar: 0, isEmulatingTempBasal: false },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            },
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: 1710000300000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: 1710000300000, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: 1710000300000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: 1710000300000, rate: 1.2, duration: 60, isAbsolute: true } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'complete',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'complete',
                        tempTargets: 'complete',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 },
                        activeExtendedBolus: { startTime: 1710000540000, duration: 60, remainingDuration: 54, amount: 1.2, deliveredSoFar: 0.12, isEmulatingTempBasal: false },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 1710000300000, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            },
            {
                schemaVersion: 3,
                event: 'aps.determine_basal',
                timestamp: 1710000600000,
                algorithm: 'AUTO_ISF',
                inputs: JSON.parse(JSON.stringify({
                    ...frameInput,
                    currentTime: 1710000600000,
                    glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000600000, glucose: 145 },
                    currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 },
                })),
                result: {},
            },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.comparedKinds).toContain('extended_bolus');
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).toContain('checkpoint_extended_bolus_conflict');
        expect(parsed.diagnostics.some((diagnostic) => diagnostic.code === 'checkpoint_extended_bolus_conflict')).toBe(true);
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('continuity_conflict');
    });

    it('keeps explicit checkpoint active extended bolus conflicts even after an earlier matching stop event', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const activeExtendedBolus = {
            entityId: 'eb-1',
            startTime: 1710000000000,
            duration: 60,
            remainingDuration: 45,
            amount: 1.2,
            deliveredSoFar: 0.3,
            isEmulatingTempBasal: false,
        };
        const parsed = parseLog(stringifyRecords(
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: {
                        insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'complete', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 },
                        activeExtendedBolus,
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            },
            { schemaVersion: 3, event: 'treatment.extended_bolus', timestamp: 1710000300000, action: 'stop', entityId: 'eb-1', extendedBolus: { startTime: 1710000000000, amount: 1.2, duration: 60, isEmulatingTempBasal: false } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: {
                        insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'complete', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 },
                        activeExtendedBolus,
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000600000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: 1710000600000, glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000600000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).toContain('checkpoint_extended_bolus_conflict');
    });

    it('uses extended bolus stop record time rather than start time for omission suppression', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const activeExtendedBolus = {
            entityId: 'eb-stop-time',
            startTime: 1710000000000,
            duration: 120,
            remainingDuration: 90,
            amount: 1.2,
            deliveredSoFar: 0.3,
            isEmulatingTempBasal: false,
        };
        const parsed = parseLog(stringifyRecords(
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'complete', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 0 },
                        activeExtendedBolus,
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            },
            { schemaVersion: 3, event: 'treatment.extended_bolus', timestamp: 1710000300000, action: 'stop', entityId: 'eb-stop-time', extendedBolus: { startTime: 1710000000000, amount: 1.2, duration: 120, isEmulatingTempBasal: false } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000200000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000200000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000200000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 20 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000200000 } },
                },
            },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000200000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: 1710000200000, glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000200000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 20 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).toContain('checkpoint_extended_bolus_conflict');
    });

    it('keeps checkpoint validation loop history even when runtime exact mode is downgraded for unsupported families', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const parsed = parseLog(stringifyRecords(
            buildMinimalSeedRecord(1710000000000, 'seed-a'),
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: 1710000300000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: 1710000300000, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: 1710000300000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: 1710000300000, rate: 1.2, duration: 60, isAbsolute: true } },
            { schemaVersion: 3, event: 'treatment.extended_bolus', timestamp: 1710000450000, action: 'start', entityId: 'eb-unsupported', extendedBolus: { startTime: 1710000450000, amount: 0.8, duration: 30, isEmulatingTempBasal: false } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 10, rate: 0.4, minutesrunning: 20 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 1710000300000, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000600000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: 1710000600000, glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000600000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 10, rate: 1.2, minutesrunning: 20 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).toContain('checkpoint_temp_conflict');
    });

    it('canonicalizes checkpoint currentTemp before semantic comparison', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const parsed = parseLog(stringifyRecords(
            buildMinimalSeedRecord(1710000000000, 'seed-a'),
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: 1710000300000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: 1710000300000, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: 1710000300000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: 1710000300000, rate: 0.9, duration: 30, isAbsolute: true } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 0, rate: 0, minutesrunning: 0 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 1710000300000, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000600000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: 1710000600000, glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000600000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).not.toContain('checkpoint_temp_conflict');
    });

    it('excludes cancelled and invalidated bolus/temp-basal loop events from checkpoint snapshot semantics', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const startTimestamp = 1710000000000;
        const dosingTimestamp = startTimestamp + 30_000;
        const checkpointTimestamp = startTimestamp + 60_000;

        const parsed = parseLog(stringifyRecords(
            buildMinimalSeedRecord(startTimestamp, 'seed-a'),
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: dosingTimestamp + 1, action: 'invalidate', entityId: 'bolus-1-invalidated', targetEntityId: 'bolus-1', bolus: { timestamp: dosingTimestamp, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: dosingTimestamp + 1, action: 'cancel', entityId: 'temp-1-cancel', targetEntityId: 'temp-1', tempBasal: { startTime: dosingTimestamp, rate: 1.3, duration: 30, isAbsolute: true } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: checkpointTimestamp,
                replaySeed: {
                    ...buildMinimalSeedRecord(checkpointTimestamp, 'seed-b').replaySeed,
                    continuity: { reason: 'manual_export' },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(startTimestamp - 300_000).toISOString(), created_at: new Date(startTimestamp - 300_000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(startTimestamp - 300_000).toISOString(), created_at: new Date(startTimestamp - 300_000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 },
                    },
                },
            },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: checkpointTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: checkpointTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: checkpointTimestamp, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.loopEvents.filter((event) => event.kind === 'bolus' || event.kind === 'temp_basal').map((event) => event.lifecycle)).toEqual(['invalidated', 'cancelled']);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).not.toContain('checkpoint_temp_conflict');
    });

    it('downgrades omitted checkpoint active extended bolus conservatively when bootstrap started with one', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const parsed = parseLog(stringifyRecords(
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'complete',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'complete',
                        tempTargets: 'complete',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 0 },
                        activeExtendedBolus: { startTime: 1710000000000, duration: 60, remainingDuration: 45, amount: 1.2, deliveredSoFar: 0.3, isEmulatingTempBasal: false },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            },
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: 1710000300000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: 1710000300000, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: 1710000300000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: 1710000300000, rate: 1.2, duration: 60, isAbsolute: true } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'missing',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'complete',
                        tempTargets: 'complete',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 1710000300000, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000600000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: 1710000600000, glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000600000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).toContain('checkpoint_extended_bolus_conflict');
        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('continuity_conflict');
    });

    it('does not conflict on omitted checkpoint active extended bolus after a matching stop event ended it earlier', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const activeExtendedBolus = {
            entityId: 'eb-1',
            startTime: 1710000000000,
            duration: 60,
            remainingDuration: 45,
            amount: 1.2,
            deliveredSoFar: 0.3,
            isEmulatingTempBasal: false,
        };
        const parsed = parseLog(stringifyRecords(
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'complete',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'complete',
                        tempTargets: 'complete',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 0 },
                        activeExtendedBolus,
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            },
            { schemaVersion: 3, event: 'treatment.extended_bolus', timestamp: 1710000300000, action: 'stop', entityId: 'eb-1', extendedBolus: { startTime: 1710000000000, amount: 1.2, duration: 60, isEmulatingTempBasal: false } },
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: 1710000300000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: 1710000300000, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: 1710000300000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: 1710000300000, rate: 1.2, duration: 60, isAbsolute: true } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'missing',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'complete',
                        tempTargets: 'complete',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 1710000300000, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            },
            { schemaVersion: 3, event: 'treatment.extended_bolus', timestamp: 1710000600000, action: 'stop', entityId: 'eb-1', extendedBolus: { startTime: 1710000000000, amount: 1.2, duration: 60, isEmulatingTempBasal: false } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000600000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: 1710000600000, glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000600000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).not.toContain('checkpoint_extended_bolus_conflict');
    });

    it('does not conflict on omitted checkpoint active extended bolus when a matching stop targets the bootstrap entity', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const activeExtendedBolus = {
            entityId: 'eb-1',
            startTime: 1710000000000,
            duration: 60,
            remainingDuration: 45,
            amount: 1.2,
            deliveredSoFar: 0.3,
            isEmulatingTempBasal: false,
        };
        const parsed = parseLog(stringifyRecords(
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'complete', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 0 },
                        activeExtendedBolus,
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            },
            { schemaVersion: 3, event: 'treatment.extended_bolus', timestamp: 1710000300000, action: 'stop', entityId: 'eb-1-stop', targetEntityId: 'eb-1', extendedBolus: { startTime: 1710000000000, amount: 1.2, duration: 60, isEmulatingTempBasal: false } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 1710000300000, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000600000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: 1710000600000, glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000600000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).not.toContain('checkpoint_extended_bolus_conflict');
    });

    it('does not suppress omitted checkpoint active extended bolus when bootstrap id is missing and an unrelated stop also lacks ids', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const activeExtendedBolus = {
            startTime: 1710000000000,
            duration: 60,
            remainingDuration: 45,
            amount: 1.2,
            deliveredSoFar: 0.3,
            isEmulatingTempBasal: false,
        };
        const parsed = parseLog(stringifyRecords(
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'complete', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 0 },
                        activeExtendedBolus,
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            },
            { schemaVersion: 3, event: 'treatment.extended_bolus', timestamp: 1710000300000, action: 'stop', entityId: 'eb-other-stop', extendedBolus: { startTime: 1710000000000, amount: 1.2, duration: 60, isEmulatingTempBasal: false } },
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000600000,
                replaySeed: {
                    source: 'seed-b',
                    coverage: { insulinHistory: 'complete', insulinHistory24h: 'complete', currentTemp: 'complete', extendedBolus: 'missing', basalProfile: 'complete', glucoseHistory: 'complete', mealState: 'complete', tempTargets: 'complete', runningMode: 'complete', sensitivityState: 'missing', activityState: 'missing', pumpEnactment: 'missing' },
                    continuity: { reason: 'manual_export' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000600000, glucoseStatus: { glucose: 145, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000600000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000600000 } },
                },
            },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: 1710000600000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: 1710000600000, glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000600000, glucose: 145 }, currentTemp: { temp: 'absolute', duration: 30, rate: 1.2, minutesrunning: 30 } })), result: {} },
        ));

        expect(parsed.checkpointValidations).toHaveLength(1);
        expect(parsed.checkpointValidations[0]?.conflictDiagnostics.map((diagnostic) => diagnostic.code)).toContain('checkpoint_extended_bolus_conflict');
    });

    it('treats same-shape invalidate without target linkage as seed_event_conflict when it best-matches the seeded treatment', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const overlapTime = seedTimestamp - 300_000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-a');

        seedRecord.replaySeed.insulin.history = [{
            kind: 'bolus',
            timestamp: new Date(overlapTime).toISOString(),
            created_at: new Date(overlapTime).toISOString(),
            amount: 1,
        }] as typeof seedRecord.replaySeed.insulin.history;
        seedRecord.replaySeed.insulin.history24 = [{
            kind: 'bolus',
            timestamp: new Date(overlapTime).toISOString(),
            created_at: new Date(overlapTime).toISOString(),
            amount: 1,
        }] as typeof seedRecord.replaySeed.insulin.history24;

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: overlapTime, action: 'invalidate', entityId: 'bolus-invalidated-record', bolus: { timestamp: overlapTime, amount: 1, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('validation_only_unsupported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).toContain('seed_event_conflict');
    });

    it('preserves entity and emulation-distinct extended boluses when runtime merges history', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const seedTimestamp = 1710000000000;
        const seedRecord = buildMinimalSeedRecord(seedTimestamp, 'seed-runtime-merge-extended');

        seedRecord.replaySeed.coverage.extendedBolus = 'complete';
        seedRecord.replaySeed.insulin.history24 = [{ kind: 'extended_bolus', entityId: 'eb-24', timestamp: new Date(seedTimestamp - 300_000).toISOString(), amount: 1.2, duration: 60, isEmulatingTempBasal: true }] as unknown as typeof seedRecord.replaySeed.insulin.history24;
        (seedRecord.replaySeed.insulin as typeof seedRecord.replaySeed.insulin & {
            activeExtendedBolus?: {
                entityId?: string;
                startTime: number;
                duration: number;
                remainingDuration: number;
                amount: number;
                deliveredSoFar: number;
                isEmulatingTempBasal: boolean;
            };
        }).activeExtendedBolus = {
            entityId: 'eb-active',
            startTime: seedTimestamp,
            duration: 60,
            remainingDuration: 60,
            amount: 1.2,
            deliveredSoFar: 0,
            isEmulatingTempBasal: false,
        };

        const parsed = parseLog(stringifyRecords(
            seedRecord,
            { schemaVersion: 3, event: 'treatment.bolus', timestamp: seedTimestamp + 60_000, action: 'add', entityId: 'bolus-1', bolus: { timestamp: seedTimestamp + 60_000, amount: 0.4, deliveryType: 'normal', isBasalInsulin: false } },
            { schemaVersion: 3, event: 'treatment.temp_basal', timestamp: seedTimestamp + 120_000, action: 'start', entityId: 'temp-1', tempBasal: { startTime: seedTimestamp + 120_000, rate: 0.9, duration: 30, isAbsolute: true } },
            { schemaVersion: 3, event: 'aps.determine_basal', timestamp: seedTimestamp + 180_000, algorithm: 'AUTO_ISF', inputs: JSON.parse(JSON.stringify({ ...frameInput, currentTime: seedTimestamp + 180_000, glucoseStatus: { ...frameInput.glucoseStatus, date: seedTimestamp + 180_000, glucose: 140 } })), result: {} },
        ));

        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        if (parsed.replayRuntime.mode !== 'exact_replay_supported') {
            throw new Error('expected exact replay support');
        }

        expect(parsed.replayRuntime.contract.seed.insulin.history24.filter((item) => 'kind' in item && item.kind === 'extended_bolus')).toHaveLength(2);
    });

        it('converts active extended bolus state to history entry rather than blocking runtime replay', () => {
        const frameInput = parseLog(determineOnlyLog).frames[0].input;
        const parsed = parseLog(stringifyRecords(
            {
                schemaVersion: 3,
                event: 'replay.seed',
                timestamp: 1710000000000,
                replaySeed: {
                    source: 'seed-a',
                    coverage: {
                        insulinHistory: 'complete',
                        insulinHistory24h: 'complete',
                        currentTemp: 'complete',
                        extendedBolus: 'complete',
                        basalProfile: 'complete',
                        glucoseHistory: 'complete',
                        mealState: 'complete',
                        tempTargets: 'complete',
                        runningMode: 'complete',
                        sensitivityState: 'missing',
                        activityState: 'missing',
                        pumpEnactment: 'missing',
                    },
                    continuity: { reason: 'export_start' },
                    profile: { basalprofile: [{ minutes: 0, rate: 0.9 }], current_basal: 0.9, target_bg: 100, min_bg: 90, max_bg: 110, sens: 45, carb_ratio: 9, dia: 9, profile: { target_bg: 100, sens: 45 } },
                    glucose: { atTime: 1710000000000, glucoseStatus: { glucose: 140, noise: 0, delta: 1, short_avgdelta: 1, long_avgdelta: 1, date: 1710000000000 }, history: [] },
                    insulin: {
                        history: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        history24: [{ kind: 'bolus', timestamp: new Date(1709999700000).toISOString(), created_at: new Date(1709999700000).toISOString(), amount: 1 }],
                        currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 },
                        activeExtendedBolus: { startTime: 1710000000000, duration: 60, remainingDuration: 45, amount: 1.2, deliveredSoFar: 0.3, isEmulatingTempBasal: false },
                    },
                    meals: { carbs: 0, mealCOB: 0, lastCarbTime: 0, lastBolusTime: 0, entries: [] },
                    tempTargets: { history: [] },
                    runningMode: { active: { mode: 'CLOSED_LOOP', startTime: 1710000000000 } },
                },
            },
            {
                schemaVersion: 3,
                event: 'aps.determine_basal',
                timestamp: 1710000000000,
                algorithm: 'AUTO_ISF',
                inputs: JSON.parse(JSON.stringify({
                    ...frameInput,
                    currentTime: 1710000000000,
                    glucoseStatus: { ...frameInput.glucoseStatus, date: 1710000000000, glucose: 140 },
                    currentTemp: { temp: 'absolute', duration: 0, rate: 0.9, minutesrunning: 0 },
                })),
                result: {},
            },
        ));

        expect(parsed.bootstrapSeed?.payload.insulin.activeExtendedBolus).toBeDefined();
        expect(parsed.replayRuntime.mode).toBe('exact_replay_supported');
        expect(parsed.replayRuntime.unsupportedReasons.map((reason) => reason.code)).not.toContain('unsupported_seed_active_extended_bolus');
        expect(parsed.replayRuntime.unsupportedReasons).toEqual([]);
    });

    it('normalizes legacy saved logs with only rawContent into one source', () => {
        const normalized = normalizeSavedLogEntry({ name: 'legacy.log', content: '{}', rawContent: determineOnlyLog });

        expect(normalized.sources).toEqual([{ name: 'legacy.log', order: 0, content: determineOnlyLog }]);
        expect(normalized.rawContent).toBe(determineOnlyLog);
    });
});
