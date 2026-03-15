import type {
    AutoISFProfile,
    ParsedAnalysisLog,
    CurrentTemp,
    ReplayCheckpointComparisonKind,
    ReplayCheckpointValidation,
    ReplayDiagnostic,
    ReplayRuntimeSupportedLoopEvent,
    ReplayRuntimeSeed,
    ReplayRuntimeUnsupportedReason,
    ReplaySeedCheckpoint,
    ReplaySupportedRange,
} from '../types';
import { buildCheckpointRuntimeSnapshot } from './branchRunner';
import { buildNeutralCurrentTemp, buildRuntimeSeedFromCheckpoint, canonicalizeSeededCurrentTemp } from '../replayHistory';
import { buildReplayTimelineFromLoopEvents } from './timeline';

const CONTINUITY_REASON_REQUIRES_SPLIT = new Set([
    'app_restart',
    'pump_reconnect',
    'data_gap',
    'insulin_config_change',
]);

const FRAME_GAP_THRESHOLD_MS = 15 * 60_000;
const GLUCOSE_GAP_THRESHOLD_MS = 15 * 60_000;
const TREATMENT_GAP_THRESHOLD_MS = 6 * 60 * 60_000;

function pushDiagnostic(diagnostics: ReplayDiagnostic[], diagnostic: ReplayDiagnostic): void {
    diagnostics.push(diagnostic);
}

function buildRangeReason(message: string): ReplayRuntimeUnsupportedReason {
    return {
        code: 'continuity_conflict',
        message,
    };
}

function stableStringify(value: unknown): string {
    if (Array.isArray(value)) {
        return `[${value.map((item) => stableStringify(item)).join(',')}]`;
    }

    if (value && typeof value === 'object') {
        const entries = Object.entries(value as Record<string, unknown>)
            .sort(([left], [right]) => left.localeCompare(right))
            .map(([key, nestedValue]) => `${JSON.stringify(key)}:${stableStringify(nestedValue)}`);
        return `{${entries.join(',')}}`;
    }

    return JSON.stringify(value);
}

function dedupeReasons(reasons: readonly ReplayRuntimeUnsupportedReason[]): ReplayRuntimeUnsupportedReason[] {
    const seen = new Set<string>();
    const deduped: ReplayRuntimeUnsupportedReason[] = [];

    for (const reason of reasons) {
        const key = `${reason.code}|${reason.message}`;
        if (seen.has(key)) {
            continue;
        }

        seen.add(key);
        deduped.push(reason);
    }

    return deduped;
}

function sortCheckpoints(checkpoints: readonly ReplaySeedCheckpoint[]): ReplaySeedCheckpoint[] {
    return [...checkpoints].sort((left, right) => {
        if (left.timestamp !== right.timestamp) {
            return left.timestamp - right.timestamp;
        }

        return left.provenance.ingestOrder - right.provenance.ingestOrder;
    });
}


export function buildEarlyContinuityRanges(parsedLog: ParsedAnalysisLog): ReplaySupportedRange[] {
    const baseRange = parsedLog.logicalRanges[0];
    const baselineRange = parsedLog.supportedRanges[0];
    if (!baseRange || !baselineRange) {
        return parsedLog.supportedRanges;
    }

    if (parsedLog.checkpointSeeds.length === 0) {
        return parsedLog.supportedRanges;
    }

    const ranges: ReplaySupportedRange[] = [];
    let currentStart = baseRange.startTime;
    let currentMode = baselineRange.mode;
    let currentReasons = [...baselineRange.reasons];
    const sourceSpan = [...baseRange.sourceSpan];

    for (const checkpoint of sortCheckpoints(parsedLog.checkpointSeeds)) {
        const splitReason = getCheckpointSplitReason(checkpoint, parsedLog);
        if (!splitReason) {
            continue;
        }

        if (currentStart === undefined || checkpoint.timestamp > currentStart) {
            ranges.push({
                startTime: currentStart,
                endTime: checkpoint.timestamp,
                sourceSpan,
                mode: currentMode,
                reasons: dedupeReasons(currentReasons),
            });
        }

        currentStart = checkpoint.timestamp;
        currentMode = 'validation_only_unsupported';
        currentReasons = dedupeReasons([...currentReasons, buildRangeReason(splitReason)]);
    }

    if (ranges.length === 0 && currentMode === baselineRange.mode && currentReasons.length === baselineRange.reasons.length) {
        return parsedLog.supportedRanges;
    }

    ranges.push({
        startTime: currentStart,
        endTime: baseRange.endTime,
        sourceSpan,
        mode: currentMode,
        reasons: dedupeReasons(currentReasons),
    });

    return ranges.filter((range, index, allRanges) => {
        if (range.startTime === range.endTime) {
            const previous = allRanges[index - 1];
            return previous === undefined;
        }

        return true;
    });
}

