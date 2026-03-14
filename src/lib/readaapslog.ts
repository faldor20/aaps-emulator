import { classifyReplayFidelity } from './replay/fidelity';
import { buildReplayRuntimeContract } from './replay/runtimeContract';
import { canonicalizeSeededCurrentTemp, getReplayHistoryItemDedupeKey, mergeReplayHistorySorted } from './replayHistory';
import { normalizeBgUnits } from './units';
import type {
    AutoISFProfile,
    AutoSensData,
    BasalRate,
    BolusData,
    CurrentTemp,
    DetermineBasalData,
    GlucoseStatus,
    IobData,
    IobDataValue,
    LoggedDetermineBasalOutcome,
    MealData,
    ParsedAnalysisLog,
    ReplayCanonicalBolusEvent,
    ReplayCanonicalEvent,
    ReplayCanonicalTempBasalEvent,
    ReplayCoverageState,
    ReplayDiagnostic,
    ReplayEventBucket,
    ReplayEventProvenance,
    ReplayFidelityCoverage,
    ReplayHistoryItem,
    ReplayImportDiagnostics,
    ReplaySeed,
} from './types';

type AnalysisDetermineBasalRecord = {
    schemaVersion: number;
    event: 'aps.determine_basal';
    algorithm?: string;
    timestamp: number;
    inputs: DetermineBasalData;
    result?: Record<string, unknown>;
};

type AnalysisBolusRecord = {
    schemaVersion: number;
    event: 'treatment.bolus';
    timestamp: number;
    bolus: BolusData;
};

type AnalysisTempBasalRecord = {
    schemaVersion: number;
    event: 'treatment.temp_basal';
    timestamp: number;
    tempBasal: {
        rate: number;
        duration: number;
        timestamp: number;
    };
};

type AnalysisReplaySeedRecord = {
    schemaVersion: number;
    event: 'replay.seed';
    timestamp: number;
    replaySeed: {
        history?: ReplayHistoryItem[];
        history24?: ReplayHistoryItem[];
        currentTemp?: CurrentTemp;
        basalprofile?: BasalRate[];
        source?: string;
    };
};

type AnalysisRecord = AnalysisDetermineBasalRecord | AnalysisBolusRecord | AnalysisTempBasalRecord | AnalysisReplaySeedRecord;

type ParseContext = {
    diagnostics: ReplayDiagnostic[];
    invalidSeedHistoryDiagnostics: Set<string>;
};

type CanonicalReplaySeed = {
    canonicalHistoryEvents: ReplayCanonicalEvent[];
    canonicalHistory24Events: ReplayCanonicalEvent[];
    currentTemp?: CurrentTemp;
    currentTempHasSafeAnchor: boolean;
    basalprofile?: BasalRate[];
    source?: string;
};

const SUPPORTED_ANALYSIS_SCHEMA_VERSIONS = new Set([1, 2]);

type ParsedRecordLine = {
    lineNumber: number;
    text: string;
};

function splitAnalysisRecords(log: string): ParsedRecordLine[] {
    const records: ParsedRecordLine[] = [];
    let buffer = '';
    let startLine = 1;

    for (const [index, rawLine] of log.split('\n').entries()) {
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
            records.push({ lineNumber: startLine, text: buffer });
            buffer = '';
        } catch {
            // Keep accumulating lines until the record is complete JSON.
        }
    }

    if (buffer.length > 0) {
        throw new Error(`Incomplete analysis log record starting at line ${startLine}`);
    }

    return records;
}

