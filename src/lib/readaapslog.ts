import { classifyReplayFidelity } from './replay/fidelity';
import { buildReplayRuntimeContract } from './replay/runtimeContract';
import type {
    AnalysisRecordV3,
    CurrentTemp,
    ImportedAnalysisSource,
    ParsedAnalysisLog,
    ParsedAnalysisRecord,
    ReplayHistoryItem,
    ReplaySeed,
    ReplaySeedPayloadV3,
    ReplayFidelityCoverage,
} from './types';
import {
    buildDefaultImportedSources,
    buildLogicalRanges,
    buildSupportedRanges,
    collectCanonicalOverlapDiagnostics,
    createEmptyAccumulator,
    dedupeCanonicalIdentityEvents,
    finalizeCanonicalEvents,
    getCoverageState,
    getCurrentTempState,
    pushDiagnostic,
    splitAnalysisRecords,
    type ParseContext,
    type RecordLocation,
} from './analysis/shared';
import { applyV3Record } from './analysis/v3Parser';
import {
    buildEarlyContinuityRanges,
    buildSemanticCheckpointRanges,
    collectEarlyContinuityDiagnostics,
    collectSemanticCheckpointValidations,
} from './replay/continuity';

const SUPPORTED_ANALYSIS_SCHEMA_VERSION = 3;

function toRuntimeHistoryItemFromV3(item: ReplaySeedPayloadV3['insulin']['history'][number]): ReplayHistoryItem | undefined {
    if (item.kind === 'bolus') {
        return {
            _type: 'Bolus',
            amount: item.amount,
            timestamp: item.timestamp,
            created_at: item.created_at,
        };
    }

    if (item.kind === 'temp_basal') {
        return {
            eventType: 'Temp Basal',
            rate: item.rate,
            duration: item.duration,
            timestamp: item.timestamp,
        };
    }

    return undefined;
}

function buildReplaySeedFromBootstrapSeed(payload: ReplaySeedPayloadV3, currentTempHasSafeAnchor: boolean): ReplaySeed {
    const history = payload.insulin.history
        .map(toRuntimeHistoryItemFromV3)
        .filter((item): item is ReplayHistoryItem => item !== undefined);
    const history24 = payload.insulin.history24
        .map(toRuntimeHistoryItemFromV3)
        .filter((item): item is ReplayHistoryItem => item !== undefined);
    const currentTemp: CurrentTemp | undefined = payload.insulin.currentTemp;
    const basalprofile = payload.profile.basalprofile;

    return {
        history,
        history24,
        currentTemp,
        basalprofile,
        source: payload.source,
        diagnostics: {
            missing: [
                ...(history.length > 0 ? [] : ['seed_history']),
                ...(history24.length > 0 ? [] : ['history24']),
                ...(basalprofile?.length ? [] : ['basalprofile']),
            ],
            warnings: [],
            dedupedEvents: 0,
            invalidEvents: 0,
            currentTempHasSafeAnchor,
        },
    };
}

function parseRecord(text: string): ParsedAnalysisRecord {
    return JSON.parse(text) as ParsedAnalysisRecord;
}

