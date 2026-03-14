import { getReplayHistoryItemDedupeKey, mergeReplayHistorySorted } from '../replayHistory';
import { normalizeBgUnits } from '../units';
import type {
    AutoISFProfile,
    AutoSensData,
    BasalRate,
    BolusData,
    CurrentTemp,
    DetermineBasalData,
    GlucoseStatus,
    ImportedAnalysisSource,
    IobData,
    IobDataValue,
    LoggedDetermineBasalOutcome,
    MealData,
    ParsedAnalysisLog,
    ReplayCanonicalBolusEvent,
    ReplayCanonicalEvent,
    ReplayCanonicalFixedEvent,
    ReplayCanonicalGlucoseEvent,
    ReplayCanonicalLoopEvent,
    ReplayCanonicalPumpEnactEvent,
    ReplayCanonicalEventBase,
    ReplayCanonicalTempBasalEvent,
    ReplayCoverageState,
    ReplayDiagnostic,
    ReplayEventBucket,
    ReplayEventProvenance,
    ReplayHistoryItem,
    ReplayImportDiagnostics,
    ReplayLogicalRange,
    ReplaySeed,
    ReplaySeedCheckpoint,
    ReplaySupportedRange,
} from '../types';

type IdentityAwareCanonicalEvent = ReplayCanonicalEventBase & {
    kind: string;
    lifecycle?: string;
};

export type ParseContext = {
    diagnostics: ReplayDiagnostic[];
    invalidSeedHistoryDiagnostics: Set<string>;
};

export type RecordLocation = {
    line: number;
    ingestOrder: number;
    sourceName: string;
    sourceOrder: number;
};

export type CanonicalReplaySeed = {
    canonicalHistoryEvents: ReplayCanonicalEvent[];
    canonicalHistory24Events: ReplayCanonicalEvent[];
    currentTemp?: CurrentTemp;
    currentTempHasSafeAnchor: boolean;
    basalprofile?: BasalRate[];
    source?: string;
};

export type AnalysisParseAccumulator = {
    steps: DetermineBasalData[];
    frames: ParsedAnalysisLog['frames'];
    bolusData: BolusData[];
    canonicalEvents: ReplayCanonicalEvent[];
    loopEvents: ReplayCanonicalLoopEvent[];
    fixedEvents: ReplayCanonicalFixedEvent[];
    glucoseEvents: ReplayCanonicalGlucoseEvent[];
    pumpEnactEvents: ReplayCanonicalPumpEnactEvent[];
    seed: CanonicalReplaySeed;
    replaySeedRecordCount: number;
    lastFrameIndex: number;
    bootstrapSeed?: ReplaySeedCheckpoint;
    checkpointSeeds: ReplaySeedCheckpoint[];
    continuityDiagnostics: ReplayDiagnostic[];
};

export type ParsedRecordLine = {
    sourceName: string;
    sourceOrder: number;
    lineNumber: number;
    text: string;
};

export function createEmptyAccumulator(): AnalysisParseAccumulator {
    return {
        steps: [],
        frames: [],
        bolusData: [],
        canonicalEvents: [],
        loopEvents: [],
        fixedEvents: [],
        glucoseEvents: [],
        pumpEnactEvents: [],
        seed: {
            canonicalHistoryEvents: [],
            canonicalHistory24Events: [],
            currentTempHasSafeAnchor: true,
        },
        replaySeedRecordCount: 0,
        lastFrameIndex: -1,
        bootstrapSeed: undefined,
        checkpointSeeds: [],
        continuityDiagnostics: [],
    };
}

export function splitAnalysisRecordsFromSource(source: ImportedAnalysisSource): ParsedRecordLine[] {
    const records: ParsedRecordLine[] = [];
    let buffer = '';
    let startLine = 1;

    for (const [index, rawLine] of source.content.split('\n').entries()) {
        const line = rawLine.trim();
        if (line.length === 0) {
            continue;
        }

        if (buffer.length === 0) {
            startLine = index + 1;
            buffer = line;
        } else {
            buffer = `${buffer}\n${line}`;
        }

        try {
            JSON.parse(buffer);
            records.push({
                sourceName: source.name,
                sourceOrder: source.order,
                lineNumber: startLine,
                text: buffer,
            });
            buffer = '';
        } catch {
            // Keep accumulating lines until the record is complete JSON.
        }
    }

    if (buffer.length > 0) {
        throw new Error(`Incomplete analysis log record in ${source.name} starting at line ${startLine}`);
    }

    return records;
}

