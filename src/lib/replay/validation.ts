import { compareLoggedAndReplayed } from './branchComparison';
import { buildReplayInspectionModel } from './inspection';
import { buildPumpEnactDiagnostics } from './pumpEnactDiagnostics';
import { BRANCH_VALIDATION_TOLERANCES, buildReplayValidationGrading, hasLargeOriginalDrift } from './validationGrades';
import type {
    BranchValidation,
    BranchValidationDelta,
    EmulationBranch,
    EmulationResult,
    LoggedDetermineBasalOutcome,
    ParsedAnalysisLog,
    ReplayCounterfactualStop,
    ReplayEventClass,
    ReplayFrame,
    ReplayValidationFrame,
    ReplayValidationReport,
    ReplayValidationSections,
    ReplayValidationSummary,
    ReplayValidationWarning,
    ReplayRuntimeUnsupportedReasonCode,
    ReplayParityStatus,
    ReplayEmulationStatus,
} from '../types';

/** Removes duplicate warning text so validation output stays readable. */
function dedupeStrings(values: readonly string[]): string[] {
    return Array.from(new Set(values.filter((value) => value.length > 0)));
}

function dedupeWarnings(warnings: readonly ReplayValidationWarning[]): ReplayValidationWarning[] {
    const seen = new Set<string>();
    return warnings.filter((warning) => {
        const key = `${warning.code}|${warning.message}`;
        if (seen.has(key)) {
            return false;
        }
        seen.add(key);
        return true;
    });
}

function compareField(
    name: keyof BranchValidationDelta,
    reference: number | undefined,
    candidate: number | undefined,
    tolerance: number,
    deltas: BranchValidationDelta,
    reasons: string[],
    verb: string,
): void {
    if (reference === undefined || candidate === undefined) {
        return;
    }

    const delta = candidate - reference;
    if (Math.abs(delta) > tolerance) {
        deltas[name] = delta;
        reasons.push(`${name} ${verb} by ${delta.toFixed(2)}`);
    }
}

/**
 * Compares emulated replay against the original branch using the same tolerance model
 * as logged-vs-replayed validation.
 */
function compareBranches(reference: EmulationBranch | undefined, candidate: EmulationBranch | undefined): BranchValidation | undefined {
    if (!reference || !candidate) {
        return undefined;
    }

    const deltas: BranchValidationDelta = {};
    const reasons: string[] = [];

    compareField('bg', reference.bg, candidate.bg, BRANCH_VALIDATION_TOLERANCES.bg, deltas, reasons, 'diverged');
    compareField('eventualBG', reference.eventualBG, candidate.eventualBG, BRANCH_VALIDATION_TOLERANCES.eventualBG, deltas, reasons, 'diverged');
    compareField('currentBasal', reference.currentBasal, candidate.currentBasal, BRANCH_VALIDATION_TOLERANCES.currentBasal, deltas, reasons, 'diverged');
    compareField('iob', reference.insulin.iob, candidate.insulin.iob, BRANCH_VALIDATION_TOLERANCES.iob, deltas, reasons, 'diverged');
    compareField('rate', reference.rate, candidate.rate, BRANCH_VALIDATION_TOLERANCES.rate, deltas, reasons, 'diverged');
    compareField('duration', reference.duration, candidate.duration, BRANCH_VALIDATION_TOLERANCES.duration, deltas, reasons, 'diverged');
    compareField('units', reference.units, candidate.units, BRANCH_VALIDATION_TOLERANCES.units, deltas, reasons, 'diverged');
    compareField('variableSens', reference.variable_sens, candidate.variable_sens, BRANCH_VALIDATION_TOLERANCES.variableSens, deltas, reasons, 'diverged');

    return {
        matched: reasons.length === 0,
        hasReference: true,
        deltas,
        reasons,
    };
}

function absoluteDelta(left: number | undefined, right: number | undefined): number | undefined {
    if (left === undefined || right === undefined) {
        return undefined;
    }

    return Math.abs(right - left);
}

function accumulateMean(nextValue: number | undefined, state: { total: number; count: number }): void {
    if (nextValue === undefined) {
        return;
    }

    state.total += nextValue;
    state.count += 1;
}

function meanFrom(state: { total: number; count: number }): number {
    return state.count === 0 ? 0 : state.total / state.count;
}

