import type {
    BranchValidationTolerances,
    ReplayEmulationStatus,
    ReplayOverallGradeBand,
    ReplayParityGradeBand,
    ReplayRuntimeContractResult,
    ReplayValidationGrading,
    ReplayValidationSummary,
} from '../types';

/**
 * Exact replay tolerances are the strict floor for any validation grade.
 * Keeping them in one module prevents the CLI and report code from drifting
 * away from the comparison rules the runtime already enforces.
 */
export const BRANCH_VALIDATION_TOLERANCES: BranchValidationTolerances = {
    bg: 1,
    eventualBG: 1,
    currentBasal: 0.01,
    iob: 0.05,
    rate: 0.05,
    duration: 0,
    units: 0.05,
    variableSens: 0.5,
};

/**
 * A fixture can miss exact parity while still staying in a smaller reviewable
 * drift band. Crossing any of these thresholds means the replay is materially
 * out of band and the corpus should say so plainly.
 */
export const LARGE_DRIFT_THRESHOLDS = {
    eventualBG: 15,
    currentBasal: 0.1,
    iob: 0.15,
    rate: 0.2,
    duration: 30,
    units: 0.15,
    variableSens: 5,
} as const;

export const REPLAY_VALIDATION_GRADE_SOURCE = 'shared_validation_thresholds' as const;

/**
 * Large-drift detection is shared by warning text and corpus grading so the
 * CLI cannot silently widen the acceptable band relative to the UI/report path.
 */
export function hasLargeOriginalDrift(summary: ReplayValidationSummary): boolean {
    return summary.maxAbsEventualBgDelta >= LARGE_DRIFT_THRESHOLDS.eventualBG
        || summary.maxAbsIobDelta >= LARGE_DRIFT_THRESHOLDS.iob
        || summary.maxAbsCurrentBasalDelta >= LARGE_DRIFT_THRESHOLDS.currentBasal
        || summary.maxAbsRateDelta >= LARGE_DRIFT_THRESHOLDS.rate
        || summary.maxAbsDurationDelta >= LARGE_DRIFT_THRESHOLDS.duration
        || summary.maxAbsUnitsDelta >= LARGE_DRIFT_THRESHOLDS.units
        || summary.maxAbsVariableSensDelta >= LARGE_DRIFT_THRESHOLDS.variableSens;
}

function gradeRuntime(mode: ReplayRuntimeContractResult['mode']): ReplayValidationGrading['runtime'] {
    return {
        status: mode,
        band: mode === 'exact_replay_supported' ? 'supported' : 'runtime_unsupported',
    };
}

function gradeParity(summary: ReplayValidationSummary): ReplayValidationGrading['parity'] {
    switch (summary.parityStatus) {
        case 'exact_parity':
            return { status: summary.parityStatus, band: 'exact' };
        case 'drift_detected':
            return {
                status: summary.parityStatus,
                band: hasLargeOriginalDrift(summary) ? 'out_of_band' : 'drifted',
            };
        case 'runtime_unsupported':
            return { status: summary.parityStatus, band: 'runtime_unsupported' };
        case 'no_logged_results':
            return { status: summary.parityStatus, band: 'no_logged_results' };
    }
}

function gradeEmulation(status: ReplayEmulationStatus): ReplayValidationGrading['emulation'] {
    switch (status) {
        case 'not_run':
            return { status, band: 'not_run' };
        case 'aligned_with_original':
            return { status, band: 'aligned' };
        case 'diverged_from_original':
            return { status, band: 'diverged' };
        case 'stopped_by_override_conflict':
            return { status, band: 'stopped' };
    }
}

function gradeOverall(parityBand: ReplayParityGradeBand): ReplayOverallGradeBand {
    switch (parityBand) {
        case 'exact':
            return 'exact';
        case 'drifted':
            return 'drifted';
        case 'out_of_band':
            return 'out_of_band';
        case 'runtime_unsupported':
            return 'runtime_unsupported';
        case 'no_logged_results':
            return 'no_logged_results';
    }
}

/**
 * Overall grading intentionally tracks runtime admission plus original-vs-logged
 * parity only. Counterfactual emulation is still reported, but override-driven
 * divergence is not treated as a baseline replay quality failure.
 */
export function buildReplayValidationGrading(
    runtimeMode: ReplayRuntimeContractResult['mode'],
    summary: ReplayValidationSummary,
): ReplayValidationGrading {
    const runtime = gradeRuntime(runtimeMode);
    const parity = gradeParity(summary);
    const emulation = gradeEmulation(summary.emulationStatus);

    return {
        source: REPLAY_VALIDATION_GRADE_SOURCE,
        runtime,
        parity,
        emulation,
        overall: {
            band: gradeOverall(parity.band),
        },
    };
}
