import type {
    BranchValidation,
    BranchValidationDelta,
    EmulationBranch,
    EmulationResult,
    ReplayBranchContext,
    ReplayCounterfactualStop,
    ReplayFrame,
    ReplayInspectionBranchSnapshot,
    ReplayInspectionComparison,
    ReplayInspectionComparisonKind,
    ReplayInspectionDeltaDetail,
    ReplayInspectionEventSummary,
    ReplayInspectionModel,
    ReplayInspectionStatus,
    ReplayInspectionSupport,
    ReplayInspectionValueSnapshot,
    ReplayValidationReport,
} from '../types';

const COMPARISON_LABELS: Record<ReplayInspectionComparisonKind, string> = {
    original_vs_logged: 'Original replay vs logged baseline',
    emulated_vs_original: 'Emulated branch vs original branch',
};

const DELTA_FIELD_ORDER: (keyof BranchValidationDelta)[] = [
    'bg',
    'eventualBG',
    'currentBasal',
    'iob',
    'rate',
    'duration',
    'units',
    'variableSens',
];

/** Keeps repeated support and reason text stable for tests and CLI output. */
function dedupeStrings(values: readonly string[]): string[] {
    return Array.from(new Set(values.filter((value) => value.length > 0)));
}

function formatTimeIso(time: number | undefined): string | undefined {
    return time === undefined ? undefined : new Date(time).toISOString();
}

function buildSupport(report: ReplayValidationReport): ReplayInspectionSupport {
    const runtimeReasons = report.runtime.unsupportedReasons.map((reason) => reason.message);
    const fidelityReasons = report.fidelity.reasons;

    if (report.runtime.mode === 'validation_only_unsupported') {
        return {
            level: 'limited',
            label: 'limited confidence',
            summary: 'Frame localization is limited because exact runtime replay did not execute for this log.',
            reasons: dedupeStrings([
                'Exact runtime replay did not execute for this log.',
                ...runtimeReasons,
                ...fidelityReasons,
            ]),
        };
    }

    if (report.fidelity.level === 'approximate') {
        return {
            level: 'guarded',
            label: 'guarded confidence',
            summary: 'Frame localization comes from exact runtime replay, but import fidelity is approximate.',
            reasons: dedupeStrings([
                ...fidelityReasons,
                'The imported log still carries approximation warnings.',
            ]),
        };
    }

    return {
        level: 'high',
        label: 'high confidence',
        summary: 'Frame localization comes from exact runtime replay on imported branch state.',
        reasons: dedupeStrings(fidelityReasons),
    };
}

function buildDerivedProfileContext(frame: ReplayFrame): ReplayBranchContext['derivedProfile'] {
    return {
        current_basal: frame.input.profile.current_basal,
        target_bg: frame.input.profile.target_bg,
        min_bg: frame.input.profile.min_bg,
        max_bg: frame.input.profile.max_bg,
        sens: frame.input.profile.sens,
        carb_ratio: frame.input.profile.carb_ratio,
        profile_percentage: frame.input.profile.profile_percentage ?? 100,
        temptargetSet: frame.input.profile.temptargetSet ?? false,
    };
}

/**
 * Logged frames do not have a branch-local replay context, so the helper synthesizes a
 * compact reference snapshot from the imported determine-basal input instead.
 */
function buildLoggedContext(frame: ReplayFrame): ReplayBranchContext {
    return {
        activeTemp: { ...frame.input.currentTemp },
        derivedProfile: buildDerivedProfileContext(frame),
        recentTreatments: {
            latestTreatment: undefined,
            latestAppliedTreatment: undefined,
            firstPostSplitEmittedTreatment: undefined,
            hasEmulatedDosingHistory: false,
        },
    };
}

function buildLoggedValues(frame: ReplayFrame): ReplayInspectionValueSnapshot {
    return {
        bg: frame.loggedResult?.bg,
        eventualBG: frame.loggedResult?.eventualBG,
        currentBasal: frame.input.profile.current_basal,
        iob: frame.loggedResult?.IOB,
        rate: frame.loggedResult?.rate,
        duration: frame.loggedResult?.duration,
        units: frame.loggedResult?.units,
        variableSens: frame.loggedResult?.variable_sens,
        reason: frame.loggedResult?.reason,
    };
}

