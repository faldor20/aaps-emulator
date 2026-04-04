import type {
    AutoISFProfile,
    BasalRate,
    CurrentTemp,
    DetermineBasalResult,
    ReplayActiveExtendedBolusV3,
    ReplayHistoryItem,
    ReplayInsulinHistoryEntryV3,
    ReplayInsulinHistoryExtendedBolusEntryV3,
    ReplayRuntimeSeed,
    ReplaySeedCheckpoint,
} from './types';

type SeededCurrentTempContext = {
    basalprofile?: BasalRate[];
    currentBasal?: number;
    targetTime?: number | Date;
};

function normalizeReplayTimestamp(deliverAt: Date | string, fallbackTime: Date): string {
    const parsedTime = new Date(deliverAt);
    if (Number.isNaN(parsedTime.getTime())) {
        return fallbackTime.toISOString();
    }

    return parsedTime.toISOString();
}

// Basal replay needs the same schedule data the upstream history pipeline uses when
// converting temp basals into insulin effect. Fall back to the current basal when a
// full schedule is not present in the imported log.
export function resolveBasalProfile(profile: AutoISFProfile, fallbackBasalProfile?: BasalRate[]): BasalRate[] {
    if (profile.basalprofile && profile.basalprofile.length > 0) {
        return profile.basalprofile;
    }

    if (typeof profile.current_basal === 'number' && Number.isFinite(profile.current_basal)) {
        return [{ minutes: 0, rate: profile.current_basal }];
    }

    if (fallbackBasalProfile && fallbackBasalProfile.length > 0) {
        return fallbackBasalProfile;
    }

    return [{ minutes: 0, rate: 0 }];
}

export function resolveScheduledBasalAtTime(profile: AutoISFProfile, targetTime: number | Date, fallbackBasalProfile?: BasalRate[]): number {
    const schedule = resolveBasalProfile(profile, fallbackBasalProfile);
    const time = targetTime instanceof Date ? targetTime : new Date(targetTime);
    const minutesOfDay = (time.getHours() * 60) + time.getMinutes();

    let resolvedRate = schedule[0]?.rate ?? profile.current_basal;
    for (const entry of schedule) {
        if (entry.minutes > minutesOfDay) {
            break;
        }

        resolvedRate = entry.rate;
    }

    return resolvedRate;
}

export function buildNeutralCurrentTemp(profile: AutoISFProfile, targetTime: number | Date, fallbackBasalProfile?: BasalRate[]): CurrentTemp {
    return {
        temp: 'absolute',
        duration: 0,
        rate: resolveScheduledBasalAtTime(profile, targetTime, fallbackBasalProfile),
        minutesrunning: 0,
    };
}

/**
 * determine-basal returns the requested temp state, but that does not always imply
 * a new pump command. When the same temp rate is already running for at least the
 * requested duration, AAPS can leave the existing temp in place without emitting a
 * new treatment event. Replaying that as a fresh temp would invent insulin history
 * the log never enacted.
 */
function shouldAppendTempBasalResult(result: DetermineBasalResult, currentTemp?: CurrentTemp): boolean {
    if (result.rate === undefined || result.duration === undefined || result.duration <= 0) {
        return false;
    }

    if (!currentTemp || currentTemp.duration <= 0) {
        return true;
    }

    return !(currentTemp.rate === result.rate && currentTemp.duration >= result.duration);
}

export function buildReplayHistory(result: DetermineBasalResult, fallbackTime: Date, currentTemp?: CurrentTemp): ReplayHistoryItem[] {
    const replayTimestamp = normalizeReplayTimestamp(result.deliverAt, fallbackTime);
    const history: ReplayHistoryItem[] = [];

    if (result.units && result.units > 0) {
        history.push({
            _type: 'Bolus',
            amount: result.units,
            timestamp: replayTimestamp,
            created_at: replayTimestamp,
        });
    }

    if (shouldAppendTempBasalResult(result, currentTemp)) {
        history.push({
            eventType: 'Temp Basal',
            rate: result.rate as number,
            duration: result.duration as number,
            timestamp: replayTimestamp,
        });
    }

    return sortReplayHistoryDescending(history);
}

