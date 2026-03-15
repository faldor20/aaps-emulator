import type {
    ParsedAnalysisLog,
    ReplayActiveExtendedBolusV3,
    ReplayCanonicalEvent,
    ReplayInsulinHistoryExtendedBolusEntryV3,
    ReplayRuntimeSupportedLoopEvent,
    ReplayRuntimeContractResult,
    ReplayRuntimeSeed,
    ReplayRuntimeUnsupportedReason,
    ReplayRuntimeUnsupportedReasonCode,
} from '../types';

function activeExtendedBolusToHistoryEntry(
    activeExtendedBolus: ReplayActiveExtendedBolusV3,
): ReplayInsulinHistoryExtendedBolusEntryV3 {
    return {
        kind: 'extended_bolus',
        entityId: activeExtendedBolus.entityId,
        timestamp: new Date(activeExtendedBolus.startTime).toISOString(),
        amount: activeExtendedBolus.amount,
        duration: activeExtendedBolus.duration,
        isEmulatingTempBasal: activeExtendedBolus.isEmulatingTempBasal,
    };
}

/** Adds a runtime-support failure once while preserving the first wording used. */
function pushReason(
    reasons: ReplayRuntimeUnsupportedReason[],
    code: ReplayRuntimeUnsupportedReasonCode,
    message: string,
): void {
    if (reasons.some((reason) => reason.code === code)) {
        return;
    }

    reasons.push({ code, message });
}

/**
 * Rejects logs where the replay seed and top-level events disagree about insulin
 * history at the same timestamp. Runtime replay needs one deterministic treatment story.
 */
function hasSeedEventConflict(events: readonly ReplayCanonicalEvent[]): boolean {
    const seedEvents = events.filter((event) => event.bucket !== 'top_level' && event.includedInMergedHistory);
    const topLevelEvents = events.filter((event) => event.bucket === 'top_level' && event.includedInMergedHistory);
    const topLevelIndex = new Map<string, ReplayCanonicalEvent[]>();

    for (const event of topLevelEvents) {
        const key = `${event.kind}|${event.timestamp}`;
        const matches = topLevelIndex.get(key);
        if (matches) {
            matches.push(event);
        } else {
            topLevelIndex.set(key, [event]);
        }
    }

    for (const seedEvent of seedEvents) {
        const candidates = topLevelIndex.get(`${seedEvent.kind}|${seedEvent.timestamp}`) ?? [];
        if (candidates.some((candidate) => candidate.dedupeKey !== seedEvent.dedupeKey)) {
            return true;
        }
    }

    return false;
}

/** Narrows the parsed replay seed to the subset the runtime branch runner requires. */
function buildRuntimeSeed(parsedLog: ParsedAnalysisLog): ReplayRuntimeSeed | undefined {
    const replaySeed = parsedLog.replaySeed;
    const bootstrapSeed = parsedLog.bootstrapSeed;
    if (!replaySeed?.currentTemp || !replaySeed.basalprofile?.length || !bootstrapSeed) {
        return undefined;
    }

    const activeExtendedBolus = bootstrapSeed.payload.insulin.activeExtendedBolus;
    const activeExtendedBolusEntry = activeExtendedBolus
        ? activeExtendedBolusToHistoryEntry(activeExtendedBolus)
        : undefined;

    const history = activeExtendedBolusEntry
        ? [activeExtendedBolusEntry, ...replaySeed.history]
        : replaySeed.history;
    const history24 = activeExtendedBolusEntry
        ? [activeExtendedBolusEntry, ...replaySeed.history24]
        : replaySeed.history24;

    return {
        history,
        history24,
        currentTemp: replaySeed.currentTemp,
        basalprofile: replaySeed.basalprofile,
        profile: bootstrapSeed.payload.profile,
        glucose: {
            ...bootstrapSeed.payload.glucose,
            history: bootstrapSeed.payload.glucose.history ?? [],
        },
        meals: {
            ...bootstrapSeed.payload.meals,
            entries: bootstrapSeed.payload.meals.entries ?? [],
        },
        tempTargets: {
            active: bootstrapSeed.payload.tempTargets.active,
            history: bootstrapSeed.payload.tempTargets.history ?? [],
        },
        runningMode: bootstrapSeed.payload.runningMode,
        source: replaySeed.source,
    };
}

function hasCheckpointConflict(parsedLog: ParsedAnalysisLog): boolean {
    return parsedLog.checkpointValidations.some((validation) => !validation.matched);
}

function isRuntimeSupportedLoopEvent(
    event: ParsedAnalysisLog['loopEvents'][number],
): event is ReplayRuntimeSupportedLoopEvent {
    return event.kind === 'bolus' || event.kind === 'temp_basal';
}

/**
 * Determines whether a parsed log is safe for exact runtime replay.
 * Unsupported logs can still feed validation reporting, but only supported logs get
 * the seed + timeline contract that the branch runner trusts.
 */