function buildRuntimeSeedForCheckpointValidation(parsedLog: ParsedAnalysisLog): ReplayRuntimeSeed | undefined {
    return buildRuntimeSeedFromCheckpoint(parsedLog.bootstrapSeed).seed;
}

function createCheckpointDiagnostic(
    checkpoint: ReplaySeedCheckpoint,
    code: ReplayDiagnostic['code'],
    message: string,
): ReplayDiagnostic {
    return {
        code,
        message,
        severity: 'warning',
        line: checkpoint.provenance.line,
        ingestOrder: checkpoint.provenance.ingestOrder,
        event: checkpoint.provenance.rawEvent,
        source: checkpoint.provenance.source,
        sourceName: checkpoint.provenance.sourceName,
        sourceOrder: checkpoint.provenance.sourceOrder,
    };
}

function compareActiveTemp(checkpoint: ReplaySeedCheckpoint, replayedState: ReturnType<typeof buildCheckpointRuntimeSnapshot>): ReplayDiagnostic | undefined {
    const checkpointTemp = canonicalizeSemanticCurrentTemp(
        canonicalizeCheckpointCurrentTemp(checkpoint),
        checkpoint.payload.profile,
        checkpoint.timestamp,
    );
    if (!checkpointTemp) {
        return undefined;
    }

    const replayedTemp = canonicalizeSemanticCurrentTemp(
        replayedState.activeTemp,
        replayedState.effectiveProfile,
        checkpoint.timestamp,
    ) ?? replayedState.activeTemp;
    const tempMatches = checkpointTemp.duration === replayedTemp.duration
        && checkpointTemp.rate === replayedTemp.rate
        && checkpointTemp.temp === replayedTemp.temp;
    if (tempMatches) {
        return undefined;
    }

    return createCheckpointDiagnostic(
        checkpoint,
        'checkpoint_temp_conflict',
        `Checkpoint active temp conflicts at ${new Date(checkpoint.timestamp).toISOString()}: expected rate ${checkpointTemp.rate} for ${checkpointTemp.duration}m, replayed ${replayedTemp.rate} for ${replayedTemp.duration}m.`,
    );
}

/**
 * Checkpoint comparisons care about insulin semantics, not whether a neutral temp is
 * represented as an explicit temp command or as no active temp at all. Canonicalize
 * rate-equal-to-schedule temps so continuity checks only flag real insulin drift.
 */
function canonicalizeSemanticCurrentTemp(
    currentTemp: CurrentTemp | undefined,
    profile: { basalprofile: AutoISFProfile['basalprofile']; current_basal: AutoISFProfile['current_basal'] },
    timestamp: number,
): CurrentTemp | undefined {
    if (!currentTemp) {
        return undefined;
    }

    const neutralTemp = buildNeutralCurrentTemp({
        basalprofile: profile.basalprofile,
        current_basal: profile.current_basal,
    } as AutoISFProfile, timestamp, profile.basalprofile);

    if (currentTemp.temp === neutralTemp.temp && currentTemp.rate === neutralTemp.rate) {
        return neutralTemp;
    }

    return currentTemp;
}

function canonicalizeCheckpointCurrentTemp(checkpoint: ReplaySeedCheckpoint): CurrentTemp | undefined {
    return canonicalizeSeededCurrentTemp(checkpoint.payload.insulin.currentTemp, {
        basalprofile: checkpoint.payload.profile.basalprofile,
        currentBasal: checkpoint.payload.profile.current_basal,
        targetTime: checkpoint.timestamp,
    }).currentTemp;
}

function buildProfileComparisonValue(checkpoint: ReplaySeedCheckpoint): string {
    return stableStringify({
        basalprofile: checkpoint.payload.profile.basalprofile,
        current_basal: checkpoint.payload.profile.current_basal,
        target_bg: checkpoint.payload.profile.target_bg,
        min_bg: checkpoint.payload.profile.min_bg,
        max_bg: checkpoint.payload.profile.max_bg,
        sens: checkpoint.payload.profile.sens,
        carb_ratio: checkpoint.payload.profile.carb_ratio,
        dia: checkpoint.payload.profile.dia,
        insulinModel: checkpoint.payload.profile.insulinModel,
        insulinPeakTime: checkpoint.payload.profile.insulinPeakTime,
        useCustomPeakTime: checkpoint.payload.profile.useCustomPeakTime,
        profile: checkpoint.payload.profile.profile,
        activeProfileSwitch: checkpoint.payload.profile.activeProfileSwitch,
    });
}