export function getReplayHistoryItemTimestamp(item: ReplayHistoryItem): number {
    return new Date(item.timestamp).getTime();
}

export function getReplayHistoryItemDedupeKey(item: ReplayHistoryItem): string {
    if ('eventType' in item) {
        return ['temp_basal', item.timestamp, item.rate, item.duration].join('|');
    }

    if ('_type' in item) {
        return ['bolus', item.timestamp, item.created_at, item.amount].join('|');
    }

    return ['extended_bolus', item.timestamp, item.amount, item.duration].join('|');
}

export function sortReplayHistoryDescending(history: ReplayHistoryItem[]): ReplayHistoryItem[] {
    return [...history].sort((left, right) => {
        const timestampDelta = getReplayHistoryItemTimestamp(right) - getReplayHistoryItemTimestamp(left);
        if (timestampDelta !== 0) {
            return timestampDelta;
        }

        return getReplayHistoryItemDedupeKey(left).localeCompare(getReplayHistoryItemDedupeKey(right));
    });
}

export function dedupeReplayHistory(history: ReplayHistoryItem[]): ReplayHistoryItem[] {
    const deduped: ReplayHistoryItem[] = [];
    const seen = new Set<string>();

    for (const item of sortReplayHistoryDescending(history)) {
        const dedupeKey = getReplayHistoryItemDedupeKey(item);
        if (seen.has(dedupeKey)) {
            continue;
        }

        seen.add(dedupeKey);
        deduped.push(item);
    }

    return deduped;
}

export function mergeReplayHistory(seedHistory: ReplayHistoryItem[], importedEvents: ReplayHistoryItem[]): ReplayHistoryItem[] {
    return dedupeReplayHistory([...seedHistory, ...importedEvents]);
}

export function mergeReplayHistorySorted(seedHistory: ReplayHistoryItem[], importedEvents: ReplayHistoryItem[]): ReplayHistoryItem[] {
    return sortReplayHistoryDescending(mergeReplayHistory(seedHistory, importedEvents));
}

export function appendReplayHistory(history: ReplayHistoryItem[], additions: ReplayHistoryItem[]): ReplayHistoryItem[] {
    return mergeReplayHistory(history, additions);
}

function getExtendedBolusSeedKey(item: ReplayInsulinHistoryExtendedBolusEntryV3): string {
    return [
        item.kind,
        item.timestamp,
        item.amount,
        item.duration,
        item.entityId ?? '',
        item.isEmulatingTempBasal ? 'emulating' : 'standard',
    ].join('|');
}

function sortRuntimeSeedHistoryDescending(history: ReplayHistoryItem[]): ReplayHistoryItem[] {
    return [...history].sort((left, right) => {
        const timestampDelta = getReplayHistoryItemTimestamp(right) - getReplayHistoryItemTimestamp(left);
        if (timestampDelta !== 0) {
            return timestampDelta;
        }

        if ('kind' in left && left.kind === 'extended_bolus' && 'kind' in right && right.kind === 'extended_bolus') {
            return getExtendedBolusSeedKey(left).localeCompare(getExtendedBolusSeedKey(right));
        }

        return getReplayHistoryItemDedupeKey(left).localeCompare(getReplayHistoryItemDedupeKey(right));
    });
}

function normalizeRuntimeSeedHistory(history: ReplayHistoryItem[]): ReplayHistoryItem[] {
    const normalized: ReplayHistoryItem[] = [];
    const seen = new Set<string>();

    for (const item of sortRuntimeSeedHistoryDescending(history)) {
        const dedupeKey = 'kind' in item && item.kind === 'extended_bolus'
            ? getExtendedBolusSeedKey(item)
            : getReplayHistoryItemDedupeKey(item);
        if (seen.has(dedupeKey)) {
            continue;
        }

        seen.add(dedupeKey);
        normalized.push(item);
    }

    return normalized;
}