function maxDeltaFromValidation(frames: readonly ReplayValidationFrame[], selector: (validation: BranchValidationDelta) => number | undefined): number {
    let max = 0;
    for (const frame of frames) {
        const value = selector(frame.originalVsLogged?.deltas ?? {});
        if (value !== undefined) {
            max = Math.max(max, Math.abs(value));
        }
    }
    return max;
}

/** Flags missing replay event classes that are likely to undermine runtime replay. */
export function getMissingEventClasses(parsedLog: ParsedAnalysisLog): ReplayEventClass[] {
    const coverage = parsedLog.fidelitySummary.coverage;
    const missing: ReplayEventClass[] = [];

    if (!coverage || coverage.bolusEventCount === 0) {
        missing.push('bolus');
    }

    if (!coverage || coverage.tempBasalEventCount === 0) {
        missing.push('temp_basal');
    }

    return missing;
}

/**
 * Builds a validation report even when runtime replay itself is unsupported.
 * That keeps the reporting path stable and still surfaces useful drift information.
 */
export function validateOriginalReplayAgainstLogged(results: readonly EmulationResult[], frames: readonly ReplayFrame[]): ReplayValidationReport {
    const replayFrames = frames.map((frame, index) => ({
        time: frame.input.currentTime,
        logged: frame.loggedResult,
        original: results[index]?.og,
        emulated: results[index]?.emulated,
        originalVsLogged: results[index]?.og
            ? (
                // Branch execution already validates the raw determine-basal output before
                // display-unit conversion. Reusing that snapshot keeps report-level parity
                // checks unit-stable for mmol fixtures instead of re-comparing converted UI
                // values against the logged mg/dL payload.
                results[index].og.validation
                    ? {
                        ...results[index].og.validation,
                        deltas: { ...results[index].og.validation.deltas },
                        reasons: [...results[index].og.validation.reasons],
                    }
                    : compareLoggedAndReplayed(
                        frame.loggedResult,
                        results[index].og,
                        frame.input.profile.current_basal,
                        results[index].og.currentBasal,
                    )
            )
            : undefined,
        emulatedVsOriginal: compareBranches(results[index]?.og, results[index]?.emulated),
        counterfactualStop: results[index]?.diagnostics?.counterfactualStop,
    } satisfies ReplayValidationFrame));

    const summary = summarizeReplayValidation(replayFrames);
    const baseReport: Omit<ReplayValidationReport, 'inspection'> = {
        fidelity: results[0]?.fidelity ?? { level: 'exact', reasons: [] },
        runtime: { mode: 'validation_only_unsupported', unsupportedReasons: [] },
        tolerances: BRANCH_VALIDATION_TOLERANCES,
        missingEventClasses: [],
        frames: replayFrames,
        sections: {
            runtimeUnsupported: [],
            runtimeNotes: [],
            importFidelity: [],
            checkpointContinuity: [],
            originalParity: [],
            emulatedDivergence: [],
            pumpEnactment: [],
        },
        summary,
        grading: buildReplayValidationGrading('validation_only_unsupported', summary),
    };

    return {
        ...baseReport,
        inspection: buildReplayInspectionModel(frames, results, baseReport as ReplayValidationReport),
    };
}