export function splitAnalysisRecords(sources: readonly ImportedAnalysisSource[]): ParsedRecordLine[] {
    return sources
        .toSorted((left, right) => left.order - right.order)
        .flatMap(splitAnalysisRecordsFromSource);
}

export function buildDefaultImportedSources(log: string): ImportedAnalysisSource[] {
    return [{ name: 'inline.log', order: 0, content: log }];
}

export function buildLogicalRanges(
    importedSources: readonly ImportedAnalysisSource[],
    timestamps: readonly number[],
): ReplayLogicalRange[] {
    return [{
        startTime: timestamps.length > 0 ? Math.min(...timestamps) : undefined,
        endTime: timestamps.length > 0 ? Math.max(...timestamps) : undefined,
        sourceSpan: importedSources
            .toSorted((left, right) => left.order - right.order)
            .map((source) => ({ sourceName: source.name, sourceOrder: source.order })),
    }];
}

export function buildSupportedRanges(
    logicalRanges: readonly ReplayLogicalRange[],
    replayRuntime: ParsedAnalysisLog['replayRuntime'],
): ReplaySupportedRange[] {
    return logicalRanges.map((range) => ({
        ...range,
        mode: replayRuntime.mode,
        reasons: [...replayRuntime.unsupportedReasons],
    }));
}

export function normalizeDetermineBasalOutcome(result: Record<string, unknown>, timestamp: number): LoggedDetermineBasalOutcome {
    return {
        algorithm: typeof result.algorithm === 'string' ? result.algorithm : undefined,
        timestamp,
        temp: typeof result.temp === 'string' ? result.temp : undefined,
        bg: typeof result.bg === 'number' ? result.bg : undefined,
        eventualBG: typeof result.eventualBG === 'number' ? result.eventualBG : undefined,
        targetBG: typeof result.targetBG === 'number' ? result.targetBG : undefined,
        insulinReq: typeof result.insulinReq === 'number' ? result.insulinReq : undefined,
        IOB: typeof result.IOB === 'number' ? result.IOB : undefined,
        units: typeof result.units === 'number' ? result.units : undefined,
        rate: typeof result.rate === 'number' ? result.rate : undefined,
        duration: typeof result.duration === 'number' ? result.duration : undefined,
        sensitivityRatio: typeof result.sensitivityRatio === 'number' ? result.sensitivityRatio : undefined,
        variable_sens: typeof result.variable_sens === 'number' ? result.variable_sens : undefined,
        reason: typeof result.reason === 'string' ? result.reason : undefined,
        deliverAt: typeof result.deliverAt === 'number' ? result.deliverAt : timestamp,
    };
}

function normalizeCanonicalReplayHistoryList(
    items: ReplayHistoryItem[],
    bucket: ReplayEventBucket,
    record: { event: 'replay.seed'; timestamp: number; schemaVersion?: number },
    location: RecordLocation,
    source: string,
    context: ParseContext,
): ReplayCanonicalEvent[] {
    const canonicalEvents: ReplayCanonicalEvent[] = [];

    items.forEach((item, index) => {
        const provenance = createProvenance(record, location, bucket === 'seed.history' ? 'replay.seed.history' : 'replay.seed.history24', source);
        const event = normalizeReplayHistoryItem(item, bucket, provenance);
        if (!event) {
            const diagnosticKey = [record.event, bucket, location.sourceName, location.line, index].join('|');
            if (context.invalidSeedHistoryDiagnostics.has(diagnosticKey)) {
                return;
            }

            context.invalidSeedHistoryDiagnostics.add(diagnosticKey);
            pushDiagnostic(context, {
                code: 'invalid_replay_seed_history_item',
                message: `Dropped invalid ${bucket} replay event at index ${index}.`,
                severity: 'warning',
                ...location,
                event: record.event,
                source,
            });
            return;
        }

        canonicalEvents.push(event);
    });

    return canonicalEvents;
}

