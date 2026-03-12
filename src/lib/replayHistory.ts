import type { AutoISFProfile, BasalRate, CurrentTemp, DetermineBasalResult, ReplayHistoryItem, ReplaySeed } from './types';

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
export function resolveBasalProfile(profile: AutoISFProfile): BasalRate[] {
    if (profile.basalprofile && profile.basalprofile.length > 0) {
        return profile.basalprofile;
    }

    return [{ minutes: 0, rate: profile.current_basal }];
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

    return ['bolus', item.timestamp, item.created_at, item.amount].join('|');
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

export function buildReplaySeed(profile: AutoISFProfile, currentTemp?: CurrentTemp): ReplaySeed {
    return {
        history: [],
        history24: [],
        currentTemp,
        basalprofile: resolveBasalProfile(profile),
        source: 'derived-from-log',
        diagnostics: {
            missing: ['seed_history', 'history24'],
            warnings: [],
            dedupedEvents: 0,
            invalidEvents: 0,
            currentTempHasSafeAnchor: !currentTemp || currentTemp.duration <= 0 || currentTemp.minutesrunning > 0,
        },
    };
}

export function canonicalizeSeededCurrentTemp(currentTemp: CurrentTemp | undefined): { currentTemp?: CurrentTemp; hasSafeAnchor: boolean } {
    if (!currentTemp) {
        return { currentTemp: undefined, hasSafeAnchor: true };
    }

    const normalized = {
        temp: currentTemp.temp ?? 'absolute',
        duration: Math.max(0, currentTemp.duration ?? 0),
        rate: currentTemp.rate,
        minutesrunning: Math.max(0, currentTemp.minutesrunning ?? 0),
    } satisfies CurrentTemp;

    const hasSafeAnchor = normalized.duration <= 0 || normalized.minutesrunning > 0;
    return {
        currentTemp: normalized,
        hasSafeAnchor,
    };
}

export function resolveCurrentTempFromHistory(history: readonly ReplayHistoryItem[], fallback: CurrentTemp, now: number): CurrentTemp {
    const latestTemp = history.find((item): item is Extract<ReplayHistoryItem, { eventType: 'Temp Basal' }> => 'eventType' in item && item.eventType === 'Temp Basal');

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