function mapRuntimeReasonToWarning(reasonCode: ReplayRuntimeUnsupportedReasonCode): ReplayValidationWarning | undefined {
    switch (reasonCode) {
        case 'missing_replay_frames':
            return { code: 'missing_replay_frames', message: 'Runtime replay requires at least one determine-basal frame.' };
        case 'missing_replay_seed':
            return { code: 'missing_replay_seed', message: 'Runtime replay requires an imported replay seed.' };
        case 'missing_seed_insulin_history':
            return { code: 'missing_seed_insulin_history', message: 'Replay seed insulin history is missing or incomplete.' };
        case 'missing_seed_insulin_history24h':
            return { code: 'missing_seed_insulin_history24h', message: 'Replay seed insulin history24h is missing or incomplete.' };
        case 'missing_seed_insulin_current_temp':
            return { code: 'missing_seed_insulin_current_temp', message: 'Replay seed insulin current temp is missing.' };
        case 'missing_seed_profile_basal_schedule':
            return { code: 'missing_seed_profile_basal_schedule', message: 'Replay seed profile basal schedule is missing or incomplete.' };
        case 'missing_seed_profile_snapshot':
            return { code: 'missing_seed_profile_snapshot', message: 'Replay seed effective profile snapshot is missing.' };
        case 'missing_seed_running_mode':
            return { code: 'missing_seed_running_mode', message: 'Replay seed running mode is missing.' };
        case 'missing_seed_glucose_anchor':
            return { code: 'missing_seed_glucose_anchor', message: 'Replay seed glucose anchor is missing.' };
        case 'seed_event_conflict':
            return { code: 'seed_event_conflict', message: 'Replay seed conflicts with top-level canonical events.' };
        case 'seed_contract_invalid':
            return { code: 'seed_contract_invalid', message: 'Replay seed failed runtime contract validation.' };
        case 'missing_required_v3_event_stream':
            return { code: 'missing_required_v3_event_stream', message: 'Required v3 top-level event streams are missing for runtime replay.' };
        case 'insufficient_v3_coverage':
            return { code: 'insufficient_v3_coverage', message: 'Replay seed coverage is insufficient for exact v3 runtime replay.' };
        case 'unsupported_v3_event_family':
            return { code: 'unsupported_v3_event_family', message: 'Imported v3 event families exceed current runtime support.' };
        case 'continuity_conflict':
            return { code: 'continuity_conflict', message: 'Checkpoint or continuity conflicts downgrade exact runtime replay support.' };
        default:
            return undefined;
    }
}

const ELIGIBILITY_FIDELITY_CODES = new Set([
    'missing_seed_history',
    'missing_history24',
    'missing_basal_profile',
    'missing_current_temp_anchor',
]);

const IMPORT_FIDELITY_WARNING_BY_CODE = {
    missing_seed_history: { code: 'missing_seed_history', message: 'Replay seed history is missing or incomplete.' },
    missing_history24: { code: 'missing_history24', message: '24h replay history is missing or incomplete.' },
    missing_basal_profile: { code: 'missing_basal_profile', message: 'Replay basal profile is missing or incomplete.' },
    partial_temp_coverage: { code: 'partial_temp_coverage', message: 'Temp basal replay coverage is partial and may affect fidelity.' },
} as const satisfies Partial<Record<string, ReplayValidationWarning>>;

const CHECKPOINT_CONTINUITY_DIAGNOSTIC_CODES = new Set([
    'checkpoint_reason_requires_split',
    'checkpoint_temp_conflict',
    'checkpoint_profile_conflict',
    'checkpoint_extended_bolus_conflict',
    'checkpoint_running_mode_conflict',
    'checkpoint_temp_target_conflict',
    'checkpoint_meal_conflict',
]);

/**
 * Collapses per-frame validation into the summary shown by tests and UI.
 * Original parity and emulated divergence are tracked separately on purpose.
 */
