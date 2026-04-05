import { appendGlucoseSample } from './glucoseHistory';
import { deriveGlucoseStatusFromSamples } from './glucoseStatus';
import type { BranchGlucoseReplayMode, BranchGlucoseState, GlucoseStatus, ReplayRuntimeSeed } from '../types';

type BgReplayStep = {
    time: number;
    originalBg: number;
    originalActivity: number;
    emulatedActivity: number;
    originalSensitivity: number;
    emulatedSensitivity: number;
};

const DEFAULT_REPLAY_MODE: BranchGlucoseReplayMode = 'absolute-forward';

export const branchGlucoseReplayMode = DEFAULT_REPLAY_MODE;

type BgProjection = {
    time: number;
    originalBg: number;
};

/** Uses the same BGI relationship determine-basal reasons about when projecting BG. */
export function calculateBgi(activity: number, sensitivity: number): number {
    return -activity * sensitivity * 5;
}

export function buildBgReplayStep(step: BgReplayStep): BgReplayStep {
    return step;
}

/**
 * Seeds replay from the first observed glucose point so both branches start from the
 * same measured BG before any projected divergence is introduced.
 */
export function seedBranchGlucoseState(glucoseStatus: GlucoseStatus, mode: BranchGlucoseReplayMode = DEFAULT_REPLAY_MODE): BranchGlucoseState {
    return {
        samples: [{ time: glucoseStatus.date, bg: glucoseStatus.glucose }],
        latest: {
            time: glucoseStatus.date,
            originalBg: glucoseStatus.glucose,
            emulatedBg: glucoseStatus.glucose,
            bgOffset: 0,
            deltaBgi: 0,
            activityDelta: 0,
        },
        mode,
        seeded: true,
        lastSyncedSharedGlucoseTime: glucoseStatus.date,
        lastDerivation: {
            glucoseStatus,
            reasons: [],
        },
        approximationReasons: [],
    };
}

/**
 * Seed replay from the imported runtime window instead of a single current frame.
 *
 * The replay seed already carries the pre-frame glucose history that determine-basal
 * used to compute delta and average trend fields. Starting from only one current
 * sample collapses those fields toward zero and manufactures glucose drift on the
 * very first replayed frame.
 */
export function seedBranchGlucoseStateFromSeed(seedGlucose: ReplayRuntimeSeed['glucose'], mode: BranchGlucoseReplayMode = DEFAULT_REPLAY_MODE): BranchGlucoseState {
    const anchorStatus = seedGlucose.glucoseStatus;
    const anchorTime = anchorStatus?.date ?? seedGlucose.atTime;
    const seededHistory = seedGlucose.history
        .filter((sample) => sample.time <= anchorTime)
        .sort((left, right) => left.time - right.time);

    if (!anchorStatus && seededHistory.length === 0) {
        return {
            samples: [],
            mode,
            seeded: false,
            approximationReasons: [],
            lastSyncedSharedGlucoseTime: undefined,
        };
    }

    const fallbackAnchor = seededHistory.at(-1);
    const baseStatus: GlucoseStatus = anchorStatus
        ? {
            ...anchorStatus,
            dura_ISF_minutes: anchorStatus.dura_ISF_minutes ?? 0,
            dura_ISF_average: anchorStatus.dura_ISF_average ?? 0,
            useFSL1minuteRaw: anchorStatus.useFSL1minuteRaw ?? false,
            parabola_fit_correlation: anchorStatus.parabola_fit_correlation ?? 0,
            parabola_fit_minutes: anchorStatus.parabola_fit_minutes ?? 0,
            parabola_fit_last_delta: anchorStatus.parabola_fit_last_delta ?? 0,
            parabola_fit_next_delta: anchorStatus.parabola_fit_next_delta ?? 0,
            parabola_fit_a0: anchorStatus.parabola_fit_a0 ?? 0,
            parabola_fit_a1: anchorStatus.parabola_fit_a1 ?? 0,
            parabola_fit_a2: anchorStatus.parabola_fit_a2 ?? 0,
            bg_acceleration: anchorStatus.bg_acceleration ?? 0,
        }
        : {
            glucose: fallbackAnchor?.glucose ?? 0,
            noise: fallbackAnchor?.noise ?? 0,
            delta: 0,
            short_avgdelta: 0,
            long_avgdelta: 0,
            date: fallbackAnchor?.time ?? anchorTime,
            dura_ISF_minutes: 0,
            dura_ISF_average: fallbackAnchor?.glucose ?? 0,
            useFSL1minuteRaw: false,
            parabola_fit_correlation: 0,
            parabola_fit_minutes: 0,
            parabola_fit_last_delta: 0,
            parabola_fit_next_delta: 0,
            parabola_fit_a0: 0,
            parabola_fit_a1: 0,
            parabola_fit_a2: 0,
            bg_acceleration: 0,
        };

    let state = seedBranchGlucoseState(baseStatus, mode);
    for (const sample of seededHistory) {
        state = appendGlucoseSample(state, { time: sample.time, bg: sample.glucose });
    }

    return {
        ...state,
        lastSyncedSharedGlucoseTime: Math.max(baseStatus.date, seededHistory.at(-1)?.time ?? baseStatus.date),
    };
}

/**
 * Projects emulated BG forward using the observed BG move plus the accumulated BGI
 * difference between branches.
 */