function buildReplayedProfileComparisonValue(replayedState: ReturnType<typeof buildCheckpointRuntimeSnapshot>): string {
    return stableStringify({
        basalprofile: replayedState.effectiveProfile.basalprofile,
        current_basal: replayedState.effectiveProfile.current_basal,
        target_bg: replayedState.effectiveProfile.target_bg,
        min_bg: replayedState.effectiveProfile.min_bg,
        max_bg: replayedState.effectiveProfile.max_bg,
        sens: replayedState.effectiveProfile.sens,
        carb_ratio: replayedState.effectiveProfile.carb_ratio,
        dia: replayedState.effectiveProfile.dia,
        insulinModel: replayedState.effectiveProfile.insulinModel,
        insulinPeakTime: replayedState.effectiveProfile.insulinPeakTime,
        useCustomPeakTime: replayedState.effectiveProfile.useCustomPeakTime,
        profile: replayedState.effectiveProfile.profile,
        activeProfileSwitch: replayedState.activeProfileSwitch,
    });
}

function compareEffectiveProfile(checkpoint: ReplaySeedCheckpoint, replayedState: ReturnType<typeof buildCheckpointRuntimeSnapshot>): ReplayDiagnostic | undefined {
    if (buildProfileComparisonValue(checkpoint) === buildReplayedProfileComparisonValue(replayedState)) {
        return undefined;
    }

    return createCheckpointDiagnostic(
        checkpoint,
        'checkpoint_profile_conflict',
        `Checkpoint effective profile conflicts at ${new Date(checkpoint.timestamp).toISOString()}.`,
    );
}

function compareActiveExtendedBolus(checkpoint: ReplaySeedCheckpoint): ReplayDiagnostic | undefined {
    const expected = checkpoint.payload.insulin.activeExtendedBolus;
    if (!expected) {
        return undefined;
    }

    return createCheckpointDiagnostic(
        checkpoint,
        'checkpoint_extended_bolus_conflict',
        `Checkpoint active extended bolus cannot be validated exactly at ${new Date(checkpoint.timestamp).toISOString()}; runtime snapshot support remains conservative and downgrades later ranges.`,
    );
}

function hasResolvedExtendedBolusByCheckpoint(
    parsedLog: ParsedAnalysisLog,
    checkpoint: ReplaySeedCheckpoint,
): boolean {
    const checkpointActiveExtendedBolus = checkpoint.payload.insulin.activeExtendedBolus;
    if (!checkpointActiveExtendedBolus?.entityId) {
        return false;
    }

    return parsedLog.loopEvents.some((event) => event.kind === 'extended_bolus'
        && (event.entityId === checkpointActiveExtendedBolus.entityId
            || event.targetEntityId === checkpointActiveExtendedBolus.entityId)
        && event.timestamp <= checkpoint.timestamp
        && event.lifecycle !== 'active');
}

function shouldSuppressExtendedBolusConflict(
    parsedLog: ParsedAnalysisLog,
    checkpoint: ReplaySeedCheckpoint,
): boolean {
    return !checkpoint.payload.insulin.activeExtendedBolus
        && hasResolvedExtendedBolusByCheckpoint(parsedLog, checkpoint);
}