function normalizeReplayHistoryItem(
    item: ReplayHistoryItem,
    bucket: ReplayEventBucket,
    provenance: ReplayEventProvenance,
): ReplayCanonicalEvent | undefined {
    if ('eventType' in item) {
        return createCanonicalTempBasalEvent({
            rate: item.rate,
            duration: item.duration,
            timestamp: item.timestamp,
            bucket,
            provenance,
        });
    }

    return createCanonicalBolusEvent({
        amount: item.amount,
        timestamp: item.timestamp,
        createdAt: item.created_at,
        bucket,
        provenance,
    });
}

export function finalizeCanonicalEvents(canonicalEvents: ReplayCanonicalEvent[]): ReplayCanonicalEvent[] {
    const seen = new Set<string>();

    const ordered = [...canonicalEvents].sort((left, right) => {
        if (left.timestamp !== right.timestamp) {
            return right.timestamp - left.timestamp;
        }

        if (getBucketPrecedence(left.bucket) !== getBucketPrecedence(right.bucket)) {
            return getBucketPrecedence(left.bucket) - getBucketPrecedence(right.bucket);
        }

        if (left.provenance.ingestOrder !== right.provenance.ingestOrder) {
            return left.provenance.ingestOrder - right.provenance.ingestOrder;
        }

        return left.dedupeKey.localeCompare(right.dedupeKey);
    });

    return ordered.map((event) => {
        const includedInMergedHistory = !seen.has(getCanonicalEventExactDedupeKey(event));
        const dedupeStatus = includedInMergedHistory ? 'kept' : 'duplicate';
        if (includedInMergedHistory) {
            seen.add(getCanonicalEventExactDedupeKey(event));
        }

        return {
            ...event,
            dedupeStatus,
            includedInMergedHistory,
        };
    });
}

function stableStringify(value: unknown): string {
    if (Array.isArray(value)) {
        return `[${value.map((item) => stableStringify(item)).join(',')}]`;
    }

    if (value && typeof value === 'object') {
        const entries = Object.entries(value as Record<string, unknown>)
            .filter(([, nestedValue]) => nestedValue !== undefined)
            .sort(([left], [right]) => left.localeCompare(right))
            .map(([key, nestedValue]) => `${JSON.stringify(key)}:${stableStringify(nestedValue)}`);
        return `{${entries.join(',')}}`;
    }

    return JSON.stringify(value);
}

function buildCanonicalEventPayloadFingerprint(event: IdentityAwareCanonicalEvent): string {
    const value: Record<string, unknown> = { ...event };
    delete value.provenance;
    delete value.bucket;
    delete value.dedupeStatus;
    delete value.includedInMergedHistory;
    delete value.entityId;
    delete value.targetEntityId;

    return stableStringify(value);
}

function buildCanonicalEventIdentityKey(event: IdentityAwareCanonicalEvent): string | undefined {
    const identityRef = event.targetEntityId ?? event.entityId;
    if (!identityRef) {
        return undefined;
    }

    return [
        event.family,
        event.kind,
        `ref:${identityRef}`,
        `action:${event.action ?? ''}`,
        `lifecycle:${event.lifecycle ?? ''}`,
    ].join('|');
}

function getCanonicalEventExactDedupeKey(event: IdentityAwareCanonicalEvent): string {
    const payloadFingerprint = buildCanonicalEventPayloadFingerprint(event);
    const identityKey = buildCanonicalEventIdentityKey(event);

    if (identityKey) {
        return `${identityKey}|payload:${payloadFingerprint}`;
    }

    return `${event.family}|${event.kind}|struct:${payloadFingerprint}`;
}

