import { BRANCH_VALIDATION_TOLERANCES } from './branchComparison';
import type {
    BranchValidation,
    BranchValidationDelta,
    EmulationBranch,
    EmulationResult,
    LoggedDetermineBasalOutcome,
    ParsedAnalysisLog,
    ReplayEventClass,
    ReplayFidelity,
    ReplayFrame,
    ReplayValidationFrame,
    ReplayValidationReport,
    ReplayValidationSummary,
    ReplayValidationWarning,
} from '../types';

const LARGE_DRIFT_THRESHOLDS = {
    eventualBG: 15,
    iob: 0.15,
    rate: 0.2,
    duration: 30,
    units: 0.15,
    variableSens: 5,
} as const;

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

function compareBranches(reference: EmulationBranch | undefined, candidate: EmulationBranch | undefined): BranchValidation | undefined {
    if (!reference || !candidate) {
        return undefined;
    }

    const deltas: BranchValidationDelta = {};
    const reasons: string[] = [];

    compareField('bg', reference.bg, candidate.bg, BRANCH_VALIDATION_TOLERANCES.bg, deltas, reasons, 'diverged');
    compareField('eventualBG', reference.eventualBG, candidate.eventualBG, BRANCH_VALIDATION_TOLERANCES.eventualBG, deltas, reasons, 'diverged');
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

export function validateOriginalReplayAgainstLogged(results: readonly EmulationResult[], frames: readonly ReplayFrame[]): ReplayValidationReport {
    const replayFrames = frames.map((frame, index) => ({
        time: frame.input.currentTime,
        logged: frame.loggedResult,
        original: results[index]?.og,
        emulated: results[index]?.emulated,
        originalVsLogged: results[index]?.og.validation,
        emulatedVsOriginal: compareBranches(results[index]?.og, results[index]?.emulated),
    } satisfies ReplayValidationFrame));

    return {
        fidelity: results[0]?.fidelity ?? { level: 'exact', reasons: [] },
        tolerances: BRANCH_VALIDATION_TOLERANCES,
        missingEventClasses: [],
        frames: replayFrames,
        summary: summarizeReplayValidation(replayFrames),
    };
}

export function summarizeReplayValidation(frames: readonly ReplayValidationFrame[]): ReplayValidationSummary {
    const bgMean = { total: 0, count: 0 };
    const eventualBgMean = { total: 0, count: 0 };
    let loggedFrameCount = 0;
    let originalWithinToleranceCount = 0;
    let firstOriginalDriftTime: number | undefined;
    let emulatedDivergenceFrameCount = 0;
    let firstEmulatedDivergenceTime: number | undefined;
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

        if (frame.emulatedVsOriginal && !frame.emulatedVsOriginal.matched) {
            emulatedDivergenceFrameCount += 1;
            if (firstEmulatedDivergenceTime === undefined) {
                firstEmulatedDivergenceTime = frame.time;
            }
        }
    }

    return {
        totalFrames: frames.length,
        loggedFrameCount,
        originalWithinToleranceCount,
        originalWithinToleranceRatio: loggedFrameCount === 0 ? 0 : originalWithinToleranceCount / loggedFrameCount,
        meanAbsBgDelta: meanFrom(bgMean),
        meanAbsEventualBgDelta: meanFrom(eventualBgMean),
        maxAbsEventualBgDelta,
        maxAbsIobDelta: maxDeltaFromValidation(frames, (deltas) => deltas.iob),
        maxAbsRateDelta: maxDeltaFromValidation(frames, (deltas) => deltas.rate),
        maxAbsDurationDelta: maxDeltaFromValidation(frames, (deltas) => deltas.duration),
        maxAbsUnitsDelta: maxDeltaFromValidation(frames, (deltas) => deltas.units),
        maxAbsVariableSensDelta: maxDeltaFromValidation(frames, (deltas) => deltas.variableSens),
        firstOriginalDriftTime,
        emulatedDivergenceFrameCount,
        firstEmulatedDivergenceTime,
        warnings: [],
    };
}

