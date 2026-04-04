import { atom } from 'nanostores';

import type {
    ReplayParityStatus,
    ReplayRuntimeMode,
    ReplayValidationReport,
    ReplayValidationSections,
} from './types';

export type ImportOperation = 'file_import' | 'saved_log_reload';

export type ImportFailureCode =
    | 'missing_analysis_log'
    | 'zip_extract_failed'
    | 'unsupported_schema'
    | 'parse_failed'
    | 'saved_log_load_failed'
    | 'saved_log_malformed'
    | 'stale_saved_log';

export type ImportWarningSectionSummary = {
    key: keyof ReplayValidationSections;
    warningCount: number;
    warningCodes: string[];
};

export type ImportStatusSnapshot = {
    runtimeMode: ReplayRuntimeMode;
    parityStatus: ReplayParityStatus;
    warningCount: number;
    warningSections: ImportWarningSectionSummary[];
};

export type ImportState =
    | { kind: 'idle' }
    | {
        kind: 'loading';
        operation: ImportOperation;
        label: string;
        headline: string;
        detail: string;
    }
    | {
        kind: 'success' | 'downgraded';
        operation: ImportOperation;
        label: string;
        headline: string;
        detail: string;
        snapshot: ImportStatusSnapshot;
    }
    | {
        kind: 'failure';
        operation: ImportOperation;
        label: string;
        code: ImportFailureCode;
        headline: string;
        detail: string;
        details: string[];
        preservedReplay: boolean;
    };

/**
 * Import flow failures need stable codes so tests and UI copy do not depend on
 * fragile string-matching against thrown parser or storage errors.
 */
export class ImportFlowError extends Error {
    code: ImportFailureCode;
    details: string[];

    constructor(code: ImportFailureCode, message: string, details: string[] = []) {
        super(message);
        this.name = 'ImportFlowError';
        this.code = code;
        this.details = details;
    }
}

export const importState = atom<ImportState>({ kind: 'idle' });

function describeOperation(operation: ImportOperation): string {
    return operation === 'file_import' ? 'Importing log' : 'Loading saved log';
}

function describeLoadingDetail(operation: ImportOperation, label: string): string {
    return operation === 'file_import'
        ? `Preparing ${label} for replay validation.`
        : `Rehydrating ${label} from local storage.`;
}

function describeSuccessHeadline(operation: ImportOperation, runtimeMode: ReplayRuntimeMode): string {
    if (runtimeMode === 'validation_only_unsupported') {
        return operation === 'file_import'
            ? 'Imported with validation-only replay'
            : 'Saved log loaded with validation-only replay';
    }

    return operation === 'file_import' ? 'Import complete' : 'Saved log loaded';
}

function describeSuccessDetail(runtimeMode: ReplayRuntimeMode): string {
    return runtimeMode === 'validation_only_unsupported'
        ? 'Runtime replay stayed in validation-only mode. Review the grouped warnings below before trusting parity.'
        : 'Runtime replay is eligible for exact parity checks.';
}

function summarizeWarningSections(report: ReplayValidationReport): ImportWarningSectionSummary[] {
    return (Object.entries(report.sections) as [keyof ReplayValidationSections, ReplayValidationSections[keyof ReplayValidationSections]][])
        .map(([key, warnings]) => ({
            key,
            warningCount: warnings.length,
            warningCodes: warnings.map((warning) => warning.code),
        }))
        .filter((section) => section.warningCount > 0);
}

function buildSnapshot(report: ReplayValidationReport): ImportStatusSnapshot {
    const warningSections = summarizeWarningSections(report);

    return {
        runtimeMode: report.runtime.mode,
        parityStatus: report.summary.parityStatus,
        warningCount: report.summary.warnings.length,
        warningSections,
    };
}

function coerceImportFailure(error: unknown, operation: ImportOperation): ImportFlowError {
    if (error instanceof ImportFlowError) {
        return error;
    }

    const message = error instanceof Error ? error.message : 'Unknown import failure.';

    if (message.includes('Unsupported analysis log schema version')) {
        return new ImportFlowError('unsupported_schema', message, ['Only analysis.log schema v3 imports are supported.']);
    }

    if (operation === 'saved_log_reload' && message.includes('stale')) {
        return new ImportFlowError('stale_saved_log', message, ['Re-import the original analysis.log so the cache can be rebuilt.']);
    }

    if (operation === 'saved_log_reload' && (message.includes('malformed') || error instanceof SyntaxError)) {
        return new ImportFlowError('saved_log_malformed', message, ['The cached saved-log payload could not be parsed safely.']);
    }

    return new ImportFlowError(
        operation === 'file_import' ? 'parse_failed' : 'saved_log_load_failed',
        message,
    );
}

/**
 * Loading is explicit so the browser never falls back to a silent blank state
 * while async zip extraction or IndexedDB reads are in flight.
 */
export function setImportLoading(operation: ImportOperation, label: string): ImportState {
    const nextState: ImportState = {
        kind: 'loading',
        operation,
        label,
        headline: describeOperation(operation),
        detail: describeLoadingDetail(operation, label),
    };
    importState.set(nextState);
    return nextState;
}

/**
 * Success and validation-only downgrade share the same snapshot model so UI can
 * render grouped replay sections without coupling to editor-open state.
 */
export function setImportOutcome(operation: ImportOperation, label: string, report: ReplayValidationReport): ImportState {
    const nextState: ImportState = {
        kind: report.runtime.mode === 'validation_only_unsupported' ? 'downgraded' : 'success',
        operation,
        label,
        headline: describeSuccessHeadline(operation, report.runtime.mode),
        detail: describeSuccessDetail(report.runtime.mode),
        snapshot: buildSnapshot(report),
    };
    importState.set(nextState);
    return nextState;
}

/**
 * Failure state intentionally carries whether an older replay is still mounted.
 * That lets the UI explain why charts remain visible after a failed reload.
 */
export function setImportFailure(operation: ImportOperation, label: string, error: unknown, preservedReplay: boolean): ImportState {
    const failure = coerceImportFailure(error, operation);
    const nextState: ImportState = {
        kind: 'failure',
        operation,
        label,
        code: failure.code,
        headline: operation === 'file_import' ? 'Import failed' : 'Saved log load failed',
        detail: failure.message,
        details: failure.details,
        preservedReplay,
    };
    importState.set(nextState);
    return nextState;
}

export function resetImportState(): void {
    importState.set({ kind: 'idle' });
}