export function summarizeReplayValidation(frames: readonly ReplayValidationFrame[]): ReplayValidationSummary {
    const bgMean = { total: 0, count: 0 };
    const eventualBgMean = { total: 0, count: 0 };
    let loggedFrameCount = 0;
    let originalWithinToleranceCount = 0;
    let firstOriginalDriftTime: number | undefined;
    let emulatedBranchFrameCount = 0;
    let emulatedDivergenceFrameCount = 0;
    let firstEmulatedDivergenceTime: number | undefined;
    let counterfactualStop: ReplayCounterfactualStop | undefined;
    let maxAbsEventualBgDelta = 0;

    for (const frame of frames) {
        const originalValidation = frame.originalVsLogged;
        if (originalValidation?.hasReference) {
            loggedFrameCount += 1;
            if (originalValidation.matched) {
                originalWithinToleranceCount += 1;
            } else if (firstOriginalDriftTime === undefined) {
                firstOriginalDriftTime = frame.time;
            }

            accumulateMean(absoluteDelta(frame.logged?.bg, frame.original?.bg), bgMean);
            const eventualDelta = absoluteDelta(frame.logged?.eventualBG, frame.original?.eventualBG);
            accumulateMean(eventualDelta, eventualBgMean);
            if (eventualDelta !== undefined) {
                maxAbsEventualBgDelta = Math.max(maxAbsEventualBgDelta, eventualDelta);
            }
        }

        if (!counterfactualStop && frame.counterfactualStop) {
            counterfactualStop = frame.counterfactualStop;
        }

        if (frame.emulated) {
            emulatedBranchFrameCount += 1;
            if (frame.emulatedVsOriginal && !frame.emulatedVsOriginal.matched) {
                emulatedDivergenceFrameCount += 1;
                if (firstEmulatedDivergenceTime === undefined) {
                    firstEmulatedDivergenceTime = frame.time;
                }
            }
        }
    }

    const parityStatus: ReplayParityStatus = loggedFrameCount === 0
        ? 'no_logged_results'
        : firstOriginalDriftTime === undefined
            ? 'exact_parity'
            : 'drift_detected';

    const emulationStatus: ReplayEmulationStatus = counterfactualStop
        ? 'stopped_by_override_conflict'
        : emulatedBranchFrameCount === 0
            ? 'not_run'
            : emulatedDivergenceFrameCount === 0
                ? 'aligned_with_original'
                : 'diverged_from_original';

    return {
        totalFrames: frames.length,
        loggedFrameCount,
        originalWithinToleranceCount,
        originalWithinToleranceRatio: loggedFrameCount === 0 ? 0 : originalWithinToleranceCount / loggedFrameCount,
        meanAbsBgDelta: meanFrom(bgMean),
        meanAbsEventualBgDelta: meanFrom(eventualBgMean),
        maxAbsEventualBgDelta,
        maxAbsCurrentBasalDelta: maxDeltaFromValidation(frames, (deltas) => deltas.currentBasal),
        maxAbsIobDelta: maxDeltaFromValidation(frames, (deltas) => deltas.iob),
        maxAbsRateDelta: maxDeltaFromValidation(frames, (deltas) => deltas.rate),
        maxAbsDurationDelta: maxDeltaFromValidation(frames, (deltas) => deltas.duration),
        maxAbsUnitsDelta: maxDeltaFromValidation(frames, (deltas) => deltas.units),
        maxAbsVariableSensDelta: maxDeltaFromValidation(frames, (deltas) => deltas.variableSens),
        parityStatus,
        firstOriginalDriftTime,
        emulationStatus,
        emulatedDivergenceFrameCount,
        firstEmulatedDivergenceTime,
        counterfactualStop,
        warnings: [],
    };
}

function collectRuntimeUnsupportedWarnings(report: ReplayValidationReport): ReplayValidationWarning[] {
    if (report.runtime.mode !== 'validation_only_unsupported') {
        return [];
    }

    const warnings: ReplayValidationWarning[] = [
        { code: 'runtime_replay_unsupported', message: 'Runtime replay did not execute for this log.' },
    ];

    for (const reason of report.runtime.unsupportedReasons) {
        const mapped = mapRuntimeReasonToWarning(reason.code);
        if (mapped) {
            warnings.push(mapped);
        }
    }

    return dedupeWarnings(warnings);
}

function collectRuntimeSupportNotes(parsedLog: ParsedAnalysisLog, report: ReplayValidationReport): ReplayValidationWarning[] {
    const warnings: ReplayValidationWarning[] = [];

    if (report.runtime.mode === 'validation_only_unsupported') {
        const unsupportedLoopKinds = new Set(parsedLog.loopEvents
            .filter((event) => event.kind !== 'bolus' && event.kind !== 'temp_basal')
            .map((event) => event.kind));

        if (unsupportedLoopKinds.size > 0) {
            warnings.push({
                code: 'runtime_support_note_loop_families',
                message: `Exact runtime replay currently supports only bolus and temp_basal loop families; imported unsupported families: ${Array.from(unsupportedLoopKinds).sort().join(', ')}.`,
            });
        }
    }

    warnings.push({
        code: 'runtime_support_note_checkpoint_meals',
        message: 'Checkpoint meal continuity currently validates meal entries and lastBolusTime only; exact mealCOB/carbs snapshot parity is not yet modeled.',
    });
    warnings.push({
        code: 'runtime_support_note_checkpoint_temp_rounding',
        message: 'Checkpoint active temp continuity allows up to 1 minute of duration drift because runtime temp state is reconstructed from minute-rounded history timestamps.',
    });
    warnings.push({
        code: 'runtime_support_note_extended_bolus',
        message: 'Exact runtime replay does not yet model extended_bolus loop delivery as an executable runtime family.',
    });

    return dedupeWarnings(warnings);
}