export function collectFidelityWarnings(parsedLog: ParsedAnalysisLog, report: ReplayValidationReport): ReplayValidationWarning[] {
    const warnings: ReplayValidationWarning[] = [];
    const codes = new Set(report.fidelity.codes ?? []);
    const summary = report.summary;

    if (codes.has('missing_seed_history')) {
        warnings.push({ code: 'missing_seed_history', message: 'Replay seed history is missing or incomplete.' });
    }

    if (codes.has('missing_history24')) {
        warnings.push({ code: 'missing_history24', message: '24h replay history is missing or incomplete.' });
    }

    if (codes.has('missing_basalprofile')) {
        warnings.push({ code: 'missing_basalprofile', message: 'Replay basal profile is missing or incomplete.' });
    }

    if (codes.has('partial_temp_coverage')) {
        warnings.push({ code: 'partial_temp_coverage', message: 'Temp basal replay coverage is partial and may affect fidelity.' });
    }

    for (const eventClass of report.missingEventClasses) {
        warnings.push({
            code: eventClass === 'bolus' ? 'missing_bolus_events' : 'missing_temp_basal_events',
            message: eventClass === 'bolus' ? 'No bolus replay events were imported.' : 'No temp basal replay events were imported.',
        });
    }

    if (summary.loggedFrameCount === 0) {
        warnings.push({ code: 'no_logged_results', message: 'No logged determine-basal outputs were available for original replay validation.' });
    } else if (summary.firstOriginalDriftTime !== undefined) {
        const hasLargeDrift = summary.maxAbsEventualBgDelta >= LARGE_DRIFT_THRESHOLDS.eventualBG
            || summary.maxAbsIobDelta >= LARGE_DRIFT_THRESHOLDS.iob
            || summary.maxAbsRateDelta >= LARGE_DRIFT_THRESHOLDS.rate
            || summary.maxAbsDurationDelta >= LARGE_DRIFT_THRESHOLDS.duration
            || summary.maxAbsUnitsDelta >= LARGE_DRIFT_THRESHOLDS.units
            || summary.maxAbsVariableSensDelta >= LARGE_DRIFT_THRESHOLDS.variableSens;

        warnings.push({
            code: hasLargeDrift ? 'large_original_drift' : 'original_drift_detected',
            message: hasLargeDrift
                ? 'Original replay drifts materially from logged outputs.'
                : 'Original replay has logged-result drift outside tolerance.',
        });
    }

    if (summary.emulatedDivergenceFrameCount > 0) {
        warnings.push({
            code: 'emulated_divergence_detected',
            message: 'Emulated branch diverges from original replay after the override point.',
        });
    }

    const diagnosticWarnings = parsedLog.diagnostics
        .filter((diagnostic) => diagnostic.severity === 'warning')
        .map((diagnostic) => diagnostic.message);

    return dedupeWarnings([
        ...warnings,
        ...dedupeStrings(diagnosticWarnings).slice(0, 3).map((message, index) => ({
            code: `import_warning_${index + 1}`,
            message,
        })),
    ]);
}

export function buildReplayValidationReport(parsedLog: ParsedAnalysisLog, results: readonly EmulationResult[]): ReplayValidationReport {
    const report = validateOriginalReplayAgainstLogged(results, parsedLog.frames);
    const missingEventClasses = getMissingEventClasses(parsedLog);
    const summary = summarizeReplayValidation(report.frames);

    const hydratedReport: ReplayValidationReport = {
        ...report,
        fidelity: parsedLog.fidelitySummary,
        missingEventClasses,
        summary,
    };

    hydratedReport.summary = {
        ...summary,
        warnings: collectFidelityWarnings(parsedLog, hydratedReport),
    };

    return hydratedReport;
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

export function getLoggedOutcomeCount(frames: readonly ReplayValidationFrame[]): number {
    return frames.filter((frame) => frame.originalVsLogged?.hasReference).length;
}

export function getFrameLoggedDrift(frame: ReplayValidationFrame): LoggedDetermineBasalOutcome | undefined {
    return frame.logged;
}
