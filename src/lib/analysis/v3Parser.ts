import { canonicalizeSeededCurrentTemp } from '../replayHistory';
import type {
    AnalysisRecordV3,
    ReplayCanonicalEvent,
    ReplayHistoryItem,
    ReplayInsulinHistoryBolusEntryV3,
    ReplayInsulinHistoryEntryV3,
    ReplayInsulinHistoryTempBasalEntryV3,
    ReplayCanonicalCarbsEvent,
    ReplayCanonicalEffectiveProfileSwitchEvent,
    ReplayCanonicalExtendedBolusEvent,
    ReplayCanonicalGlucoseEvent,
    ReplayCanonicalProfileSwitchEvent,
    ReplayCanonicalPumpEnactEvent,
    ReplayCanonicalRunningModeEvent,
    ReplayCanonicalTempTargetEvent,
    ReplaySeedCheckpoint,
} from '../types';
import {
    createCanonicalBolusEvent,
    createCanonicalTempBasalEvent,
    createProvenance,
    normalizeDetermineBasalData,
    normalizeDetermineBasalOutcome,
    normalizeTimestamp,
    pushDiagnostic,
    type AnalysisParseAccumulator,
    type ParseContext,
    type RecordLocation,
} from './shared';

function lifecycleFromAction(action: string): 'active' | 'cancelled' | 'invalidated' {
    if (action === 'cancel' || action === 'stop') {
        return 'cancelled';
    }

    if (action === 'invalidate') {
        return 'invalidated';
    }

    return 'active';
}

function makeIso(timestamp: number): string {
    return new Date(timestamp).toISOString();
}

/**
 * Rich invalid-event diagnostics make Android/emulator schema drift obvious
 * without needing to reproduce the import in a debugger.
 */
function describeValue(value: unknown): string {
    if (value === undefined) {
        return 'undefined';
    }
    if (value === null) {
        return 'null';
    }
    if (typeof value === 'string') {
        return JSON.stringify(value);
    }
    if (typeof value === 'number' || typeof value === 'boolean') {
        return String(value);
    }

    try {
        return JSON.stringify(value);
    } catch {
        return String(value);
    }
}

function describeTimestampIssue(value: unknown): string {
    const normalized = typeof value === 'number' || typeof value === 'string'
        ? normalizeTimestamp(value)
        : undefined;
    if (normalized !== undefined) {
        return `present as ${describeValue(value)} -> ${normalized}`;
    }
    return `invalid (${describeValue(value)})`;
}

function describeFiniteNumberIssue(value: unknown): string {
    return Number.isFinite(value) ? `present as ${describeValue(value)}` : `invalid (${describeValue(value)})`;
}

function buildInvalidV3DiagnosticMessage(baseMessage: string, details: Record<string, string>): string {
    const renderedDetails = Object.entries(details)
        .map(([key, value]) => `${key}=${value}`)
        .join('; ');
    return `${baseMessage} Details: ${renderedDetails}.`;
}

function readUnknownField(value: unknown, key: string): unknown {
    if (!value || typeof value !== 'object') {
        return undefined;
    }

    return (value as Record<string, unknown>)[key];
}

function toReplayHistoryItem(item: ReplayInsulinHistoryEntryV3): ReplayHistoryItem | undefined {
    if (item.kind === 'bolus') {
        return {
            entityId: item.entityId,
            _type: 'Bolus',
            amount: item.amount,
            timestamp: item.timestamp,
            created_at: item.created_at,
        } as ReplayHistoryItem & ReplayInsulinHistoryBolusEntryV3;
    }

    if (item.kind === 'temp_basal') {
        return {
            entityId: item.entityId,
            eventType: 'Temp Basal',
            rate: item.rate,
            duration: item.duration,
            timestamp: item.timestamp,
        } as ReplayHistoryItem & ReplayInsulinHistoryTempBasalEntryV3;
    }

    if (item.kind === 'extended_bolus') {
        return item;
    }

    return undefined;
}