function compareOmittedActiveExtendedBolus(
    checkpoint: ReplaySeedCheckpoint,
    parsedLog: ParsedAnalysisLog,
): ReplayDiagnostic | undefined {
    const bootstrapActiveExtendedBolus = parsedLog.bootstrapSeed?.payload.insulin.activeExtendedBolus;
    const checkpointActiveExtendedBolus = checkpoint.payload.insulin.activeExtendedBolus;
    if (!bootstrapActiveExtendedBolus || checkpointActiveExtendedBolus) {
        return undefined;
    }

    const bootstrapEntityId = bootstrapActiveExtendedBolus.entityId;
    if (!bootstrapEntityId) {
        return createCheckpointDiagnostic(
            checkpoint,
            'checkpoint_extended_bolus_conflict',
            `Checkpoint active extended bolus state is omitted at ${new Date(checkpoint.timestamp).toISOString()}; continuity remains validation-only until runtime snapshots model that state exactly.`,
        );
    }

    const bootstrapEndTime = bootstrapActiveExtendedBolus.startTime + (bootstrapActiveExtendedBolus.duration * 60_000);
    let effectiveEndTime = bootstrapEndTime;
    const relevantTopLevelEvents = parsedLog.loopEvents.filter((event) => event.kind === 'extended_bolus'
        && (event.entityId === bootstrapEntityId
            || event.targetEntityId === bootstrapEntityId)
        && event.timestamp <= checkpoint.timestamp);

    for (const event of relevantTopLevelEvents) {
        if (event.lifecycle !== 'active') {
            effectiveEndTime = Math.min(effectiveEndTime, event.timestamp);
        }
    }

    if (checkpoint.timestamp >= effectiveEndTime) {
        return undefined;
    }

    return createCheckpointDiagnostic(
        checkpoint,
        'checkpoint_extended_bolus_conflict',
        `Checkpoint active extended bolus state is omitted at ${new Date(checkpoint.timestamp).toISOString()}; continuity remains validation-only until runtime snapshots model that state exactly.`,
    );
}

function compareRunningMode(checkpoint: ReplaySeedCheckpoint, replayedState: ReturnType<typeof buildCheckpointRuntimeSnapshot>): ReplayDiagnostic | undefined {
    const expected = checkpoint.payload.runningMode.active;
    const actual = replayedState.activeRunningMode;
    if (stableStringify(expected) === stableStringify(actual)) {
        return undefined;
    }

    return createCheckpointDiagnostic(
        checkpoint,
        'checkpoint_running_mode_conflict',
        `Checkpoint running mode conflicts at ${new Date(checkpoint.timestamp).toISOString()}: expected ${expected?.mode ?? 'none'}, replayed ${actual?.mode ?? 'none'}.`,
    );
}

function compareTempTarget(checkpoint: ReplaySeedCheckpoint, replayedState: ReturnType<typeof buildCheckpointRuntimeSnapshot>): ReplayDiagnostic | undefined {
    const expected = checkpoint.payload.tempTargets.active ?? undefined;
    const actual = replayedState.activeTempTarget;
    if (stableStringify(expected) === stableStringify(actual)) {
        return undefined;
    }

    return createCheckpointDiagnostic(
        checkpoint,
        'checkpoint_temp_target_conflict',
        `Checkpoint temp target conflicts at ${new Date(checkpoint.timestamp).toISOString()}.`,
    );
}

function buildMealComparisonValue(mealState: {
    carbs?: number;
    mealCOB?: number;
    lastCarbTime?: number;
    lastBolusTime?: number;
    entries?: Array<{ time: number; carbs: number; entityId?: string }>;
}): string {
    return stableStringify({
        carbs: mealState.carbs,
        mealCOB: mealState.mealCOB,
        lastCarbTime: mealState.lastCarbTime,
        lastBolusTime: mealState.lastBolusTime,
        totalEntryCarbs: (mealState.entries ?? []).reduce((sum, entry) => sum + entry.carbs, 0),
        entryCount: mealState.entries?.length ?? 0,
    });
}

function compareMealState(checkpoint: ReplaySeedCheckpoint, replayedState: ReturnType<typeof buildCheckpointRuntimeSnapshot>): ReplayDiagnostic | undefined {
    const checkpointMeal = checkpoint.payload.meals;
    const hasRepresentableMealSummary = checkpointMeal.carbs !== undefined
        || checkpointMeal.mealCOB !== undefined
        || checkpointMeal.lastCarbTime !== undefined
        || checkpointMeal.lastBolusTime !== undefined
        || (checkpointMeal.entries?.length ?? 0) > 0;
    if (!hasRepresentableMealSummary) {
        return undefined;
    }

    if (buildMealComparisonValue(checkpointMeal) === buildMealComparisonValue(replayedState.mealState)) {
        return undefined;
    }

    return createCheckpointDiagnostic(
        checkpoint,
        'checkpoint_meal_conflict',
        `Checkpoint meal summary conflicts at ${new Date(checkpoint.timestamp).toISOString()}.`,
    );
}

type CheckpointComparator = {
    kind: ReplayCheckpointComparisonKind;
    compare: (checkpoint: ReplaySeedCheckpoint, replayedState: ReturnType<typeof buildCheckpointRuntimeSnapshot>) => ReplayDiagnostic | undefined;
};