export function buildReplayRuntimeContract(parsedLog: ParsedAnalysisLog): ReplayRuntimeContractResult {
    const reasons: ReplayRuntimeUnsupportedReason[] = [];
    const replaySeed = parsedLog.replaySeed;
    const unsupportedLoopEvents = parsedLog.loopEvents.filter((event) => !isRuntimeSupportedLoopEvent(event));

    if (parsedLog.frames.length === 0) {
        pushReason(reasons, 'missing_replay_frames', 'Runtime replay requires at least one determine-basal frame.');
    }

    if (!replaySeed) {
        pushReason(reasons, 'missing_replay_seed', 'Runtime replay requires an imported v3 replay.seed record.');
    }

    if (!replaySeed?.history.length) {
        pushReason(reasons, 'missing_seed_history', 'Replay seed history is required for runtime replay.');
    }
    if (!replaySeed?.history24.length) {
        pushReason(reasons, 'missing_seed_history24', 'Replay seed history24 is required for runtime replay.');
    }
    if (!replaySeed?.currentTemp) {
        pushReason(reasons, 'missing_seed_current_temp', 'Replay seed currentTemp is required for runtime replay.');
    }
    if (!replaySeed?.basalprofile?.length) {
        pushReason(reasons, 'missing_seed_basalprofile', 'Replay seed basal profile is required for runtime replay.');
    }
    if (!parsedLog.bootstrapSeed?.payload.profile?.profile) {
        pushReason(reasons, 'missing_seed_profile_snapshot', 'Replay seed effective profile snapshot is required for runtime replay.');
    }
    if (!parsedLog.bootstrapSeed?.payload.runningMode) {
        pushReason(reasons, 'missing_seed_running_mode', 'Replay seed running mode is required for runtime replay.');
    }
    if (unsupportedLoopEvents.length > 0) {
        pushReason(reasons, 'unsupported_v3_event_family', 'Imported v3 loop event families exceed the current runtime implementation; exact replay does not yet support every loop stream.');
    }
    const requiredLoopKinds = new Set<Extract<typeof parsedLog.loopEvents[number]['kind'], 'bolus' | 'temp_basal'>>(['bolus', 'temp_basal']);
    const runtimeLoopKinds = new Set(parsedLog.loopEvents.map((event) => event.kind));
    for (const kind of requiredLoopKinds) {
        if (!runtimeLoopKinds.has(kind)) {
            pushReason(reasons, 'missing_required_v3_event_stream', `Runtime replay requires a v3 ${kind} event stream.`);
        }
    }

    if (parsedLog.bootstrapSeed) {
        const coverage = parsedLog.bootstrapSeed.coverage;
        if (coverage.insulinHistory !== 'complete' || coverage.insulinHistory24h !== 'complete' || coverage.currentTemp !== 'complete' || coverage.basalProfile !== 'complete') {
            pushReason(reasons, 'insufficient_v3_coverage', 'Replay seed coverage must be complete for insulin history, history24, current temp, and basal profile.');
        }
    }

    if (replaySeed && !replaySeed.diagnostics.currentTempHasSafeAnchor) {
        pushReason(reasons, 'seed_contract_invalid', 'Replay seed currentTemp does not have a safe anchor.');
    }

    if (hasSeedEventConflict(parsedLog.canonicalEvents)) {
        pushReason(reasons, 'seed_event_conflict', 'Replay seed conflicts with top-level canonical events.');
    }

    if (
        parsedLog.supportedRanges.some((range) => range.reasons.some((reason) => reason.code === 'continuity_conflict'))
        || parsedLog.diagnostics.some((diagnostic) => diagnostic.code === 'checkpoint_reason_requires_split')
        || hasCheckpointConflict(parsedLog)
    ) {
        pushReason(reasons, 'continuity_conflict', 'Imported sources contain a continuity conflict that downgrades part of the range.');
    }

    const contractSeed = buildRuntimeSeed(parsedLog);
    if (reasons.length === 0 && !contractSeed) {
        pushReason(reasons, 'seed_contract_invalid', 'Replay seed failed runtime contract validation.');
    }

    if (reasons.length > 0 || !contractSeed) {
        return {
            mode: 'validation_only_unsupported',
            unsupportedReasons: reasons,
        };
    }

    return {
        mode: 'exact_replay_supported',
        unsupportedReasons: [],
        contract: {
            schemaVersion: 3,
            frames: parsedLog.frames,
            seed: contractSeed,
            loopEvents: parsedLog.loopEvents.filter(isRuntimeSupportedLoopEvent),
            fixedEvents: parsedLog.fixedEvents,
            glucoseEvents: parsedLog.glucoseEvents,
            pumpEnactEvents: parsedLog.pumpEnactEvents,
            checkpoints: parsedLog.checkpointSeeds,
            checkpointValidations: parsedLog.checkpointValidations,
            ranges: parsedLog.supportedRanges,
            diagnostics: parsedLog.diagnostics,
        },
    };
}