function toRuntimeHistoryItemFromSeed(item: ReplayInsulinHistoryEntryV3): ReplayHistoryItem {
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

    return item;
}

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

// Exact replay needs the bootstrap seed to tell one deterministic insulin story.
// We normalize imported seed sections here so runtime and continuity use the same
// treatment ordering and synthetic active-extended-bolus behavior.
function prependSyntheticActiveExtendedBolusIfNeeded(
    history: ReplayHistoryItem[],
    activeExtendedBolus: ReplayActiveExtendedBolusV3 | undefined,
): ReplayHistoryItem[] {
    if (!activeExtendedBolus) {
        return history;
    }

    const syntheticEntry = activeExtendedBolusToHistoryEntry(activeExtendedBolus);
    const syntheticKey = getExtendedBolusSeedKey(syntheticEntry);
    if (history.some((item) => 'kind' in item
        && item.kind === 'extended_bolus'
        && getExtendedBolusSeedKey(item) === syntheticKey)) {
        return history;
    }

    return normalizeRuntimeSeedHistory([syntheticEntry, ...history]);
}

export type RuntimeSeedBuildResult = {
    seed?: ReplayRuntimeSeed;
    currentTempHasSafeAnchor: boolean;
};

type SeededGlucoseAnchor = {
    entityId?: string;
    time: number;
    glucose: number;
    noise?: number;
    source?: string;
};

/**
 * Runtime replay only needs one trustworthy glucose anchor at bootstrap time.
 * A full glucoseStatus snapshot is optional for generic event-batch seeds, so we
 * recover the current anchor from the latest seeded history sample when needed.
 */
function resolveSeedGlucoseAnchor(checkpoint: ReplaySeedCheckpoint): SeededGlucoseAnchor | undefined {
    const status = checkpoint.payload.glucose.glucoseStatus;
    if (status) {
        return {
            time: status.date,
            glucose: status.glucose,
            noise: status.noise,
        };
    }

    const samplesAtOrBeforeSeed = checkpoint.payload.glucose.history
        .filter((sample) => sample.time <= checkpoint.payload.glucose.atTime)
        .sort((left, right) => left.time - right.time);

    return samplesAtOrBeforeSeed.at(-1);
}

export function buildRuntimeSeedFromCheckpoint(
    checkpoint: ReplaySeedCheckpoint | undefined,
    options: { currentTempCoverageHasSafeAnchor?: boolean } = {},
): RuntimeSeedBuildResult {
    if (!checkpoint) {
        return { seed: undefined, currentTempHasSafeAnchor: true };
    }

    const normalizedCurrentTemp = canonicalizeSeededCurrentTemp(checkpoint.payload.insulin.currentTemp, {
        basalprofile: checkpoint.payload.profile.basalprofile,
        currentBasal: checkpoint.payload.profile.current_basal,
        targetTime: checkpoint.timestamp,
    });
    const currentTempHasSafeAnchor = normalizedCurrentTemp.hasSafeAnchor
        && (options.currentTempCoverageHasSafeAnchor ?? true);
    const glucoseAnchor = resolveSeedGlucoseAnchor(checkpoint);

    if (!normalizedCurrentTemp.currentTemp || checkpoint.payload.profile.basalprofile.length === 0 || !glucoseAnchor) {
        return { seed: undefined, currentTempHasSafeAnchor };
    }

    const history = normalizeRuntimeSeedHistory(checkpoint.payload.insulin.history.map(toRuntimeHistoryItemFromSeed));
    const history24 = normalizeRuntimeSeedHistory(checkpoint.payload.insulin.history24.map(toRuntimeHistoryItemFromSeed));
    const activeExtendedBolus = checkpoint.payload.insulin.activeExtendedBolus;

    return {
        currentTempHasSafeAnchor,
        seed: {
            checkpoint,
            profile: checkpoint.payload.profile,
            glucose: {
                ...checkpoint.payload.glucose,
                glucoseStatus: checkpoint.payload.glucose.glucoseStatus ?? {
                    glucose: glucoseAnchor.glucose,
                    noise: glucoseAnchor.noise ?? 0,
                    delta: 0,
                    short_avgdelta: 0,
                    long_avgdelta: 0,
                    date: glucoseAnchor.time,
                },
                history: checkpoint.payload.glucose.history ?? [],
            },
            insulin: {
                history: prependSyntheticActiveExtendedBolusIfNeeded(history, activeExtendedBolus),
                history24: prependSyntheticActiveExtendedBolusIfNeeded(history24, activeExtendedBolus),
                currentTemp: normalizedCurrentTemp.currentTemp,
                activeExtendedBolus,
            },
            meals: {
                ...checkpoint.payload.meals,
                entries: checkpoint.payload.meals.entries ?? [],
            },
            tempTargets: {
                active: checkpoint.payload.tempTargets.active,
                history: checkpoint.payload.tempTargets.history ?? [],
            },
            runningMode: checkpoint.payload.runningMode,
            source: checkpoint.payload.source,
        },
    };
}