function buildBranchValues(branch: EmulationBranch | undefined): ReplayInspectionValueSnapshot | undefined {
    if (!branch) {
        return undefined;
    }

    return {
        bg: branch.bg,
        eventualBG: branch.eventualBG,
        currentBasal: branch.currentBasal,
        iob: branch.insulin.iob,
        rate: branch.rate,
        duration: branch.duration,
        units: branch.units,
        variableSens: branch.variable_sens,
        effectiveBasalRate: branch.effectiveBasalRate,
        effectiveBasalDuration: branch.effectiveBasalDuration,
        reason: branch.reason,
        autoISFMessage: branch.autoISF_msg || undefined,
    };
}

function buildBranchSnapshot(
    values: ReplayInspectionValueSnapshot | undefined,
    context: ReplayBranchContext | undefined,
): ReplayInspectionBranchSnapshot | undefined {
    if (!values) {
        return undefined;
    }

    return {
        values,
        context,
    };
}

function toDeltaDetail(
    field: keyof BranchValidationDelta,
    reference: ReplayInspectionValueSnapshot | undefined,
    candidate: ReplayInspectionValueSnapshot | undefined,
    delta: number,
): ReplayInspectionDeltaDetail {
    return {
        field,
        reference: reference?.[field],
        candidate: candidate?.[field],
        delta,
    };
}

function buildDeltaDetails(
    validation: BranchValidation | undefined,
    reference: ReplayInspectionValueSnapshot | undefined,
    candidate: ReplayInspectionValueSnapshot | undefined,
): ReplayInspectionDeltaDetail[] {
    if (!validation) {
        return [];
    }

    const details: ReplayInspectionDeltaDetail[] = [];
    for (const field of DELTA_FIELD_ORDER) {
        const delta = validation.deltas[field];
        if (delta === undefined) {
            continue;
        }

        details.push(toDeltaDetail(field, reference, candidate, delta));
    }

    return details;
}

function buildOriginalComparisonStatus(validation: BranchValidation | undefined): ReplayInspectionStatus {
    if (!validation?.hasReference) {
        return 'no_logged_reference';
    }

    return validation.matched ? 'within_tolerance' : 'drift_detected';
}

function buildEmulatedComparisonStatus(
    validation: BranchValidation | undefined,
    emulatedBranchExecuted: boolean,
    counterfactualStop: ReplayCounterfactualStop | undefined,
): ReplayInspectionStatus {
    if (counterfactualStop) {
        return 'stopped';
    }

    if (!emulatedBranchExecuted) {
        return 'not_run';
    }

    return validation?.matched === false ? 'diverged' : 'aligned';
}

function buildComparison(
    kind: ReplayInspectionComparisonKind,
    status: ReplayInspectionStatus,
    validation: BranchValidation | undefined,
    reference: ReplayInspectionValueSnapshot | undefined,
    candidate: ReplayInspectionValueSnapshot | undefined,
    counterfactualStop?: ReplayCounterfactualStop,
): ReplayInspectionComparison {
    return {
        kind,
        label: COMPARISON_LABELS[kind],
        status,
        reasons: counterfactualStop ? [counterfactualStop.message] : (validation?.reasons ?? []),
        deltas: buildDeltaDetails(validation, reference, candidate),
        counterfactualStop,
    };
}

function findFrameIndex(frames: readonly ReplayFrame[], selectedTime: number): number {
    return frames.findIndex((frame) => frame.input.currentTime === selectedTime);
}

/**
 * Produces the compact selected-frame payload that later UI work can render directly
 * without walking replay internals or re-deriving per-branch state.
 */
export function buildSelectedFrameInspection(
    frames: readonly ReplayFrame[],
    results: readonly EmulationResult[],
    report: ReplayValidationReport,
    selectedTime: number,
) {
    const frameIndex = findFrameIndex(frames, selectedTime);
    if (frameIndex === -1) {
        return undefined;
    }

    const frame = frames[frameIndex];
    const reportFrame = report.frames[frameIndex];
    const result = results[frameIndex];
    const originalValues = buildBranchValues(reportFrame?.original);
    const emulatedValues = buildBranchValues(reportFrame?.emulated);
    const loggedValues = buildLoggedValues(frame);
    const originalContext = result?.diagnostics?.originalContext;
    const emulatedContext = result?.diagnostics?.emulatedContext;
    const executionMode = result?.diagnostics?.executionMode;
    const emulatedBranchExecuted = result?.diagnostics?.emulatedBranchExecuted ?? false;
    const counterfactualStop = reportFrame?.counterfactualStop;

    return {
        time: selectedTime,
        timeIso: formatTimeIso(selectedTime)!,
        frameIndex,
        executionMode,
        support: buildSupport(report),
        comparisons: {
            originalVsLogged: buildComparison(
                'original_vs_logged',
                buildOriginalComparisonStatus(reportFrame?.originalVsLogged),
                reportFrame?.originalVsLogged,
                loggedValues,
                originalValues,
            ),
            emulatedVsOriginal: buildComparison(
                'emulated_vs_original',
                buildEmulatedComparisonStatus(reportFrame?.emulatedVsOriginal, emulatedBranchExecuted, counterfactualStop),
                reportFrame?.emulatedVsOriginal,
                originalValues,
                emulatedValues,
                counterfactualStop,
            ),
        },
        branches: {
            logged: buildBranchSnapshot(loggedValues, buildLoggedContext(frame)),
            original: buildBranchSnapshot(originalValues, originalContext),
            emulated: buildBranchSnapshot(emulatedValues, emulatedContext),
        },
    };
}