export function parseImportedLog(importedSources: readonly ImportedAnalysisSource[]): ParsedAnalysisLog {
    const diagnostics = [] as ParsedAnalysisLog['diagnostics'];
    const schemaVersionsSeen = new Set<3>();
    const context: ParseContext = { diagnostics, invalidSeedHistoryDiagnostics: new Set() };
    const accumulator = createEmptyAccumulator();

    let schemaVersion: 3 = 3;
    let ingestOrder = 0;

    const orderedSources = [...importedSources].toSorted((left, right) => left.order - right.order);

    for (const parsedLine of splitAnalysisRecords(orderedSources)) {
        const record = parseRecord(parsedLine.text);
        schemaVersionsSeen.add(record.schemaVersion);

        if (record.schemaVersion !== SUPPORTED_ANALYSIS_SCHEMA_VERSION) {
            throw new Error(`Unsupported analysis log schema version: ${record.schemaVersion}. analysis.log v3 is required.`);
        }

        ingestOrder += 1;

        const location: RecordLocation = {
            line: parsedLine.lineNumber,
            ingestOrder,
            sourceName: parsedLine.sourceName,
            sourceOrder: parsedLine.sourceOrder,
        };

        applyV3Record(record as AnalysisRecordV3, accumulator, location, context);
    }

    const finalReplaySeed = accumulator.bootstrapSeed
        ? buildReplaySeedFromBootstrapSeed(accumulator.bootstrapSeed.payload, accumulator.seed.currentTempHasSafeAnchor)
        : undefined;

    const mergedReplayEvents = finalizeCanonicalEvents([
        ...accumulator.seed.canonicalHistoryEvents,
        ...accumulator.seed.canonicalHistory24Events,
        ...accumulator.canonicalEvents,
    ]);

    diagnostics.push(
        ...collectCanonicalOverlapDiagnostics([
            ...mergedReplayEvents,
            ...accumulator.loopEvents,
            ...accumulator.fixedEvents,
            ...accumulator.glucoseEvents,
            ...accumulator.pumpEnactEvents,
        ]),
    );

    const dedupedLoopEvents = dedupeCanonicalIdentityEvents(accumulator.loopEvents);
    const dedupedFixedEvents = dedupeCanonicalIdentityEvents(accumulator.fixedEvents);
    const dedupedGlucoseEvents = dedupeCanonicalIdentityEvents(accumulator.glucoseEvents);
    const dedupedPumpEnactEvents = dedupeCanonicalIdentityEvents(accumulator.pumpEnactEvents);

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
        frameCount: accumulator.frames.length,
        replaySeedRecordCount: accumulator.replaySeedRecordCount,
        importedSeedHistoryCount: finalReplaySeed?.history.length ?? 0,
        importedSeedHistory24Count: finalReplaySeed?.history24.length ?? 0,
        topLevelEventCount: accumulator.canonicalEvents.filter((event: typeof accumulator.canonicalEvents[number]) => event.bucket === 'top_level').length,
        canonicalEventCount: mergedReplayEvents.length,
        keptEventCount: mergedReplayEvents.filter((event: typeof mergedReplayEvents[number]) => event.includedInMergedHistory).length,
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
        tempBasalEventCount: mergedReplayEvents.filter((event: typeof mergedReplayEvents[number]) => event.includedInMergedHistory && event.kind === 'temp_basal').length,
        bolusEventCount: mergedReplayEvents.filter((event: typeof mergedReplayEvents[number]) => event.includedInMergedHistory && event.kind === 'bolus').length,
    };

    const timelineBoundaryTimestamps = [
        ...accumulator.frames.map((frame) => frame.timestamp),
        ...dedupedLoopEvents.map((event) => event.timestamp),
        ...dedupedFixedEvents.map((event) => event.timestamp),
        ...dedupedGlucoseEvents.map((event) => event.timestamp),
        ...dedupedPumpEnactEvents.map((event) => event.timestamp),
        ...(accumulator.bootstrapSeed ? [accumulator.bootstrapSeed.timestamp] : []),
        ...accumulator.checkpointSeeds.map((seed) => seed.timestamp),
    ];
    const logicalRanges = buildLogicalRanges(orderedSources, timelineBoundaryTimestamps);
    const continuityDiagnostics = collectEarlyContinuityDiagnostics({
        schemaVersion,
        importedSources: orderedSources,
        logicalRanges,
        supportedRanges: [],
        frames: accumulator.frames,
        steps: accumulator.steps,
        bolusData: accumulator.bolusData,
        canonicalEvents: mergedReplayEvents,
        loopEvents: dedupedLoopEvents,
        fixedEvents: dedupedFixedEvents,
        glucoseEvents: dedupedGlucoseEvents,
        pumpEnactEvents: dedupedPumpEnactEvents,
        bootstrapSeed: accumulator.bootstrapSeed,
        checkpointSeeds: accumulator.checkpointSeeds,
        checkpointValidations: [],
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
    });
    diagnostics.push(...continuityDiagnostics);

    const parsedLog: ParsedAnalysisLog = {
        schemaVersion,
        importedSources: orderedSources,
        logicalRanges,
        supportedRanges: [],
        frames: accumulator.frames,
        steps: accumulator.steps,
        bolusData: accumulator.bolusData,
        canonicalEvents: mergedReplayEvents,
        loopEvents: dedupedLoopEvents,
        fixedEvents: dedupedFixedEvents,
        glucoseEvents: dedupedGlucoseEvents,
        pumpEnactEvents: dedupedPumpEnactEvents,
        bootstrapSeed: accumulator.bootstrapSeed,
        checkpointSeeds: accumulator.checkpointSeeds,
        checkpointValidations: [],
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

    const initialReplayRuntime = buildReplayRuntimeContract(parsedLog);
    const earlySupportedRanges = buildEarlyContinuityRanges({
        ...parsedLog,
        replayRuntime: initialReplayRuntime,
        supportedRanges: buildSupportedRanges(logicalRanges, initialReplayRuntime),
    });
    const checkpointValidations = collectSemanticCheckpointValidations({
        ...parsedLog,
        replayRuntime: initialReplayRuntime,
        supportedRanges: earlySupportedRanges,
    });
    const checkpointDiagnostics = checkpointValidations.flatMap((validation) => validation.conflictDiagnostics);
    diagnostics.push(...checkpointDiagnostics);
    const supportedRanges = buildSemanticCheckpointRanges({
        ...parsedLog,
        checkpointValidations,
        diagnostics,
        replayRuntime: initialReplayRuntime,
        supportedRanges: earlySupportedRanges,
    }, checkpointValidations);
    const replayRuntime = buildReplayRuntimeContract({
        ...parsedLog,
        checkpointValidations,
        diagnostics,
        supportedRanges,
    });

    return {
        ...parsedLog,
        checkpointValidations,
        replayRuntime,
        supportedRanges,
    };
}

export function parseLog(log: string): ParsedAnalysisLog {
    return parseImportedLog(buildDefaultImportedSources(log));
}