function collectImportFidelityWarnings(parsedLog: ParsedAnalysisLog, report: ReplayValidationReport): ReplayValidationWarning[] {
    const warnings: ReplayValidationWarning[] = report.runtime.mode === 'exact_replay_supported'
        ? (report.fidelity.codes ?? [])
            .flatMap((code) => {
                const warning = IMPORT_FIDELITY_WARNING_BY_CODE[code as keyof typeof IMPORT_FIDELITY_WARNING_BY_CODE];
                return warning ? [warning] : [];
            })
        : [];

    for (const eventClass of report.missingEventClasses) {
        warnings.push({
            code: eventClass === 'bolus' ? 'missing_bolus_events' : 'missing_temp_basal_events',
            message: eventClass === 'bolus' ? 'No bolus replay events were imported.' : 'No temp basal replay events were imported.',
        });
    }

    const diagnosticWarnings = parsedLog.diagnostics
        .filter((diagnostic) => diagnostic.severity === 'warning')
        .filter((diagnostic) => !CHECKPOINT_CONTINUITY_DIAGNOSTIC_CODES.has(diagnostic.code))
        .filter((diagnostic) => !(report.runtime.mode === 'validation_only_unsupported' && ELIGIBILITY_FIDELITY_CODES.has(diagnostic.code)))
        .map((diagnostic) => diagnostic.message);

    return dedupeWarnings([
        ...warnings,
        ...dedupeStrings(diagnosticWarnings).slice(0, 3).map((message, index) => ({
            code: `import_warning_${index + 1}`,
            message,
        })),
    ]);
}

function collectOriginalParityWarnings(report: ReplayValidationReport): ReplayValidationWarning[] {
    if (report.runtime.mode !== 'exact_replay_supported') {
        return [];
    }

    const warnings: ReplayValidationWarning[] = [];
    const summary = report.summary;

    if (summary.loggedFrameCount === 0) {
        warnings.push({ code: 'no_logged_results', message: 'No logged determine-basal outputs were available for replay validation.' });
    } else if (summary.firstOriginalDriftTime !== undefined) {
        const largeOriginalDrift = hasLargeOriginalDrift(summary);

        warnings.push({
            code: largeOriginalDrift ? 'large_original_drift' : 'original_drift_detected',
            message: largeOriginalDrift
                ? 'Replay drifts materially from logged outputs.'
                : 'Replay has logged-result drift outside tolerance.',
        });
    }

    return dedupeWarnings(warnings);
}

function collectCheckpointContinuityWarnings(parsedLog: ParsedAnalysisLog): ReplayValidationWarning[] {
    const warnings: ReplayValidationWarning[] = [];

    for (const diagnostic of parsedLog.checkpointValidations.flatMap((validation) => validation.conflictDiagnostics)) {
        warnings.push({
            code: diagnostic.code,
            message: diagnostic.message,
        });
    }

    for (const diagnostic of parsedLog.diagnostics) {
        if (!CHECKPOINT_CONTINUITY_DIAGNOSTIC_CODES.has(diagnostic.code)) {
            continue;
        }

        warnings.push({
            code: diagnostic.code,
            message: diagnostic.message,
        });
    }

    return dedupeWarnings(warnings);
}

function collectEmulatedDivergenceWarnings(report: ReplayValidationReport): ReplayValidationWarning[] {
    const warnings: ReplayValidationWarning[] = [];

    if (report.summary.emulatedDivergenceFrameCount > 0) {
        warnings.push({
            code: 'emulated_divergence_detected',
            message: 'Emulation diverges from replay after the override point.',
        });
    }

    if (report.summary.counterfactualStop) {
        warnings.push({
            code: 'counterfactual_stopped',
            message: report.summary.counterfactualStop.message,
        });
    }

    return dedupeWarnings(warnings);
}

function collectPumpEnactmentWarnings(parsedLog: ParsedAnalysisLog, report: ReplayValidationReport): ReplayValidationWarning[] {
    const contract = report.runtime.mode === 'exact_replay_supported' ? report.runtime.contract : undefined;
    const pumpEnactEvents = contract?.pumpEnactEvents ?? parsedLog.pumpEnactEvents;
    const loopEvents = contract?.loopEvents ?? parsedLog.loopEvents;

    const diagnostics = buildPumpEnactDiagnostics(pumpEnactEvents, parsedLog.frames, loopEvents);
    return dedupeWarnings(
        diagnostics
            .filter((d) => d.severity === 'warning')
            .map((d) => ({ code: d.code, message: d.message })),
    );
}

