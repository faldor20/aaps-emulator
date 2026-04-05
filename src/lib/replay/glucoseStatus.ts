import type { GlucoseSample, GlucoseStatus, GlucoseStatusDerivation } from '../types';

const FIVE_MINUTES_MS = 5 * 60 * 1000;
const SHORT_WINDOW_MS = 15 * 60 * 1000;
const LONG_WINDOW_MS = 45 * 60 * 1000;

function buildMissingSamplesReason(field: string, sampleCount: number, requiredSamples: number): string {
    return `${field} approximated: ${sampleCount} glucose sample${sampleCount === 1 ? '' : 's'} available, ${requiredSamples} required`;
}

function buildUnderfilledWindowReason(field: string, historyMinutes: number, windowMinutes: number): string {
    return `${field} approximated: ${historyMinutes}m glucose history available, ${windowMinutes}m window incomplete`;
}

function sortSamples(samples: readonly GlucoseSample[]): GlucoseSample[] {
    return [...samples].sort((left, right) => left.time - right.time);
}

function normalizeDelta(bgDelta: number, elapsedMs: number): number {
    if (elapsedMs <= 0) {
        return 0;
    }

    return bgDelta * (FIVE_MINUTES_MS / elapsedMs);
}

function latestPair(samples: readonly GlucoseSample[]): [GlucoseSample, GlucoseSample] | undefined {
    if (samples.length < 2) {
        return undefined;
    }

    return [samples[samples.length - 2], samples[samples.length - 1]];
}

