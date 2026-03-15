import type { AutoISFProfile, BasalRate, CurrentTemp, DetermineBasalResult, ReplayHistoryItem } from './types';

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

export function buildReplayHistory(result: DetermineBasalResult, fallbackTime: Date): ReplayHistoryItem[] {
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

    if (result.rate !== undefined && result.duration !== undefined && result.duration > 0) {
        history.push({
            eventType: 'Temp Basal',
            rate: result.rate,
            duration: result.duration,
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