function toCanonicalSeedEvent(
    item: ReplayHistoryItem,
    bucket: 'seed.history' | 'seed.history24',
    record: Extract<AnalysisRecordV3, { event: 'replay.seed' }>,
    location: RecordLocation,
): ReplayCanonicalEvent | undefined {
    const entityId = 'entityId' in item && typeof item.entityId === 'string'
        ? item.entityId
        : undefined;

    if ('kind' in item && item.kind === 'extended_bolus') {
        return undefined;
    }

    return 'eventType' in item
        ? (() => {
            const event = createCanonicalTempBasalEvent({
            rate: item.rate,
            duration: item.duration,
            timestamp: item.timestamp,
            bucket,
            provenance: createProvenance(record, location, bucket === 'seed.history' ? 'replay.seed.history' : 'replay.seed.history24', record.replaySeed.source),
            });
            return event
                ? {
                    ...event,
                    entityId,
                    provenance: {
                        ...event.provenance,
                        entityId,
                    },
                }
                : undefined;
        })()
        : !('_type' in item)
            ? undefined
        : (() => {
            const event = createCanonicalBolusEvent({
            amount: item.amount,
            timestamp: item.timestamp,
            createdAt: item.created_at,
            bucket,
            provenance: createProvenance(record, location, bucket === 'seed.history' ? 'replay.seed.history' : 'replay.seed.history24', record.replaySeed.source),
            });
            return event
                ? {
                    ...event,
                    entityId,
                    provenance: {
                        ...event.provenance,
                        entityId,
                    },
                }
                : undefined;
        })();
}