export function dedupeCanonicalIdentityEvents<T extends IdentityAwareCanonicalEvent>(events: readonly T[]): T[] {
    const deduped: T[] = [];
    const seen = new Set<string>();

    for (const event of events) {
        const dedupeKey = getCanonicalEventExactDedupeKey(event);
        if (seen.has(dedupeKey)) {
            continue;
        }

        seen.add(dedupeKey);
        deduped.push(event);
    }

    return deduped;
}

export function collectCanonicalOverlapDiagnostics(events: readonly IdentityAwareCanonicalEvent[]): ReplayDiagnostic[] {
    const diagnostics: ReplayDiagnostic[] = [];
    const duplicateDiagnosticsSeen = new Set<string>();
    const conflictDiagnosticsSeen = new Set<string>();
    const exactEventIndex = new Map<string, IdentityAwareCanonicalEvent>();
    const identityPayloadIndex = new Map<string, string>();

    for (const event of events) {
        const exactKey = getCanonicalEventExactDedupeKey(event);
        const payloadFingerprint = buildCanonicalEventPayloadFingerprint(event);
        const identityKey = buildCanonicalEventIdentityKey(event);
        const exactMatch = exactEventIndex.get(exactKey);

        if (exactMatch && exactMatch.provenance.sourceOrder !== event.provenance.sourceOrder) {
            const diagnosticKey = `${exactKey}|duplicate`;
            if (!duplicateDiagnosticsSeen.has(diagnosticKey)) {
                duplicateDiagnosticsSeen.add(diagnosticKey);
                diagnostics.push({
                    code: 'concatenated_overlap_deduped',
                    message: `Deduped overlapping ${event.kind} event across concatenated sources using ${identityKey ? 'stable entity identity' : 'structural fallback'}.`,
                    severity: 'warning',
                    line: event.provenance.line,
                    ingestOrder: event.provenance.ingestOrder,
                    event: event.provenance.rawEvent,
                    source: event.provenance.source,
                    sourceName: event.provenance.sourceName,
                    sourceOrder: event.provenance.sourceOrder,
                });
            }
        }

        if (identityKey) {
            const priorPayloadFingerprint = identityPayloadIndex.get(identityKey);
            if (priorPayloadFingerprint !== undefined && priorPayloadFingerprint !== payloadFingerprint) {
                const diagnosticKey = `${identityKey}|conflict`;
                if (!conflictDiagnosticsSeen.has(diagnosticKey)) {
                    conflictDiagnosticsSeen.add(diagnosticKey);
                    diagnostics.push({
                    code: 'concatenated_overlap_conflict',
                        message: `Conflicting overlapping ${event.kind} events share stable identity ${event.targetEntityId ?? event.entityId ?? 'unknown'} but disagree on canonical payload.`,
                        severity: 'warning',
                        line: event.provenance.line,
                        ingestOrder: event.provenance.ingestOrder,
                        event: event.provenance.rawEvent,
                        source: event.provenance.source,
                        sourceName: event.provenance.sourceName,
                        sourceOrder: event.provenance.sourceOrder,
                    });
                }
            } else if (priorPayloadFingerprint === undefined) {
                identityPayloadIndex.set(identityKey, payloadFingerprint);
            }
        }

        if (!exactMatch) {
            exactEventIndex.set(exactKey, event);
        }
    }

    return diagnostics;
}