export function projectBgReplay(state: BranchGlucoseState, projection: BgProjection): BranchGlucoseState {
    const previousPoint = state.latest;
    if (!previousPoint) {
        return appendGlucoseSample(
            {
                ...state,
                latest: {
                    time: projection.time,
                    originalBg: projection.originalBg,
                    emulatedBg: projection.originalBg,
                    bgOffset: 0,
                    deltaBgi: 0,
                    activityDelta: 0,
                },
            },
            { time: projection.time, bg: projection.originalBg },
        );
    }

    const elapsedMinutes = Math.max(0, (projection.time - previousPoint.time) / 60000);
    const elapsedFactor = elapsedMinutes / 5;
    const originalBgDelta = projection.originalBg - previousPoint.originalBg;
    const emulatedBg = state.mode === 'absolute-forward'
        ? previousPoint.emulatedBg + originalBgDelta + (previousPoint.deltaBgi * elapsedFactor)
        : projection.originalBg + previousPoint.bgOffset + (previousPoint.deltaBgi * elapsedFactor);
    const bgOffset = emulatedBg - projection.originalBg;

    return appendGlucoseSample(
        {
            ...state,
            latest: {
                ...previousPoint,
                time: projection.time,
                originalBg: projection.originalBg,
                emulatedBg,
                bgOffset,
            },
        },
        { time: projection.time, bg: emulatedBg },
    );
}

/**
 * Updates the branch-local BGI delta after one frame so later projections can carry the
 * insulin-effect difference forward.
 */
export function advanceBgReplay(state: BranchGlucoseState, step: BgReplayStep): BranchGlucoseState {
    const projected = projectBgReplay(state, {
        time: step.time,
        originalBg: step.originalBg,
    });
    const previousPoint = projected.latest;
    const originalBgi = calculateBgi(step.originalActivity, step.originalSensitivity);
    const emulatedBgi = calculateBgi(step.emulatedActivity, step.emulatedSensitivity);
    const deltaBgi = emulatedBgi - originalBgi;
    const activityDelta = step.emulatedActivity - step.originalActivity;

    if (!previousPoint) {
        return projected;
    }

    return {
        ...projected,
        latest: {
            ...previousPoint,
            deltaBgi,
            activityDelta,
        },
    };
}

/** Re-derives glucoseStatus fields from replayed glucose history. */
export function deriveReplayGlucoseStatus(state: BranchGlucoseState, baseline: GlucoseStatus, targetBg: number, time: number): BranchGlucoseState {
    const derivation = deriveGlucoseStatusFromSamples(
        {
            noise: baseline.noise,
            useFSL1minuteRaw: baseline.useFSL1minuteRaw,
        },
        state.samples,
        { targetBg, time },
    );
    const approximationReasons = Array.from(new Set([...state.approximationReasons, ...derivation.reasons]));

    return {
        ...state,
        lastDerivation: derivation,
        approximationReasons,
    };
}

/** Convenience helper for tests and isolated glucose-replay experiments. */
export function integrateBgReplay(steps: readonly BgReplayStep[]): BranchGlucoseState {
    if (steps.length === 0) {
        return {
            samples: [],
            mode: DEFAULT_REPLAY_MODE,
            seeded: false,
            approximationReasons: [],
            lastSyncedSharedGlucoseTime: undefined,
        };
    }

    let state: BranchGlucoseState = {
        ...seedBranchGlucoseState({
            glucose: steps[0].originalBg,
            noise: 0,
            delta: 0,
            short_avgdelta: 0,
            long_avgdelta: 0,
            date: steps[0].time,
            dura_ISF_minutes: 0,
            dura_ISF_average: 0,
            useFSL1minuteRaw: false,
            parabola_fit_correlation: 0,
            parabola_fit_minutes: 0,
            parabola_fit_last_delta: 0,
            parabola_fit_next_delta: 0,
            parabola_fit_a0: 0,
            parabola_fit_a1: 0,
            parabola_fit_a2: 0,
            bg_acceleration: 0,
        }),
    };

    state = advanceBgReplay(state, steps[0]);
    for (let index = 1; index < steps.length; index += 1) {
        state = advanceBgReplay(state, steps[index]);
    }

    return state;
}

/** Overlays replay-derived glucose fields onto the logged glucoseStatus shape. */
export function applyBgReplayToGlucoseStatus(glucoseStatus: GlucoseStatus, glucoseState: BranchGlucoseState, targetBg: number): GlucoseStatus {
    if (!glucoseState.lastDerivation) {
        return glucoseStatus;
    }

    return {
        ...glucoseStatus,
        ...glucoseState.lastDerivation.glucoseStatus,
        date: glucoseState.lastDerivation.glucoseStatus.date,
        glucose: glucoseState.lastDerivation.glucoseStatus.glucose,
        delta: glucoseState.lastDerivation.glucoseStatus.delta,
        short_avgdelta: glucoseState.lastDerivation.glucoseStatus.short_avgdelta,
        long_avgdelta: glucoseState.lastDerivation.glucoseStatus.long_avgdelta,
        bg_acceleration: glucoseState.lastDerivation.glucoseStatus.bg_acceleration,
        dura_ISF_minutes: glucoseState.lastDerivation.glucoseStatus.dura_ISF_minutes,
        dura_ISF_average: glucoseState.lastDerivation.glucoseStatus.dura_ISF_average,
    };
}

/** Keeps the original branch anchored to observed glucose from the imported log. */
export function updateOriginalGlucoseState(state: BranchGlucoseState, glucoseStatus: GlucoseStatus, targetBg: number): BranchGlucoseState {
    const nextState = appendGlucoseSample(
        {
            ...state,
            latest: {
                time: glucoseStatus.date,
                originalBg: glucoseStatus.glucose,
                emulatedBg: glucoseStatus.glucose,
                bgOffset: 0,
                deltaBgi: state.latest?.deltaBgi ?? 0,
                activityDelta: state.latest?.activityDelta ?? 0,
            },
        },
        { time: glucoseStatus.date, bg: glucoseStatus.glucose },
    );
    return deriveReplayGlucoseStatus(nextState, glucoseStatus, targetBg, glucoseStatus.date);
}
