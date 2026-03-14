import type { BranchGlucoseState, GlucoseSample } from '../types';

const DEFAULT_MAX_SAMPLE_AGE_MS = 45 * 60 * 1000;

function trimSamples(samples: readonly GlucoseSample[], latestTime: number, maxAgeMs: number): GlucoseSample[] {
    const minTime = latestTime - maxAgeMs;
    return samples.filter((sample) => sample.time >= minTime);
}

/**
 * Maintains the bounded glucose history window used to derive replay glucoseStatus.
 * We keep just enough history for the longest derived field we currently compute.
 */
export function appendGlucoseSample(state: BranchGlucoseState, sample: GlucoseSample, maxAgeMs = DEFAULT_MAX_SAMPLE_AGE_MS): BranchGlucoseState {
    const retained = trimSamples(state.samples, sample.time, maxAgeMs);
    const withoutNewer = retained.filter((existing) => existing.time < sample.time);
    const newer = retained.filter((existing) => existing.time > sample.time);
    const sameTime = retained.find((existing) => existing.time === sample.time);
    const samples = sameTime
        ? [...withoutNewer, sample, ...newer]
        : [...withoutNewer, sample, ...newer];

    return {
        ...state,
        seeded: state.seeded || samples.length > 0,
        samples,
    };
}

export const glucoseHistoryConfig = {
    defaultMaxSampleAgeMs: DEFAULT_MAX_SAMPLE_AGE_MS,
};
