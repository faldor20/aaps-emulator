import type { AutoISFProfile, BasalRate, DetermineBasalResult } from './types';

export type ReplayBolusTreatment = {
    _type: 'Bolus';
    amount: number;
    timestamp: string;
    created_at: string;
};

export type ReplayTempBasalTreatment = {
    eventType: 'Temp Basal';
    rate: number;
    duration: number;
    timestamp: string;
};

export type ReplayHistoryItem = ReplayBolusTreatment | ReplayTempBasalTreatment;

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

    return history.sort((left, right) => new Date(right.timestamp).getTime() - new Date(left.timestamp).getTime());
}