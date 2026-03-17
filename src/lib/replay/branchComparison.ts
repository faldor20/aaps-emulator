import type { BranchValidation, BranchValidationDelta, BranchValidationTolerances, DetermineBasalResult, LoggedDetermineBasalOutcome } from '../types';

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

function compareField(
    name: keyof BranchValidationDelta,
    logged: number | undefined,
    replayed: number | undefined,
    tolerance: number,
    deltas: BranchValidationDelta,
    reasons: string[],
): void {
    if (logged === undefined || replayed === undefined) {
        return;
    }

    const delta = replayed - logged;
    if (Math.abs(delta) - tolerance > 1e-9) {
        deltas[name] = delta;
        reasons.push(`${name} drifted by ${delta.toFixed(2)}`);
    }
}

/**
 * Compares one replayed determine-basal output to the logged result using the narrow
 * tolerances required for exact-parity assertions.
 */
export function compareLoggedAndReplayed(
    logged: LoggedDetermineBasalOutcome | undefined,
    replayed: DetermineBasalResult,
    loggedCurrentBasal?: number,
    replayedCurrentBasal?: number,
): BranchValidation {
    if (!logged) {
        return {
            matched: true,
            hasReference: false,
            deltas: {},
            reasons: ['no logged determine-basal result available'],
        };
    }

    const deltas: BranchValidationDelta = {};
    const reasons: string[] = [];

    compareField('bg', logged.bg, replayed.bg, BRANCH_VALIDATION_TOLERANCES.bg, deltas, reasons);
    compareField('eventualBG', logged.eventualBG, replayed.eventualBG, BRANCH_VALIDATION_TOLERANCES.eventualBG, deltas, reasons);
    compareField('currentBasal', loggedCurrentBasal, replayedCurrentBasal, BRANCH_VALIDATION_TOLERANCES.currentBasal, deltas, reasons);
    compareField('iob', logged.IOB, replayed.IOB, BRANCH_VALIDATION_TOLERANCES.iob, deltas, reasons);
    compareField('rate', logged.rate, replayed.rate, BRANCH_VALIDATION_TOLERANCES.rate, deltas, reasons);
    compareField('duration', logged.duration, replayed.duration, BRANCH_VALIDATION_TOLERANCES.duration, deltas, reasons);
    compareField('units', logged.units, replayed.units, BRANCH_VALIDATION_TOLERANCES.units, deltas, reasons);
    compareField('variableSens', logged.variable_sens, replayed.variable_sens, BRANCH_VALIDATION_TOLERANCES.variableSens, deltas, reasons);

    return {
        matched: reasons.length === 0,
        hasReference: true,
        deltas,
        reasons,
    };
}