export function buildFinalReplaySeed(input: {
    canonicalHistoryEvents: ReplayCanonicalEvent[];
    canonicalHistory24Events: ReplayCanonicalEvent[];
    canonicalTopLevelEvents: ReplayCanonicalEvent[];
    currentTemp?: CurrentTemp;
    currentTempHasSafeAnchor: boolean;
    basalprofile?: BasalRate[];
    source: string;
    diagnostics: ReplayDiagnostic[];
    firstFrameTime?: number;
}): ReplaySeed & { canonicalEvents: ReplayCanonicalEvent[] } {
    const canonicalEvents = finalizeCanonicalEvents([
        ...input.canonicalHistoryEvents,
        ...input.canonicalHistory24Events,
        ...input.canonicalTopLevelEvents,
    ]);
    const history = canonicalEvents
        .filter((event) => event.bucket === 'seed.history' && event.includedInMergedHistory)
        .map((event) => event.historyItem);
    const history24 = canonicalEvents
        .filter((event) => event.bucket === 'seed.history24' && event.includedInMergedHistory)
        .map((event) => event.historyItem);
    const currentTempHasSafeAnchor = hasSafeCurrentTempAnchor(
        input.currentTemp,
        input.currentTempHasSafeAnchor,
        canonicalEvents,
        input.firstFrameTime,
    );

    return {
        history: mergeReplayHistorySorted([], history),
        history24: mergeReplayHistorySorted([], history24),
        currentTemp: input.currentTemp,
        basalprofile: input.basalprofile,
        source: input.source,
        diagnostics: buildImportDiagnostics({
            historyCount: history.length,
            history24Count: history24.length,
            hasBasalProfile: Boolean(input.basalprofile?.length),
            hasCurrentTemp: Boolean(input.currentTemp),
            currentTempHasSafeAnchor,
            canonicalEvents,
            diagnostics: input.diagnostics,
        }),
        canonicalEvents,
    };
}

function buildImportDiagnostics(input: {
    historyCount: number;
    history24Count: number;
    hasBasalProfile: boolean;
    hasCurrentTemp: boolean;
    currentTempHasSafeAnchor: boolean;
    canonicalEvents: ReplayCanonicalEvent[];
    diagnostics: ReplayDiagnostic[];
}): ReplayImportDiagnostics {
    const missing: string[] = [];
    if (input.historyCount === 0) {
        missing.push('seed_history');
    }
    if (input.history24Count === 0) {
        missing.push('history24');
    }
    if (!input.hasBasalProfile) {
        missing.push('basalprofile');
    }
    if (input.hasCurrentTemp && !input.currentTempHasSafeAnchor) {
        missing.push('current_temp_anchor');
    }

    return {
        missing,
        warnings: input.diagnostics.filter((diagnostic) => diagnostic.severity === 'warning').map((diagnostic) => diagnostic.message),
        dedupedEvents: input.canonicalEvents.filter((event) => event.dedupeStatus === 'duplicate').length,
        invalidEvents: input.diagnostics.filter((diagnostic) => diagnostic.code.startsWith('invalid_')).length,
        currentTempHasSafeAnchor: input.currentTempHasSafeAnchor,
    };
}

function getBucketPrecedence(bucket: ReplayEventBucket): number {
    if (bucket === 'seed.history') {
        return 0;
    }

    if (bucket === 'seed.history24') {
        return 1;
    }

    return 2;
}

export function getCoverageState(present: boolean): ReplayCoverageState {
    return present ? 'complete' : 'missing';
}

export function getCurrentTempState(replaySeed: ReplaySeed | undefined): ReplayCoverageState {
    if (!replaySeed?.currentTemp) {
        return 'missing';
    }

    return replaySeed.diagnostics.currentTempHasSafeAnchor ? 'complete' : 'partial';
}

function hasSafeCurrentTempAnchor(
    currentTemp: CurrentTemp | undefined,
    initialAnchor: boolean,
    canonicalEvents: ReplayCanonicalEvent[],
    firstFrameTime: number | undefined,
): boolean {
    if (!currentTemp) {
        return true;
    }

    if (initialAnchor || currentTemp.duration <= 0) {
        return true;
    }

    if (firstFrameTime === undefined) {
        return false;
    }

    return canonicalEvents.some((event) => {
        if (!event.includedInMergedHistory || event.kind !== 'temp_basal') {
            return false;
        }

        const endsAt = event.timestamp + (event.duration * 60000);
        return event.rate === currentTemp.rate && event.timestamp <= firstFrameTime && endsAt > firstFrameTime;
    });
}

