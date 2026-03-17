import type {
    ParsedAnalysisLog,
    ReplayCanonicalEvent,
    ReplayRuntimeSupportedLoopEvent,
    ReplayRuntimeContractResult,
    ReplayRuntimeUnsupportedReason,
    ReplayRuntimeUnsupportedReasonCode,
} from '../types';
import { buildRuntimeSeedFromCheckpoint } from '../replayHistory';

function buildEventIdentityRef(event: ReplayCanonicalEvent): string | undefined {
    return event.targetEntityId ?? event.entityId;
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
function getLifecycleOccurrenceTime(event: ReplayCanonicalEvent): number {
    if (event.lifecycle === 'active') {
        return event.timestamp;
    }

    return event.provenance.recordTimestamp ?? event.timestamp;
}

function hasSeedEventConflict(events: readonly ReplayCanonicalEvent[], bootstrapTimestamp: number | undefined): boolean {
    const seedEvents = events.filter((event) => event.bucket !== 'top_level' && event.includedInMergedHistory);
    const topLevelEvents = events.filter((event) => event.bucket === 'top_level' && event.includedInMergedHistory);
    const topLevelIndex = new Map<string, Set<string>>();
    const activeTopLevelIndex = new Map<string, Set<string>>();
    const lifecycleConflictIndex = new Map<string, Set<string>>();
    const nonActiveTopLevelIndex = new Map<string, Set<string>>();

    for (const event of topLevelEvents) {
        const key = `${event.kind}|${event.timestamp}`;
        const dedupeKeys = topLevelIndex.get(key) ?? new Set<string>();
        dedupeKeys.add(event.dedupeKey);
        topLevelIndex.set(key, dedupeKeys);

        if (event.lifecycle === 'active') {
            const activeDedupeKeys = activeTopLevelIndex.get(key) ?? new Set<string>();
            activeDedupeKeys.add(event.dedupeKey);
            activeTopLevelIndex.set(key, activeDedupeKeys);
        }

        if (event.lifecycle !== 'active') {
            const conflictTime = getLifecycleOccurrenceTime(event);
            if (bootstrapTimestamp !== undefined && conflictTime > bootstrapTimestamp) {
                continue;
            }

            const lifecycleKeys = lifecycleConflictIndex.get(key) ?? new Set<string>();
            const conflictIdentityKey = buildEventIdentityRef(event);
            if (conflictIdentityKey) {
                lifecycleKeys.add(conflictIdentityKey);
            }
            lifecycleConflictIndex.set(key, lifecycleKeys);

            const nonActiveDedupeKeys = nonActiveTopLevelIndex.get(key) ?? new Set<string>();
            nonActiveDedupeKeys.add(event.dedupeKey);
            nonActiveTopLevelIndex.set(key, nonActiveDedupeKeys);
        }
    }

    for (const seedEvent of seedEvents) {
        const key = `${seedEvent.kind}|${seedEvent.timestamp}`;
        const lifecycleConflictKeys = lifecycleConflictIndex.get(key);
        const seedIdentityKey = buildEventIdentityRef(seedEvent);
        if (seedIdentityKey && lifecycleConflictKeys?.has(seedIdentityKey)) {
            return true;
        }

        // Without a stable shared identity, same-timestamp overlap alone is not enough
        // to prove the top-level record invalidates the seeded treatment story. Only a
        // direct same-identity lifecycle change should downgrade exact replay support.
        if (!seedIdentityKey
            && nonActiveTopLevelIndex.get(key)?.has(seedEvent.dedupeKey)
            && !activeTopLevelIndex.get(key)?.has(seedEvent.dedupeKey)) {
            return true;
        }
    }

    return false;
}

/** Narrows the parsed replay seed to the subset the runtime branch runner requires. */


function hasCheckpointConflict(parsedLog: ParsedAnalysisLog): boolean {
    return parsedLog.checkpointValidations.some((validation) => !validation.matched);
}

function isRuntimeSupportedLoopEvent(
    event: ParsedAnalysisLog['loopEvents'][number],
): event is ReplayRuntimeSupportedLoopEvent {
    return (event.kind === 'bolus' || event.kind === 'temp_basal') && event.lifecycle === 'active';
}

/**
 * Exact runtime replay only implements bolus and temp-basal loop families today.
 * Lifecycle variants of those families are still parseable and can coexist with the
 * active-only runtime contract, so they should not downgrade admission by themselves.
 */
function isRuntimeImplementedLoopFamily(
    event: ParsedAnalysisLog['loopEvents'][number],
): boolean {
    return event.kind === 'bolus' || event.kind === 'temp_basal';
}

/**
 * Determines whether a parsed log is safe for exact runtime replay.
 * Unsupported logs can still feed validation reporting, but only supported logs get
 * the seed + timeline contract that the branch runner trusts.
 */
export function buildReplayRuntimeContract(parsedLog: ParsedAnalysisLog): ReplayRuntimeContractResult {
    const reasons: ReplayRuntimeUnsupportedReason[] = [];
    const bootstrapSeed = parsedLog.bootstrapSeed;
    const runtimeSeedBuild = buildRuntimeSeedFromCheckpoint(bootstrapSeed, {
        currentTempCoverageHasSafeAnchor: parsedLog.fidelitySummary.coverage?.currentTempHasSafeAnchor ?? true,
    });
    const unsupportedLoopEvents = parsedLog.loopEvents.filter((event) => !isRuntimeImplementedLoopFamily(event));

    if (parsedLog.frames.length === 0) {
        pushReason(reasons, 'missing_replay_frames', 'Runtime replay requires at least one determine-basal frame.');
    }

    if (!bootstrapSeed) {
        pushReason(reasons, 'missing_replay_seed', 'Runtime replay requires an imported v3 replay.seed record.');
    }

    if (!bootstrapSeed?.payload.insulin.history.length) {
        pushReason(reasons, 'missing_seed_insulin_history', 'Replay seed insulin history is required for runtime replay.');
    }
    if (!bootstrapSeed?.payload.insulin.history24.length) {
        pushReason(reasons, 'missing_seed_insulin_history24h', 'Replay seed insulin history24h is required for runtime replay.');
    }
    if (!bootstrapSeed?.payload.insulin.currentTemp) {
        pushReason(reasons, 'missing_seed_insulin_current_temp', 'Replay seed insulin currentTemp is required for runtime replay.');
    }
    if (!bootstrapSeed?.payload.profile.basalprofile?.length) {
        pushReason(reasons, 'missing_seed_profile_basal_schedule', 'Replay seed profile basal schedule is required for runtime replay.');
    }
    if (!bootstrapSeed?.payload.profile?.profile) {
        pushReason(reasons, 'missing_seed_profile_snapshot', 'Replay seed effective profile snapshot is required for runtime replay.');
    }
    if (!bootstrapSeed?.payload.runningMode) {
        pushReason(reasons, 'missing_seed_running_mode', 'Replay seed running mode is required for runtime replay.');
    }
    const hasSeedGlucoseAnchor = Boolean(
        bootstrapSeed?.payload.glucose.glucoseStatus
        || bootstrapSeed?.payload.glucose.history.some((sample) => sample.time <= bootstrapSeed.payload.glucose.atTime),
    );
    if (!hasSeedGlucoseAnchor) {
        pushReason(reasons, 'missing_seed_glucose_anchor', 'Replay seed needs a glucoseStatus or latest glucose history sample at or before the seed time.');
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

    if (bootstrapSeed) {
        const coverage = bootstrapSeed.coverage;
        if (coverage.insulinHistory !== 'complete' || coverage.insulinHistory24h !== 'complete' || coverage.currentTemp !== 'complete' || coverage.basalProfile !== 'complete') {
            pushReason(reasons, 'insufficient_v3_coverage', 'Replay seed coverage must be complete for insulin history, history24, current temp, and basal profile.');
        }
    }

    if (bootstrapSeed && !runtimeSeedBuild.currentTempHasSafeAnchor) {
        pushReason(reasons, 'seed_contract_invalid', 'Replay seed currentTemp does not have a safe anchor.');
    }

    if (hasSeedEventConflict(parsedLog.canonicalEvents, bootstrapSeed?.timestamp)) {
        pushReason(reasons, 'seed_event_conflict', 'Replay seed conflicts with top-level canonical events.');
    }

    if (
        parsedLog.supportedRanges.some((range) => range.reasons.some((reason) => reason.code === 'continuity_conflict'))
        || parsedLog.diagnostics.some((diagnostic) => diagnostic.code === 'checkpoint_reason_requires_split')
        || hasCheckpointConflict(parsedLog)
    ) {
        pushReason(reasons, 'continuity_conflict', 'Imported sources contain a continuity conflict that downgrades part of the range.');
    }

    const contractSeed = runtimeSeedBuild.seed;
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