function buildEventSummary(
    kind: ReplayInspectionComparisonKind,
    status: ReplayInspectionStatus,
    time: number | undefined,
    frames: readonly ReplayFrame[],
    results: readonly EmulationResult[],
    report: ReplayValidationReport,
    counterfactualStop?: ReplayCounterfactualStop,
): ReplayInspectionEventSummary {
    const explanation = time === undefined
        ? undefined
        : buildSelectedFrameInspection(frames, results, report, time);

    const comparison = kind === 'original_vs_logged'
        ? explanation?.comparisons.originalVsLogged
        : explanation?.comparisons.emulatedVsOriginal;

    return {
        kind,
        label: COMPARISON_LABELS[kind],
        status,
        time,
        timeIso: formatTimeIso(time),
        frameIndex: explanation?.frameIndex,
        support: buildSupport(report),
        reasons: comparison?.reasons ?? (counterfactualStop ? [counterfactualStop.message] : []),
        deltas: comparison?.deltas ?? [],
        counterfactualStop,
        explanation,
    };
}

/**
 * Builds the stable report-level inspection model shared by the CLI and future browser
 * inspector. The model keeps baseline drift and branch divergence separate even when
 * they happen on the same 5-minute frame.
 */
export function buildReplayInspectionModel(
    frames: readonly ReplayFrame[],
    results: readonly EmulationResult[],
    report: ReplayValidationReport,
): ReplayInspectionModel {
    const support = buildSupport(report);

    const firstOriginalDrift = report.summary.parityStatus === 'runtime_unsupported'
        ? buildEventSummary('original_vs_logged', 'runtime_unsupported', undefined, frames, results, report)
        : report.summary.parityStatus === 'no_logged_results'
            ? buildEventSummary('original_vs_logged', 'no_logged_reference', undefined, frames, results, report)
            : report.summary.firstOriginalDriftTime === undefined
                ? buildEventSummary('original_vs_logged', 'within_tolerance', undefined, frames, results, report)
                : buildEventSummary('original_vs_logged', 'drift_detected', report.summary.firstOriginalDriftTime, frames, results, report);

    const emulatedStop = report.summary.emulationStatus === 'stopped_by_override_conflict'
        ? report.summary.counterfactualStop
        : undefined;

    const firstEmulatedDivergence = report.summary.emulationStatus === 'not_run'
        ? buildEventSummary(
            'emulated_vs_original',
            report.runtime.mode === 'validation_only_unsupported' ? 'runtime_unsupported' : 'not_run',
            undefined,
            frames,
            results,
            report,
        )
        : report.summary.emulationStatus === 'stopped_by_override_conflict' && report.summary.firstEmulatedDivergenceTime === undefined
            ? buildEventSummary('emulated_vs_original', 'stopped', emulatedStop?.time, frames, results, report, emulatedStop)
            : report.summary.firstEmulatedDivergenceTime === undefined
                ? buildEventSummary('emulated_vs_original', 'aligned', undefined, frames, results, report, emulatedStop)
                : buildEventSummary('emulated_vs_original', 'diverged', report.summary.firstEmulatedDivergenceTime, frames, results, report, emulatedStop);

    return {
        support,
        firstOriginalDrift,
        firstEmulatedDivergence,
    };
}

export type ReplaySelectedFrameInspection = ReturnType<typeof buildSelectedFrameInspection>;
export type ReplayInspectionSupportSnapshot = ReturnType<typeof buildSupport>;
export type ReplayInspectionEventSummarySnapshot = ReturnType<typeof buildEventSummary>;
export type ReplayInspectionModelSnapshot = ReturnType<typeof buildReplayInspectionModel>;