function shouldRecomputeSeededNeutralTemp(currentTemp: CurrentTemp, context: SeededCurrentTempContext): boolean {
    if (currentTemp.duration > 0) {
        return false;
    }

    const hasScheduleContext = (context.basalprofile?.length ?? 0) > 0
        || (typeof context.currentBasal === 'number' && Number.isFinite(context.currentBasal));

    return hasScheduleContext && (!Number.isFinite(currentTemp.rate) || currentTemp.rate === 0);
}

export function canonicalizeSeededCurrentTemp(currentTemp: CurrentTemp | undefined, context: SeededCurrentTempContext = {}): { currentTemp?: CurrentTemp; hasSafeAnchor: boolean } {
    if (!currentTemp) {
        return { currentTemp: undefined, hasSafeAnchor: true };
    }

    const normalized: CurrentTemp = {
        temp: currentTemp.temp ?? 'absolute',
        duration: Math.max(0, currentTemp.duration ?? 0),
        rate: currentTemp.rate,
        minutesrunning: Math.max(0, currentTemp.minutesrunning ?? 0),
    };

    const resolvedCurrentTemp = shouldRecomputeSeededNeutralTemp(normalized, context)
        ? buildNeutralCurrentTemp({
            current_basal: context.currentBasal ?? context.basalprofile?.[0]?.rate ?? 0,
            basalprofile: context.basalprofile,
        } as AutoISFProfile, context.targetTime ?? new Date(0), context.basalprofile)
        : normalized;

    const hasSafeAnchor = resolvedCurrentTemp.duration <= 0 || resolvedCurrentTemp.minutesrunning > 0;
    return {
        currentTemp: resolvedCurrentTemp,
        hasSafeAnchor,
    };
}

export function resolveCurrentTempFromHistory(history: readonly ReplayHistoryItem[], fallback: CurrentTemp, now: number): CurrentTemp {
    const latestTemp = history.find((item): item is Extract<ReplayHistoryItem, { eventType: 'Temp Basal' }> => {
        if (!('eventType' in item) || item.eventType !== 'Temp Basal') {
            return false;
        }

        return new Date(item.timestamp).getTime() <= now;
    });

    if (!latestTemp) {
        return fallback;
    }

    const startedAt = new Date(latestTemp.timestamp).getTime();
    const elapsedMinutes = Math.max(0, Math.round((now - startedAt) / 60000));
    const remaining = Math.max(0, latestTemp.duration - elapsedMinutes);

    if (remaining <= 0) {
        return {
            temp: fallback.temp,
            duration: 0,
            rate: fallback.rate,
            minutesrunning: 0,
        };
    }

    return {
        temp: 'absolute',
        duration: remaining,
        rate: latestTemp.rate,
        minutesrunning: Math.min(latestTemp.duration, elapsedMinutes),
    };
}