function average(values: readonly number[]): number {
    if (values.length === 0) {
        return 0;
    }

    return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function hasFullWindowCoverage(samples: readonly GlucoseSample[], windowMs: number): boolean {
    if (samples.length < 2) {
        return false;
    }

    const latest = samples[samples.length - 1];
    const cutoff = latest.time - windowMs;
    return samples.some((sample) => sample.time <= cutoff);
}

function deriveWindowAverageDelta(samples: readonly GlucoseSample[], windowMs: number): number {
    if (samples.length < 2) {
        return 0;
    }

    const latest = samples[samples.length - 1];
    const deltas: number[] = [];

    for (let index = 1; index < samples.length; index += 1) {
        const current = samples[index];
        if (latest.time - current.time > windowMs) {
            continue;
        }

        const previous = samples[index - 1];
        deltas.push(normalizeDelta(current.bg - previous.bg, current.time - previous.time));
    }

    return average(deltas);
}

export function deriveDelta(samples: readonly GlucoseSample[]): number {
    const pair = latestPair(samples);
    if (!pair) {
        return 0;
    }

    const [previous, latest] = pair;
    return normalizeDelta(latest.bg - previous.bg, latest.time - previous.time);
}

export function deriveAcceleration(samples: readonly GlucoseSample[]): number {
    if (samples.length < 3) {
        return 0;
    }

    const latest = samples[samples.length - 1];
    const previous = samples[samples.length - 2];
    const earlier = samples[samples.length - 3];
    const latestDelta = normalizeDelta(latest.bg - previous.bg, latest.time - previous.time);
    const previousDelta = normalizeDelta(previous.bg - earlier.bg, previous.time - earlier.time);
    return latestDelta - previousDelta;
}

export function deriveDuraIsfFields(samples: readonly GlucoseSample[], targetBg: number): Pick<GlucoseStatus, 'dura_ISF_minutes' | 'dura_ISF_average'> {
    if (samples.length === 0) {
        return { dura_ISF_minutes: 0, dura_ISF_average: 0 };
    }

    const latest = samples[samples.length - 1];
    const latestDirection = Math.sign(latest.bg - targetBg);
    if (latestDirection === 0) {
        return {
            dura_ISF_minutes: 0,
            dura_ISF_average: latest.bg,
        };
    }

    const streak: GlucoseSample[] = [latest];
    for (let index = samples.length - 2; index >= 0; index -= 1) {
        const sample = samples[index];
        if (Math.sign(sample.bg - targetBg) !== latestDirection) {
            break;
        }

        streak.unshift(sample);
    }

    if (streak.length < 2) {
        return {
            dura_ISF_minutes: 0,
            dura_ISF_average: latest.bg,
        };
    }

    return {
        dura_ISF_minutes: Math.max(0, Math.round((latest.time - streak[0].time) / 60000)),
        dura_ISF_average: average(streak.map((sample) => sample.bg)),
    };
}

/**
 * Derives the subset of glucoseStatus fields replay cares about from a glucose history.
 * The goal is to reconstruct determine-basal inputs, not to perfectly emulate every
 * upstream CGM-specific field.
 */
export function deriveGlucoseStatusFromSamples(
    sensorMeta: Pick<GlucoseStatus, 'noise' | 'useFSL1minuteRaw'>,
    samples: readonly GlucoseSample[],
    context: { targetBg: number; time: number },
): GlucoseStatusDerivation {
    const ordered = sortSamples(samples);
    const latest = ordered[ordered.length - 1];
    const reasons: string[] = [];

    if (!latest) {
        reasons.push('glucose history unavailable; falling back to zeros');
        return {
            glucoseStatus: {
                glucose: 0,
                noise: sensorMeta.noise,
                delta: 0,
                short_avgdelta: 0,
                long_avgdelta: 0,
                date: context.time,
                dura_ISF_minutes: 0,
                dura_ISF_average: 0,
                useFSL1minuteRaw: sensorMeta.useFSL1minuteRaw,
                parabola_fit_correlation: 0,
                parabola_fit_minutes: 0,
                parabola_fit_last_delta: 0,
                parabola_fit_next_delta: 0,
                parabola_fit_a0: 0,
                parabola_fit_a1: 0,
                parabola_fit_a2: 0,
                bg_acceleration: 0,
            },
            reasons,
        };
    }

    if (ordered.length < 2) {
        reasons.push(buildMissingSamplesReason('delta', ordered.length, 2));
        reasons.push(buildMissingSamplesReason('short_avgdelta', ordered.length, 2));
        reasons.push(buildMissingSamplesReason('long_avgdelta', ordered.length, 2));
    } else {
        const historyMinutes = Math.max(0, Math.round((latest.time - ordered[0].time) / 60000));

        if (!hasFullWindowCoverage(ordered, SHORT_WINDOW_MS)) {
            reasons.push(buildUnderfilledWindowReason('short_avgdelta', historyMinutes, SHORT_WINDOW_MS / 60000));
        }

        if (!hasFullWindowCoverage(ordered, LONG_WINDOW_MS)) {
            reasons.push(buildUnderfilledWindowReason('long_avgdelta', historyMinutes, LONG_WINDOW_MS / 60000));
        }
    }

    if (ordered.length < 3) {
        reasons.push(buildMissingSamplesReason('bg_acceleration', ordered.length, 3));
    }

    return {
        glucoseStatus: {
            glucose: latest.bg,
            noise: sensorMeta.noise,
            delta: deriveDelta(ordered),
            short_avgdelta: deriveWindowAverageDelta(ordered, SHORT_WINDOW_MS),
            long_avgdelta: deriveWindowAverageDelta(ordered, LONG_WINDOW_MS),
            date: latest.time,
            ...deriveDuraIsfFields(ordered, context.targetBg),
            useFSL1minuteRaw: sensorMeta.useFSL1minuteRaw,
            parabola_fit_correlation: 0,
            parabola_fit_minutes: 0,
            parabola_fit_last_delta: 0,
            parabola_fit_next_delta: 0,
            parabola_fit_a0: 0,
            parabola_fit_a1: 0,
            parabola_fit_a2: 0,
            bg_acceleration: deriveAcceleration(ordered),
        },
        reasons,
    };
}