export function applyV3Record(
    record: AnalysisRecordV3,
    accumulator: AnalysisParseAccumulator,
    location: RecordLocation,
    context: ParseContext,
): void {
    if (record.event === 'aps.determine_basal') {
        const input = normalizeDetermineBasalData(record.inputs);
        accumulator.steps.push(input);
        accumulator.lastFrameIndex = accumulator.frames.length;
        accumulator.frames.push({
            timestamp: record.timestamp,
            algorithm: record.algorithm,
            input,
            loggedResult: normalizeDetermineBasalOutcome(record.result ?? {}, record.timestamp),
        });
        return;
    }

    if (record.event === 'replay.seed') {
        accumulator.replaySeedRecordCount += 1;
        const checkpoint: ReplaySeedCheckpoint = {
            family: 'checkpoint_seed',
            kind: 'replay_seed',
            timestamp: record.timestamp,
            timestampIso: makeIso(record.timestamp),
            provenance: createProvenance(record, location, 'replay.seed', record.replaySeed.source),
            payload: record.replaySeed,
            source: record.replaySeed.source,
            coverage: record.replaySeed.coverage,
            continuity: record.replaySeed.continuity,
            isBootstrap: accumulator.bootstrapSeed === undefined,
        };

        if (accumulator.bootstrapSeed) {
            accumulator.checkpointSeeds.push(checkpoint);
        } else {
            accumulator.bootstrapSeed = checkpoint;
            const history = record.replaySeed.insulin.history
                .map(toReplayHistoryItem)
                .filter((item): item is ReplayHistoryItem => item !== undefined);
            const history24 = record.replaySeed.insulin.history24
                .map(toReplayHistoryItem)
                .filter((item): item is ReplayHistoryItem => item !== undefined);
            const normalizedCurrentTemp = canonicalizeSeededCurrentTemp(record.replaySeed.insulin.currentTemp, {
                basalprofile: record.replaySeed.profile.basalprofile,
                targetTime: record.timestamp,
            });
            accumulator.seed = {
                source: record.replaySeed.source,
                insulin: {
                    history,
                    history24,
                    canonicalHistoryEvents: history.flatMap((item) => {
                        const event = toCanonicalSeedEvent(item, 'seed.history', record, location);
                        return event ? [event] : [];
                    }),
                    canonicalHistory24Events: history24.flatMap((item) => {
                        const event = toCanonicalSeedEvent(item, 'seed.history24', record, location);
                        return event ? [event] : [];
                    }),
                    currentTemp: normalizedCurrentTemp.currentTemp,
                    currentTempHasSafeAnchor: normalizedCurrentTemp.hasSafeAnchor,
                },
                profile: {
                    basalprofile: record.replaySeed.profile.basalprofile,
                },
            };
        }
        return;
    }

    if (record.event === 'treatment.bolus') {
        const provenance = createProvenance(record, location, 'treatment.bolus');
        const event = createCanonicalBolusEvent({
            amount: record.bolus.amount,
            timestamp: record.bolus.timestamp,
            createdAt: record.bolus.timestamp,
            bucket: 'top_level',
            provenance,
        });

        if (event) {
            const canonicalEvent = {
                ...event,
                lifecycle: lifecycleFromAction(record.action),
                entityId: record.entityId,
                targetEntityId: record.targetEntityId,
                action: record.action,
                provenance: {
                    ...event.provenance,
                    entityId: record.entityId,
                    targetEntityId: record.targetEntityId,
                    action: record.action,
                },
            };
            accumulator.canonicalEvents.push(canonicalEvent);
            accumulator.loopEvents.push(canonicalEvent);
            if (record.action !== 'invalidate') {
                accumulator.bolusData.push({
                    id: 0,
                    timestamp: record.bolus.timestamp,
                    amount: record.bolus.amount,
                    type: record.bolus.deliveryType,
                    isBasalInsulin: record.bolus.isBasalInsulin,
                });
            }
        } else {
            pushDiagnostic(context, {
                code: 'invalid_v3_top_level_bolus',
                message: buildInvalidV3DiagnosticMessage(
                    'Dropped schema v3 treatment.bolus with invalid timestamp or amount.',
                    {
                        recordTimestamp: describeTimestampIssue(record.timestamp),
                        bolusTimestamp: describeTimestampIssue(record.bolus.timestamp),
                        amount: describeFiniteNumberIssue(record.bolus.amount),
                        action: describeValue(record.action),
                        deliveryType: describeValue(record.bolus.deliveryType),
                        androidTypeAlias: describeValue(readUnknownField(record.bolus, 'type')),
                        entityId: describeValue(record.entityId),
                    },
                ),
                severity: 'warning',
                ...location,
                event: record.event,
            });
        }
        return;
    }

    if (record.event === 'treatment.temp_basal') {
        const provenance = createProvenance(record, location, 'treatment.temp_basal');
        const event = createCanonicalTempBasalEvent({
            rate: record.tempBasal.rate,
            duration: record.tempBasal.duration,
            timestamp: record.tempBasal.startTime,
            bucket: 'top_level',
            provenance,
        });

        if (event) {
            const canonicalEvent = {
                ...event,
                lifecycle: lifecycleFromAction(record.action),
                entityId: record.entityId,
                targetEntityId: record.targetEntityId,
                action: record.action,
                provenance: {
                    ...event.provenance,
                    entityId: record.entityId,
                    targetEntityId: record.targetEntityId,
                    action: record.action,
                },
            };
            accumulator.canonicalEvents.push(canonicalEvent);
            accumulator.loopEvents.push(canonicalEvent);
        } else {
            pushDiagnostic(context, {
                code: 'invalid_v3_top_level_temp_basal',
                message: buildInvalidV3DiagnosticMessage(
                    'Dropped schema v3 treatment.temp_basal with invalid timestamp, rate, or duration.',
                    {
                        recordTimestamp: describeTimestampIssue(record.timestamp),
                        startTime: describeTimestampIssue(record.tempBasal.startTime),
                        rate: describeFiniteNumberIssue(record.tempBasal.rate),
                        duration: describeFiniteNumberIssue(record.tempBasal.duration),
                        durationMinutes: describeFiniteNumberIssue(readUnknownField(record.tempBasal, 'durationMinutes')),
                        action: describeValue(record.action),
                        tempType: describeValue(record.tempBasal.tempType),
                        androidTypeAlias: describeValue(readUnknownField(record.tempBasal, 'type')),
                        targetEntityId: describeValue(record.targetEntityId),
                        entityId: describeValue(record.entityId),
                    },
                ),
                severity: 'warning',
                ...location,
                event: record.event,
            });
        }
        return;
    }

    if (record.event === 'treatment.extended_bolus') {
        const eventLifecycle = lifecycleFromAction(record.action);
        const timestamp = normalizeTimestamp(eventLifecycle === 'active' ? record.extendedBolus.startTime : record.timestamp);
        if (timestamp === undefined || !Number.isFinite(record.extendedBolus.amount) || !Number.isFinite(record.extendedBolus.duration)) {
            pushDiagnostic(context, {
                code: 'invalid_v3_extended_bolus',
                message: 'Dropped schema v3 treatment.extended_bolus with invalid startTime, amount, or duration.',
                severity: 'warning',
                ...location,
                event: record.event,
            });
            return;
        }

        const event: ReplayCanonicalExtendedBolusEvent = {
            family: 'loop',
            kind: 'extended_bolus',
            timestamp,
            timestampIso: makeIso(timestamp),
            amount: record.extendedBolus.amount,
            duration: record.extendedBolus.duration,
            lifecycle: eventLifecycle,
            isEmulatingTempBasal: record.extendedBolus.isEmulatingTempBasal,
            entityId: record.entityId,
            targetEntityId: record.targetEntityId,
            action: record.action,
            provenance: createProvenance(record, location, 'treatment.extended_bolus'),
        };
        accumulator.loopEvents.push(event);
        return;
    }

    if (record.event === 'glucose.sample') {
        const timestamp = normalizeTimestamp(record.glucoseSample.time);
        if (timestamp === undefined || !Number.isFinite(record.glucoseSample.glucose)) {
            pushDiagnostic(context, {
                code: 'invalid_v3_glucose_sample',
                message: buildInvalidV3DiagnosticMessage(
                    'Dropped schema v3 glucose.sample with invalid time or glucose.',
                    {
                        recordTimestamp: describeTimestampIssue(record.timestamp),
                        sampleTime: describeTimestampIssue(record.glucoseSample.time),
                        glucose: describeFiniteNumberIssue(record.glucoseSample.glucose),
                        action: describeValue(record.action),
                        source: describeValue(record.glucoseSample.source),
                        androidSampleSourceAlias: describeValue(readUnknownField(record.glucoseSample, 'sampleSource')),
                        entityId: describeValue(record.entityId),
                    },
                ),
                severity: 'warning',
                ...location,
                event: record.event,
            });
            return;
        }

        const event: ReplayCanonicalGlucoseEvent = {
            family: 'glucose',
            kind: 'glucose_sample',
            action: record.action,
            entityId: record.entityId,
            targetEntityId: record.targetEntityId,
            timestamp,
            timestampIso: makeIso(timestamp),
            time: timestamp,
            glucose: record.glucoseSample.glucose,
            noise: record.glucoseSample.noise,
            source: record.glucoseSample.source,
            provenance: createProvenance(record, location, 'glucose.sample'),
        };
        accumulator.glucoseEvents.push(event);
        return;
    }

    if (record.event === 'treatment.carbs') {
        const timestamp = normalizeTimestamp(record.carbs.time);
        if (timestamp === undefined || !Number.isFinite(record.carbs.carbs)) {
            pushDiagnostic(context, {
                code: 'invalid_v3_carbs',
                message: 'Dropped schema v3 treatment.carbs with invalid time or carbs.',
                severity: 'warning',
                ...location,
                event: record.event,
            });
            return;
        }

        const event: ReplayCanonicalCarbsEvent = {
            family: 'fixed',
            kind: 'carbs',
            timestamp,
            timestampIso: makeIso(timestamp),
            carbs: record.carbs.carbs,
            absorptionTime: record.carbs.absorptionTime,
            source: record.carbs.source,
            lifecycle: lifecycleFromAction(record.action),
            entityId: record.entityId,
            targetEntityId: record.targetEntityId,
            action: record.action,
            provenance: createProvenance(record, location, 'treatment.carbs'),
        };
        accumulator.fixedEvents.push(event);
        return;
    }

    if (record.event === 'treatment.temp_target') {
        const timestamp = normalizeTimestamp(record.tempTarget.startTime);
        if (timestamp === undefined) {
            pushDiagnostic(context, {
                code: 'invalid_v3_temp_target',
                message: 'Dropped schema v3 treatment.temp_target with invalid startTime.',
                severity: 'warning',
                ...location,
                event: record.event,
            });
            return;
        }

        const event: ReplayCanonicalTempTargetEvent = {
            family: 'fixed',
            kind: 'temp_target',
            timestamp,
            timestampIso: makeIso(timestamp),
            startTime: timestamp,
            endTime: record.tempTarget.endTime,
            targetBottom: record.tempTarget.targetBottom,
            targetTop: record.tempTarget.targetTop,
            reason: record.tempTarget.reason,
            lifecycle: lifecycleFromAction(record.action),
            entityId: record.entityId,
            targetEntityId: record.targetEntityId,
            action: record.action,
            provenance: createProvenance(record, location, 'treatment.temp_target'),
        };
        accumulator.fixedEvents.push(event);
        return;
    }

    if (record.event === 'treatment.profile_switch') {
        const timestamp = normalizeTimestamp(record.profileSwitch.startTime);
        if (timestamp === undefined) {
            pushDiagnostic(context, {
                code: 'invalid_v3_profile_switch',
                message: 'Dropped schema v3 treatment.profile_switch with invalid startTime.',
                severity: 'warning',
                ...location,
                event: record.event,
            });
            return;
        }

        const event: ReplayCanonicalProfileSwitchEvent = {
            family: 'fixed',
            kind: 'profile_switch',
            timestamp,
            timestampIso: makeIso(timestamp),
            startTime: timestamp,
            profileName: record.profileSwitch.profileName,
            percentage: record.profileSwitch.percentage,
            timeshift: record.profileSwitch.timeshift,
            duration: record.profileSwitch.duration,
            lifecycle: lifecycleFromAction(record.action),
            entityId: record.entityId,
            targetEntityId: record.targetEntityId,
            action: record.action,
            provenance: createProvenance(record, location, 'treatment.profile_switch'),
        };
        accumulator.fixedEvents.push(event);
        return;
    }

    if (record.event === 'treatment.effective_profile_switch') {
        const timestamp = normalizeTimestamp(record.effectiveProfileSwitch.startTime);
        if (timestamp === undefined) {
            pushDiagnostic(context, {
                code: 'invalid_v3_effective_profile_switch',
                message: 'Dropped schema v3 treatment.effective_profile_switch with invalid startTime.',
                severity: 'warning',
                ...location,
                event: record.event,
            });
            return;
        }

        const event: ReplayCanonicalEffectiveProfileSwitchEvent = {
            family: 'fixed',
            kind: 'effective_profile_switch',
            timestamp,
            timestampIso: makeIso(timestamp),
            startTime: timestamp,
            profileSnapshot: record.effectiveProfileSwitch.profileSnapshot,
            lifecycle: lifecycleFromAction(record.action),
            entityId: record.entityId,
            targetEntityId: record.targetEntityId,
            action: record.action,
            provenance: createProvenance(record, location, 'treatment.effective_profile_switch'),
        };
        accumulator.fixedEvents.push(event);
        return;
    }

    if (record.event === 'system.running_mode') {
        const timestamp = normalizeTimestamp(record.runningMode.startTime);
        if (timestamp === undefined) {
            pushDiagnostic(context, {
                code: 'invalid_v3_running_mode',
                message: 'Dropped schema v3 system.running_mode with invalid startTime.',
                severity: 'warning',
                ...location,
                event: record.event,
            });
            return;
        }

        const event: ReplayCanonicalRunningModeEvent = {
            family: 'fixed',
            kind: 'running_mode',
            timestamp,
            timestampIso: makeIso(timestamp),
            startTime: timestamp,
            duration: record.runningMode.duration,
            mode: record.runningMode.mode,
            autoForced: record.runningMode.autoForced,
            reasons: record.runningMode.reasons,
            lifecycle: lifecycleFromAction(record.action),
            entityId: record.entityId,
            targetEntityId: record.targetEntityId,
            action: record.action,
            provenance: createProvenance(record, location, 'system.running_mode'),
        };
        accumulator.fixedEvents.push(event);
        return;
    }

    const event: ReplayCanonicalPumpEnactEvent = {
        family: 'pump_enact',
        kind: 'pump_enact',
        timestamp: record.timestamp,
        timestampIso: makeIso(record.timestamp),
        action: record.action,
        entityId: record.entityId,
        targetEntityId: record.targetEntityId,
        commandType: record.pumpEnact.commandType,
        status: record.pumpEnact.status,
        requested: record.pumpEnact.requested,
        enacted: record.pumpEnact.enacted,
        message: record.pumpEnact.message,
        pumpErrorCode: record.pumpEnact.pumpErrorCode,
        linkedDetermineBasalTimestamp: record.pumpEnact.linkedDetermineBasalTimestamp,
        linkedTreatmentEntityId: record.pumpEnact.linkedTreatmentEntityId,
        provenance: createProvenance(record, location, 'pump.enact'),
    };
    accumulator.pumpEnactEvents.push(event);
}