export function createCanonicalBolusEvent(input: {
    amount: number;
    timestamp: number | string;
    createdAt: number | string;
    bucket: ReplayEventBucket;
    provenance: ReplayEventProvenance;
}): ReplayCanonicalBolusEvent | undefined {
    if (!Number.isFinite(input.amount)) {
        return undefined;
    }

    const timestamp = normalizeTimestamp(input.timestamp);
    const createdAt = normalizeTimestamp(input.createdAt);
    if (timestamp === undefined || createdAt === undefined) {
        return undefined;
    }

    const timestampIso = new Date(timestamp).toISOString();
    const createdAtIso = new Date(createdAt).toISOString();
    const historyItem = {
        _type: 'Bolus' as const,
        amount: input.amount,
        timestamp: timestampIso,
        created_at: createdAtIso,
    };

    return {
        family: 'loop',
        kind: 'bolus',
        amount: input.amount,
        createdAt,
        createdAtIso,
        timestamp,
        timestampIso,
        dedupeKey: getReplayHistoryItemDedupeKey(historyItem),
        bucket: input.bucket,
        dedupeStatus: 'kept',
        includedInMergedHistory: true,
        lifecycle: 'active',
        provenance: input.provenance,
        historyItem,
    };
}

export function createCanonicalTempBasalEvent(input: {
    rate: number;
    duration: number;
    timestamp: number | string;
    bucket: ReplayEventBucket;
    provenance: ReplayEventProvenance;
}): ReplayCanonicalTempBasalEvent | undefined {
    if (!Number.isFinite(input.rate) || !Number.isFinite(input.duration) || input.duration <= 0) {
        return undefined;
    }

    const timestamp = normalizeTimestamp(input.timestamp);
    if (timestamp === undefined) {
        return undefined;
    }

    const timestampIso = new Date(timestamp).toISOString();
    const historyItem = {
        eventType: 'Temp Basal' as const,
        rate: input.rate,
        duration: input.duration,
        timestamp: timestampIso,
    };

    return {
        family: 'loop',
        kind: 'temp_basal',
        rate: input.rate,
        duration: input.duration,
        timestamp,
        timestampIso,
        dedupeKey: getReplayHistoryItemDedupeKey(historyItem),
        bucket: input.bucket,
        dedupeStatus: 'kept',
        includedInMergedHistory: true,
        lifecycle: 'active',
        provenance: input.provenance,
        historyItem,
    };
}

export function createProvenance(
    record: { event: string; schemaVersion?: number; timestamp: number; action?: string; entityId?: string; targetEntityId?: string },
    location: RecordLocation,
    source: ReplayEventProvenance['source'],
    replaySeedSource?: string,
): ReplayEventProvenance {
    return {
        source,
        rawEvent: record.event,
        schemaVersion: record.schemaVersion ?? 3,
        line: location.line,
        ingestOrder: location.ingestOrder,
        sourceName: location.sourceName,
        sourceOrder: location.sourceOrder,
        recordTimestamp: record.timestamp,
        replaySeedSource,
        action: record.action,
        entityId: record.entityId,
        targetEntityId: record.targetEntityId,
    };
}

export function pushDiagnostic(context: ParseContext, diagnostic: ReplayDiagnostic): void {
    context.diagnostics.push(diagnostic);
}

export function normalizeTimestamp(value: number | string): number | undefined {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : undefined;
    }

    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : undefined;
}

export function normalizeDetermineBasalData(data: DetermineBasalData): DetermineBasalData {
    const currentTime = data.currentTime ?? data.glucoseStatus.date;
    return {
        glucoseStatus: normalizeGlucoseStatus(data.glucoseStatus),
        iobData: normalizeIobData(data.iobData),
        currentTemp: normalizeCurrentTemp(data.currentTemp),
        profile: normalizeProfile(data.profile),
        mealData: normalizeMealData(data.mealData),
        autosensData: normalizeAutosensData(data.autosensData),
        reservoirData: data.reservoirData,
        microBolusAllowed: data.microBolusAllowed,
        smbAlwaysAllowed: data.smbAlwaysAllowed,
        currentTime,
        flatBGsDetected: data.flatBGsDetected,
    };
}