export function parseLog(log: string): ParsedAnalysisLog {
    const steps: DetermineBasalData[] = [];
    const frames = [] as ParsedAnalysisLog['frames'];
    const bolusData: BolusData[] = [];
    const canonicalEvents: ReplayCanonicalEvent[] = [];
    const diagnostics: ReplayDiagnostic[] = [];
    const schemaVersionsSeen = new Set<number>();
    const context: ParseContext = { diagnostics, invalidSeedHistoryDiagnostics: new Set() };
    const seed: CanonicalReplaySeed = {
        canonicalHistoryEvents: [],
        canonicalHistory24Events: [],
        currentTempHasSafeAnchor: true,
    };

    let replaySeedRecordCount = 0;
    let schemaVersion = 1;
    let ingestOrder = 0;
    let lastFrameIndex = -1;

    for (const parsedLine of splitAnalysisRecords(log)) {
        const lineNumber = parsedLine.lineNumber;
        const record = JSON.parse(parsedLine.text) as AnalysisRecord;
        schemaVersion = Math.max(schemaVersion, record.schemaVersion);
        schemaVersionsSeen.add(record.schemaVersion);

        if (!SUPPORTED_ANALYSIS_SCHEMA_VERSIONS.has(record.schemaVersion)) {
            throw new Error(`Unsupported analysis log schema version: ${record.schemaVersion}`);
        }

        ingestOrder += 1;

        if (record.event === 'aps.determine_basal') {
            const input = normalizeDetermineBasalData(record.inputs);
            steps.push(input);
            lastFrameIndex = frames.length;
            frames.push({
                timestamp: record.timestamp,
                algorithm: record.algorithm,
                input,
                loggedResult: normalizeDetermineBasalOutcome(record.result ?? {}, record.timestamp),
            });
            continue;
        }

        if (record.event === 'treatment.bolus') {
            const normalizedBolus = normalizeBolusData(record.bolus);
            // Enrich the preceding frame's loggedResult.units from an adjacent treatment.bolus
            // event when the aps.determine_basal record did not embed its own result. This
            // handles log formats where the bolus delivery is recorded as a separate event
            // rather than embedded in the determine-basal result.
            if (lastFrameIndex >= 0) {
                const precedingFrame = frames[lastFrameIndex];
                if (precedingFrame && precedingFrame.loggedResult?.units === undefined) {
                    precedingFrame.loggedResult = {
                        ...precedingFrame.loggedResult,
                        units: normalizedBolus.amount,
                    };
                }
            }
            bolusData.push(normalizedBolus);
            const provenance = createProvenance(record, lineNumber, ingestOrder, 'treatment.bolus');
            const event = createCanonicalBolusEvent({
                amount: normalizedBolus.amount,
                timestamp: normalizedBolus.timestamp,
                createdAt: normalizedBolus.timestamp,
                bucket: 'top_level',
                provenance,
            });
            if (event) {
                canonicalEvents.push(event);
            } else {
                pushDiagnostic(context, {
                    code: 'invalid_top_level_bolus',
                    message: 'Dropped treatment.bolus replay event with invalid timestamp or amount.',
                    severity: 'warning',
                    line: lineNumber,
                    ingestOrder,
                    event: record.event,
                });
            }
            continue;
        }

        if (record.event === 'treatment.temp_basal') {
            const provenance = createProvenance(record, lineNumber, ingestOrder, 'treatment.temp_basal');
            const event = createCanonicalTempBasalEvent({
                rate: record.tempBasal.rate,
                duration: record.tempBasal.duration,
                timestamp: record.tempBasal.timestamp,
                bucket: 'top_level',
                provenance,
            });
            if (event) {
                canonicalEvents.push(event);
            } else {
                pushDiagnostic(context, {
                    code: 'invalid_top_level_temp_basal',
                    message: 'Dropped treatment.temp_basal replay event with invalid timestamp, rate, or duration.',
                    severity: 'warning',
                    line: lineNumber,
                    ingestOrder,
                    event: record.event,
                });
            }
            continue;
        }

        replaySeedRecordCount += 1;
        if (replaySeedRecordCount > 1) {
            pushDiagnostic(context, {
                code: 'multiple_replay_seed_records',
                message: 'Multiple replay.seed records imported; seed history was merged deterministically.',
                severity: 'warning',
                line: lineNumber,
                ingestOrder,
                event: record.event,
            });
        }

        const normalizedSeed = normalizeReplaySeed(record, lineNumber, ingestOrder, context);
        seed.canonicalHistoryEvents.push(...normalizedSeed.canonicalHistoryEvents);
        seed.canonicalHistory24Events.push(...normalizedSeed.canonicalHistory24Events);

        if (normalizedSeed.currentTemp) {
            if (seed.currentTemp) {
                pushDiagnostic(context, {
                    code: 'replay_seed_current_temp_overridden',
                    message: 'Later replay.seed currentTemp overrides an earlier imported currentTemp.',
                    severity: 'warning',
                    line: lineNumber,
                    ingestOrder,
                    event: record.event,
                    source: normalizedSeed.source,
                });
            }
            seed.currentTemp = normalizedSeed.currentTemp;
            seed.currentTempHasSafeAnchor = normalizedSeed.currentTempHasSafeAnchor;
        }

        if (normalizedSeed.basalprofile && normalizedSeed.basalprofile.length > 0) {
            if (seed.basalprofile && seed.basalprofile.length > 0) {
                pushDiagnostic(context, {
                    code: 'replay_seed_basalprofile_overridden',
                    message: 'Later replay.seed basalprofile overrides an earlier imported basalprofile.',
                    severity: 'warning',
                    line: lineNumber,
                    ingestOrder,
                    event: record.event,
                    source: normalizedSeed.source,
                });
            }
            seed.basalprofile = normalizedSeed.basalprofile;
        }

        if (normalizedSeed.source) {
            seed.source = normalizedSeed.source;
        }
    }

    if (schemaVersionsSeen.size > 1) {
        pushDiagnostic(context, {
            code: 'mixed_schema_versions',
            message: `Imported mixed schema versions (${Array.from(schemaVersionsSeen).sort((left, right) => left - right).join(', ')}); replay fidelity downgraded.`,
            severity: 'warning',
        });
    }

    const finalReplaySeed = replaySeedRecordCount > 0
        ? buildFinalReplaySeed({
            canonicalHistoryEvents: seed.canonicalHistoryEvents,
            canonicalHistory24Events: seed.canonicalHistory24Events,
            canonicalTopLevelEvents: canonicalEvents,
            currentTemp: seed.currentTemp,
            currentTempHasSafeAnchor: seed.currentTempHasSafeAnchor,
            basalprofile: seed.basalprofile,
            source: seed.source ?? 'imported-replay-seed',
            diagnostics,
            firstFrameTime: frames[0]?.timestamp,
        })
        : undefined;

    const mergedReplayEvents = finalReplaySeed?.canonicalEvents ?? finalizeCanonicalEvents([
        ...seed.canonicalHistoryEvents,
        ...seed.canonicalHistory24Events,
        ...canonicalEvents,
    ]);

    const duplicateEventCount = mergedReplayEvents.filter((event) => event.dedupeStatus === 'duplicate').length;
    if (duplicateEventCount > 0) {
        pushDiagnostic(context, {
            code: 'duplicate_replay_events_detected',
            message: `Deduplicated ${duplicateEventCount} replay event(s) across seed/history24/top-level imports.`,
            severity: 'warning',
        });
    }

    const fidelityCoverage: ReplayFidelityCoverage = {
        schemaVersion,
        schemaVersionsSeen: Array.from(schemaVersionsSeen).sort((left, right) => left - right),
        frameCount: frames.length,
        replaySeedRecordCount,
        importedSeedHistoryCount: finalReplaySeed?.history.length ?? 0,
        importedSeedHistory24Count: finalReplaySeed?.history24.length ?? 0,
        topLevelEventCount: canonicalEvents.filter((event) => event.bucket === 'top_level').length,
        canonicalEventCount: mergedReplayEvents.length,
        keptEventCount: mergedReplayEvents.filter((event) => event.includedInMergedHistory).length,
        duplicateEventCount,
        droppedEventCount: diagnostics.filter((diagnostic) => diagnostic.code.startsWith('invalid_')).length,
        invalidTimestampCount: diagnostics.filter((diagnostic) => diagnostic.code.startsWith('invalid_')).length,
        hasReplaySeedCurrentTemp: Boolean(finalReplaySeed?.currentTemp),
        currentTempState: getCurrentTempState(finalReplaySeed),
        currentTempHasSafeAnchor: finalReplaySeed?.diagnostics.currentTempHasSafeAnchor ?? true,
        hasReplaySeedBasalProfile: Boolean(finalReplaySeed?.basalprofile?.length),
        basalProfileState: getCoverageState(Boolean(finalReplaySeed?.basalprofile?.length)),
        seedHistoryState: getCoverageState((finalReplaySeed?.history.length ?? 0) > 0),
        history24State: getCoverageState((finalReplaySeed?.history24.length ?? 0) > 0),
        tempBasalEventCount: mergedReplayEvents.filter((event) => event.includedInMergedHistory && event.kind === 'temp_basal').length,
        bolusEventCount: mergedReplayEvents.filter((event) => event.includedInMergedHistory && event.kind === 'bolus').length,
    };

    const parsedLog: ParsedAnalysisLog = {
        schemaVersion,
        frames,
        steps,
        bolusData,
        canonicalEvents: mergedReplayEvents,
        diagnostics,
        replaySeed: finalReplaySeed,
        fidelitySummary: classifyReplayFidelity({
            ...fidelityCoverage,
            diagnostics,
        }),
        replayRuntime: {
            mode: 'validation_only_unsupported',
            unsupportedReasons: [],
        },
    };

    return {
        ...parsedLog,
        replayRuntime: buildReplayRuntimeContract(parsedLog),
    };
}

