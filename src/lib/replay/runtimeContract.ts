import type {
    ParsedAnalysisLog,
    ReplayCanonicalEvent,
    ReplayRuntimeContractResult,
    ReplayRuntimeSeed,
    ReplayRuntimeUnsupportedReason,
    ReplayRuntimeUnsupportedReasonCode,
} from '../types';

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
    if (!replaySeed?.currentTemp || !replaySeed.basalprofile?.length) {
        return undefined;
    }

    return {
        history: replaySeed.history,
        history24: replaySeed.history24,
        currentTemp: replaySeed.currentTemp,
        basalprofile: replaySeed.basalprofile,
        source: replaySeed.source,
    };
}

/**
 * Determines whether a parsed log is safe for exact runtime replay.
 * Unsupported logs can still feed validation reporting, but only supported logs get
 * the seed + timeline contract that the branch runner trusts.
 */
export function buildReplayRuntimeContract(parsedLog: ParsedAnalysisLog): ReplayRuntimeContractResult {
    const reasons: ReplayRuntimeUnsupportedReason[] = [];
    const replaySeed = parsedLog.replaySeed;
    const schemaVersionsSeen = parsedLog.fidelitySummary.coverage?.schemaVersionsSeen ?? [parsedLog.schemaVersion];
    const hasReplaySeedV2 = parsedLog.canonicalEvents.some(e => e.provenance.schemaVersion === 2 && e.provenance.rawEvent === 'replay.seed');

    if (!hasReplaySeedV2) {
        pushReason(reasons, 'unsupported_schema_version', 'Runtime replay requires at least one schema v2 replay.seed record.');
    }

    if (parsedLog.frames.length === 0) {
        pushReason(reasons, 'missing_replay_frames', 'Runtime replay requires at least one determine-basal frame.');
    }

    if (!replaySeed) {
        pushReason(reasons, 'missing_replay_seed', 'Runtime replay requires an imported v2 replay.seed record.');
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

    if (replaySeed && !replaySeed.diagnostics.currentTempHasSafeAnchor) {
        pushReason(reasons, 'seed_contract_invalid', 'Replay seed currentTemp does not have a safe anchor.');
    }

    if (hasSeedEventConflict(parsedLog.canonicalEvents)) {
        pushReason(reasons, 'seed_event_conflict', 'Replay seed conflicts with top-level canonical events.');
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
            schemaVersion: 2,
            frames: parsedLog.frames,
            seed: contractSeed,
            events: parsedLog.canonicalEvents.filter((event) => event.bucket === 'top_level' && event.includedInMergedHistory),
            diagnostics: parsedLog.diagnostics,
        },
    };
}