const CHECKPOINT_COMPARATORS: CheckpointComparator[] = [
    { kind: 'active_temp', compare: compareActiveTemp },
    { kind: 'profile', compare: compareEffectiveProfile },
    { kind: 'extended_bolus', compare: compareActiveExtendedBolus },
    { kind: 'running_mode', compare: compareRunningMode },
    { kind: 'temp_target', compare: compareTempTarget },
    { kind: 'meal', compare: compareMealState },
];

export function collectSemanticCheckpointValidations(parsedLog: ParsedAnalysisLog): ReplayCheckpointValidation[] {
    if (parsedLog.checkpointSeeds.length === 0) {
        return [];
    }

    const runtimeSeed = buildRuntimeSeedForCheckpointValidation(parsedLog);
    if (!runtimeSeed) {
        return [];
    }

    // Checkpoint replay must use the same active-only loop stream as exact runtime replay.
    // Replaying cancelled or invalidated dosing here fabricates insulin state that never
    // exists in the admitted runtime contract and creates false checkpoint conflicts.
    const validationLoopEvents: ReplayRuntimeSupportedLoopEvent[] = parsedLog.loopEvents.filter((event): event is ReplayRuntimeSupportedLoopEvent => {
        return (event.kind === 'bolus' || event.kind === 'temp_basal') && event.lifecycle === 'active';
    });
    const timeline = buildReplayTimelineFromLoopEvents(parsedLog, validationLoopEvents);

    return sortCheckpoints(parsedLog.checkpointSeeds).map((checkpoint) => {
        const replayedState = buildCheckpointRuntimeSnapshot(runtimeSeed, timeline, checkpoint.timestamp);
        const suppressCheckpointExtendedBolusConflict = shouldSuppressExtendedBolusConflict(parsedLog, checkpoint);
        const conflictDiagnostics = [compareOmittedActiveExtendedBolus(checkpoint, parsedLog)]
            .flatMap((diagnostic) => diagnostic ? [diagnostic] : [])
            .concat(CHECKPOINT_COMPARATORS
            .flatMap(({ compare }) => {
                if (compare === compareActiveExtendedBolus && suppressCheckpointExtendedBolusConflict) {
                    return [];
                }
                const diagnostic = compare(checkpoint, replayedState);
                return diagnostic ? [diagnostic] : [];
            }));

        return {
            checkpointTimestamp: checkpoint.timestamp,
            checkpointSource: checkpoint.source,
            checkpointSourceName: checkpoint.provenance.sourceName,
            checkpointSourceOrder: checkpoint.provenance.sourceOrder,
            matched: conflictDiagnostics.length === 0,
            comparedKinds: CHECKPOINT_COMPARATORS.map(({ kind }) => kind),
            conflictDiagnostics,
        };
    });
}

function splitRangeAtTime(
    ranges: readonly ReplaySupportedRange[],
    splitTime: number,
    reason: ReplayRuntimeUnsupportedReason,
): ReplaySupportedRange[] {
    const nextRanges: ReplaySupportedRange[] = [];

    for (const range of ranges) {
        const rangeStart = range.startTime ?? Number.NEGATIVE_INFINITY;
        const rangeEnd = range.endTime ?? Number.POSITIVE_INFINITY;
        const containsSplit = splitTime > rangeStart && splitTime < rangeEnd;
        const startsAtSplit = splitTime === range.startTime;

        if (!containsSplit && !startsAtSplit) {
            nextRanges.push(range);
            continue;
        }

        if (containsSplit) {
            nextRanges.push({
                ...range,
                endTime: splitTime,
            });
        }

        nextRanges.push({
            ...range,
            startTime: splitTime,
            mode: 'validation_only_unsupported',
            reasons: dedupeReasons([...range.reasons, reason]),
        });
    }

    return nextRanges;
}

export function buildSemanticCheckpointRanges(
    parsedLog: ParsedAnalysisLog,
    validations: readonly ReplayCheckpointValidation[],
): ReplaySupportedRange[] {
    let ranges = [...parsedLog.supportedRanges];

    for (const validation of validations) {
        if (validation.matched || validation.conflictDiagnostics.length === 0) {
            continue;
        }

        const messages = validation.conflictDiagnostics.map((diagnostic) => diagnostic.message);
        ranges = splitRangeAtTime(
            ranges,
            validation.checkpointTimestamp,
            buildRangeReason(messages.join(' ')),
        );
    }

    return ranges;
}