function normalizeDetermineBasalOutcome(result: Record<string, unknown>, timestamp: number): LoggedDetermineBasalOutcome {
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

function normalizeReplaySeed(record: AnalysisReplaySeedRecord, line: number, ingestOrder: number, context: ParseContext): CanonicalReplaySeed {
    const source = record.replaySeed.source ?? 'imported-replay-seed';
    const canonicalHistoryEvents = normalizeCanonicalReplayHistoryList(record.replaySeed.history ?? [], 'seed.history', record, line, ingestOrder, source, context);
    const canonicalHistory24Events = normalizeCanonicalReplayHistoryList(record.replaySeed.history24 ?? [], 'seed.history24', record, line, ingestOrder, source, context);
    const normalizedBasalProfile = record.replaySeed.basalprofile?.map(normalizeBasalRate);
    const normalizedCurrentTemp = canonicalizeSeededCurrentTemp(record.replaySeed.currentTemp, {
        basalprofile: normalizedBasalProfile,
        targetTime: record.timestamp,
    });
    return {
        canonicalHistoryEvents,
        canonicalHistory24Events,
        currentTemp: normalizedCurrentTemp.currentTemp,
        currentTempHasSafeAnchor: normalizedCurrentTemp.hasSafeAnchor,
        basalprofile: normalizedBasalProfile,
        source,
    };
}

function normalizeCanonicalReplayHistoryList(
    items: ReplayHistoryItem[],
    bucket: ReplayEventBucket,
    record: AnalysisReplaySeedRecord,
    line: number,
    ingestOrder: number,
    source: string,
    context: ParseContext,
): ReplayCanonicalEvent[] {
    const canonicalEvents: ReplayCanonicalEvent[] = [];

    items.forEach((item, index) => {
        const provenance = createProvenance(record, line, ingestOrder, bucket === 'seed.history' ? 'replay.seed.history' : 'replay.seed.history24', source);
        const event = normalizeReplayHistoryItem(item, bucket, provenance);
        if (!event) {
            const diagnosticKey = [record.event, bucket, line, index].join('|');
            if (context.invalidSeedHistoryDiagnostics.has(diagnosticKey)) {
                return;
            }

            context.invalidSeedHistoryDiagnostics.add(diagnosticKey);
            pushDiagnostic(context, {
                code: 'invalid_replay_seed_history_item',
                message: `Dropped invalid ${bucket} replay event at index ${index}.`,
                severity: 'warning',
                line,
                ingestOrder,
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

function finalizeCanonicalEvents(
    canonicalEvents: ReplayCanonicalEvent[],
): ReplayCanonicalEvent[] {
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
        const includedInMergedHistory = !seen.has(event.dedupeKey);
        const dedupeStatus = includedInMergedHistory ? 'kept' : 'duplicate';
        if (includedInMergedHistory) {
            seen.add(event.dedupeKey);
        }

        return {
            ...event,
            dedupeStatus,
            includedInMergedHistory,
        };
    });
}

function buildFinalReplaySeed(input: {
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

function getCoverageState(present: boolean): ReplayCoverageState {
    return present ? 'complete' : 'missing';
}

function getCurrentTempState(replaySeed: ReplaySeed | undefined): ReplayCoverageState {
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

function createCanonicalBolusEvent(input: {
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
        provenance: input.provenance,
        historyItem,
    };
}

function createCanonicalTempBasalEvent(input: {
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
        kind: 'temp_basal',
        rate: input.rate,
        duration: input.duration,
        timestamp,
        timestampIso,
        dedupeKey: getReplayHistoryItemDedupeKey(historyItem),
        bucket: input.bucket,
        dedupeStatus: 'kept',
        includedInMergedHistory: true,
        provenance: input.provenance,
        historyItem,
    };
}

function createProvenance(
    record: AnalysisRecord,
    line: number,
    ingestOrder: number,
    source: ReplayEventProvenance['source'],
    replaySeedSource?: string,
): ReplayEventProvenance {
    return {
        source,
        rawEvent: record.event,
        schemaVersion: record.schemaVersion,
        line,
        ingestOrder,
        recordTimestamp: record.timestamp,
        replaySeedSource,
    };
}

function pushDiagnostic(context: ParseContext, diagnostic: ReplayDiagnostic): void {
    context.diagnostics.push(diagnostic);
}

function normalizeTimestamp(value: number | string): number | undefined {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : undefined;
    }

    const parsed = new Date(value).getTime();
    return Number.isFinite(parsed) ? parsed : undefined;
}

function normalizeDetermineBasalData(data: DetermineBasalData): DetermineBasalData {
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

function normalizeBasalRate(basalRate: BasalRate): BasalRate {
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

function normalizeBolusData(bolus: BolusData): BolusData {
    return {
        id: bolus.id,
        timestamp: bolus.timestamp,
        amount: bolus.amount,
        type: bolus.type,
        isBasalInsulin: bolus.isBasalInsulin,
    };
}