function buildValidationSections(parsedLog: ParsedAnalysisLog, report: ReplayValidationReport): ReplayValidationSections {
    return {
        runtimeUnsupported: collectRuntimeUnsupportedWarnings(report),
        runtimeNotes: collectRuntimeSupportNotes(parsedLog, report),
        importFidelity: collectImportFidelityWarnings(parsedLog, report),
        checkpointContinuity: collectCheckpointContinuityWarnings(parsedLog),
        originalParity: collectOriginalParityWarnings(report),
        emulatedDivergence: collectEmulatedDivergenceWarnings(report),
        pumpEnactment: collectPumpEnactmentWarnings(parsedLog, report),
    };
}

function formatSectionHeading(key: keyof ReplayValidationSections): string {
    switch (key) {
        case 'runtimeUnsupported':
            return 'Runtime unsupported';
        case 'runtimeNotes':
            return 'Runtime notes';
        case 'importFidelity':
            return 'Import fidelity';
        case 'checkpointContinuity':
            return 'Checkpoint continuity';
        case 'originalParity':
            return 'Replay parity';
        case 'emulatedDivergence':
            return 'Emulation divergence';
        case 'pumpEnactment':
            return 'Pump enactment';
    }
}

export function buildReplayValidationReport(parsedLog: ParsedAnalysisLog, results: readonly EmulationResult[]): ReplayValidationReport {
    const report = validateOriginalReplayAgainstLogged(results, parsedLog.frames);
    const missingEventClasses = getMissingEventClasses(parsedLog);
    const summary = summarizeReplayValidation(report.frames);

    const summaryWithRuntimeStatus: ReplayValidationSummary = {
        ...summary,
        parityStatus: parsedLog.replayRuntime.mode === 'validation_only_unsupported' ? 'runtime_unsupported' : summary.parityStatus,
    };

    const baseReport: Omit<ReplayValidationReport, 'inspection'> = {
        ...report,
        fidelity: parsedLog.fidelitySummary,
        runtime: parsedLog.replayRuntime,
        missingEventClasses,
        sections: report.sections,
        summary: summaryWithRuntimeStatus,
        grading: buildReplayValidationGrading(parsedLog.replayRuntime.mode, summaryWithRuntimeStatus),
    };

    const sections = buildValidationSections(parsedLog, baseReport as ReplayValidationReport);

    const hydratedSummary: ReplayValidationSummary = {
        ...summaryWithRuntimeStatus,
        warnings: dedupeWarnings([
            ...sections.runtimeUnsupported,
            ...sections.runtimeNotes,
            ...sections.importFidelity,
            ...sections.checkpointContinuity,
            ...sections.originalParity,
            ...sections.emulatedDivergence,
            ...sections.pumpEnactment,
        ]),
    };

    const hydratedReport: Omit<ReplayValidationReport, 'inspection'> = {
        ...baseReport,
        sections,
        summary: hydratedSummary,
        grading: buildReplayValidationGrading(baseReport.runtime.mode, hydratedSummary),
    };

    return {
        ...hydratedReport,
        inspection: buildReplayInspectionModel(parsedLog.frames, results, hydratedReport as ReplayValidationReport),
    };
}

export function formatValidationTime(time: number | undefined): string | undefined {
    if (time === undefined) {
        return undefined;
    }

    return new Date(time).toISOString();
}

export function summarizeValidationWarnings(report: ReplayValidationReport): string[] {
    return dedupeStrings(report.summary.warnings.map((warning) => warning.message));
}

export function formatValidationSections(report: ReplayValidationReport): string[] {
    const orderedSections: (keyof ReplayValidationSections)[] = [
        'runtimeUnsupported',
        'runtimeNotes',
        'importFidelity',
        'checkpointContinuity',
        'originalParity',
        'emulatedDivergence',
        'pumpEnactment',
    ];

    return orderedSections.flatMap((sectionKey) => {
        const warnings = report.sections[sectionKey];
        if (warnings.length === 0) {
            return [];
        }

        return [
            `${formatSectionHeading(sectionKey)}:`,
            ...warnings.map((warning) => `- [${warning.code}] ${warning.message}`),
        ];
    });
}

export function getLoggedOutcomeCount(frames: readonly ReplayValidationFrame[]): number {
    return frames.filter((frame) => frame.originalVsLogged?.hasReference).length;
}

export function getFrameLoggedDrift(frame: ReplayValidationFrame): LoggedDetermineBasalOutcome | undefined {
    return frame.logged;
}