export function collectEarlyContinuityDiagnostics(parsedLog: ParsedAnalysisLog): ReplayDiagnostic[] {
    const diagnostics: ReplayDiagnostic[] = [];
    const orderedSources = [...parsedLog.importedSources].sort((left, right) => left.order - right.order);

    for (let index = 1; index < orderedSources.length; index += 1) {
        const previous = orderedSources[index - 1];
        const current = orderedSources[index];

        const previousFirstTimestamp = getFirstTimestamp(previous.content);
        const currentFirstTimestamp = getFirstTimestamp(current.content);

        if (
            previousFirstTimestamp !== undefined
            && currentFirstTimestamp !== undefined
            && currentFirstTimestamp < previousFirstTimestamp
        ) {
            pushDiagnostic(diagnostics, {
                code: 'source_order_timestamp_conflict',
                message: `Source ${current.name} starts before earlier-ordered source ${previous.name}.`,
                severity: 'warning',
                sourceName: current.name,
                sourceOrder: current.order,
            });
        }
    }

    for (const checkpoint of parsedLog.checkpointSeeds) {
        const splitReason = getCheckpointSplitReason(checkpoint, parsedLog);
        if (!splitReason) {
            continue;
        }

        pushDiagnostic(diagnostics, {
            code: 'checkpoint_reason_requires_split',
            message: splitReason,
            severity: 'warning',
            line: checkpoint.provenance.line,
            ingestOrder: checkpoint.provenance.ingestOrder,
            event: checkpoint.provenance.rawEvent,
            source: checkpoint.provenance.source,
            sourceName: checkpoint.provenance.sourceName,
            sourceOrder: checkpoint.provenance.sourceOrder,
        });
    }

    return diagnostics;
}

function getCheckpointSplitReason(checkpoint: ReplaySeedCheckpoint, parsedLog: ParsedAnalysisLog): string | undefined {
    if (checkpoint.continuity.hadPriorGap) {
        return 'Checkpoint indicates a prior gap; later range downgraded.';
    }

    if (CONTINUITY_REASON_REQUIRES_SPLIT.has(checkpoint.continuity.reason)) {
        return `Checkpoint continuity reason ${checkpoint.continuity.reason} requires a later-range split.`;
    }

    const priorFrameGap = getMaxGapBefore(parsedLog.frames.map((frame) => frame.timestamp), checkpoint.timestamp);
    if (priorFrameGap !== undefined && priorFrameGap > FRAME_GAP_THRESHOLD_MS) {
        return `Frame gap of ${Math.round(priorFrameGap / 60000)} minutes before checkpoint exceeds continuity threshold.`;
    }

    const priorGlucoseGap = getMaxGapBefore(parsedLog.glucoseEvents.map((event) => event.timestamp), checkpoint.timestamp);
    if (priorGlucoseGap !== undefined && priorGlucoseGap > GLUCOSE_GAP_THRESHOLD_MS) {
        return `Glucose gap of ${Math.round(priorGlucoseGap / 60000)} minutes before checkpoint exceeds continuity threshold.`;
    }

    const priorTreatmentGap = getMaxGapBefore([
        ...parsedLog.loopEvents.map((event) => event.timestamp),
        ...parsedLog.fixedEvents.map((event) => event.timestamp),
    ], checkpoint.timestamp);
    if (priorTreatmentGap !== undefined && priorTreatmentGap > TREATMENT_GAP_THRESHOLD_MS) {
        return `Treatment/context gap of ${Math.round(priorTreatmentGap / 60000)} minutes before checkpoint exceeds continuity threshold.`;
    }

    return undefined;
}

function getMaxGapBefore(timestamps: readonly number[], boundary: number): number | undefined {
    const ordered = timestamps
        .filter((timestamp) => timestamp <= boundary)
        .sort((left, right) => left - right);

    if (ordered.length === 0) {
        return undefined;
    }

    let maxGap = boundary - ordered[ordered.length - 1];
    for (let index = 1; index < ordered.length; index += 1) {
        const gap = ordered[index] - ordered[index - 1];
        if (gap > maxGap) {
            maxGap = gap;
        }
    }

    return maxGap;
}

function getFirstTimestamp(content: string): number | undefined {
    for (const line of content.split('\n')) {
        const trimmed = line.trim();
        if (!trimmed) {
            continue;
        }

        try {
            const parsed = JSON.parse(trimmed) as { timestamp?: unknown };
            if (typeof parsed.timestamp === 'number' && Number.isFinite(parsed.timestamp)) {
                return parsed.timestamp;
            }
        } catch {
            // Ignore incomplete/non-JSON lines here; the parser will surface those separately.
        }
    }

    return undefined;
}