function normalizeGlucoseStatus(glucoseStatus: GlucoseStatus): GlucoseStatus {
    return {
        glucose: glucoseStatus.glucose,
        noise: glucoseStatus.noise,
        delta: glucoseStatus.delta,
        short_avgdelta: glucoseStatus.short_avgdelta,
        long_avgdelta: glucoseStatus.long_avgdelta,
        date: glucoseStatus.date,
        dura_ISF_minutes: glucoseStatus.dura_ISF_minutes ?? 0,
        dura_ISF_average: glucoseStatus.dura_ISF_average ?? 0,
        useFSL1minuteRaw: glucoseStatus.useFSL1minuteRaw ?? false,
        parabola_fit_correlation: glucoseStatus.parabola_fit_correlation ?? 0,
        parabola_fit_minutes: glucoseStatus.parabola_fit_minutes ?? 0,
        parabola_fit_last_delta: glucoseStatus.parabola_fit_last_delta ?? 0,
        parabola_fit_next_delta: glucoseStatus.parabola_fit_next_delta ?? 0,
        parabola_fit_a0: glucoseStatus.parabola_fit_a0 ?? 0,
        parabola_fit_a1: glucoseStatus.parabola_fit_a1 ?? 0,
        parabola_fit_a2: glucoseStatus.parabola_fit_a2 ?? 0,
        bg_acceleration: glucoseStatus.bg_acceleration ?? 0,
    };
}

function normalizeIobData(iobData: IobData): IobData {
    const normalized = iobData.map(normalizeIobEntry);
    const head = normalized[0];
    return Object.assign(normalized, {
        iob: head?.iob,
        activity: head?.activity,
        lastBolusTime: head?.lastBolusTime,
        lastTemp: head?.lastTemp,
    }) as IobData;
}

function normalizeIobEntry(iobEntry: IobDataValue): IobDataValue {
    return {
        iob: iobEntry.iob,
        basaliob: iobEntry.basaliob,
        bolussnooze: iobEntry.bolussnooze,
        activity: iobEntry.activity,
        lastBolusTime: iobEntry.lastBolusTime,
        time: typeof iobEntry.time === 'number' ? iobEntry.time : new Date(iobEntry.time).getTime(),
        lastTemp: iobEntry.lastTemp,
        iobWithZeroTemp: iobEntry.iobWithZeroTemp ? normalizeIobEntry(iobEntry.iobWithZeroTemp) : undefined,
    };
}

function normalizeCurrentTemp(currentTemp: CurrentTemp): CurrentTemp {
    return {
        temp: currentTemp.temp ?? 'absolute',
        duration: currentTemp.duration,
        rate: currentTemp.rate,
        minutesrunning: currentTemp.minutesrunning ?? 0,
    };
}

function normalizeProfile(profile: AutoISFProfile): AutoISFProfile {
    return {
        ...profile,
        out_units: normalizeBgUnits(profile.out_units),
        type: profile.type ?? 'current',
        full_basal_exercise_target: profile.full_basal_exercise_target,
        remainingCarbsFraction: profile.remainingCarbsFraction ?? 1,
        noisyCGMTargetMultiplier: profile.noisyCGMTargetMultiplier ?? 1.1,
        maxRaw: profile.maxRaw ?? 250,
        basalprofile: profile.basalprofile?.map(normalizeBasalRate),
    };
}

export function normalizeBasalRate(basalRate: BasalRate): BasalRate {
    return {
        minutes: basalRate.minutes,
        rate: basalRate.rate,
    };
}

function normalizeMealData(mealData: MealData): MealData {
    return {
        carbs: mealData.carbs,
        mealCOB: mealData.mealCOB,
        slopeFromMaxDeviation: mealData.slopeFromMaxDeviation,
        slopeFromMinDeviation: mealData.slopeFromMinDeviation,
        lastBolusTime: mealData.lastBolusTime,
        lastCarbTime: mealData.lastCarbTime,
        bwFound: mealData.bwFound ?? false,
        bwCarbs: mealData.bwCarbs ?? false,
    };
}

function normalizeAutosensData(autosensData: AutoSensData): AutoSensData {
    return { ratio: autosensData.ratio };
}

export function normalizeBolusData(bolus: BolusData): BolusData {
    return {
        id: bolus.id,
        timestamp: bolus.timestamp,
        amount: bolus.amount,
        type: bolus.type,
        isBasalInsulin: bolus.isBasalInsulin,
    };
}
