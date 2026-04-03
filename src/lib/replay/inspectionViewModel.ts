import type {
    EmulationResult,
    ParsedAnalysisLog,
    ReplayInspectionEventSummary,
    ReplayInspectionModel,
    ReplayInspectionStatus,
    ReplaySelectedFrameInspection,
    ReplayValidationReport,
} from '../types';

import { buildSelectedFrameInspection } from './inspection';

export type ReplayInspectionSummaryKey =
    | 'firstOriginalDrift'
    | 'firstEmulatedDivergence';

export type ReplayInspectionSelectionOrigin =
    | { source: 'chart' }
    | { source: 'status-card'; key: ReplayInspectionSummaryKey };

export type ReplayInspectionSelection = {
    activeTimestamp: number | null;
    origin: ReplayInspectionSelectionOrigin | null;
};

export type ReplayInspectionSummaryRow = {
    key: ReplayInspectionSummaryKey;
    label: string;
    status: ReplayInspectionStatus;
    statusLabel: string;
    supportLabel: string;
    summary: string;
    reasonSummary?: string;
    time?: number;
    timeIso?: string;
    canInspect: boolean;
    inspectLabel?: string;
};

export type ReplayInspectorViewModel = {
    rows: ReplayInspectionSummaryRow[];
    support?: ReplayInspectionModel['support'];
} & (
        | {
            kind: 'empty';
            title: string;
            message: string;
        }
        | {
            kind: 'selected';
            selection: ReplayInspectionSelection;
            selectionSourceLabel: string;
            selectedFrame: ReplaySelectedFrameInspection;
        }
        | {
            kind: 'unavailable';
            selection: ReplayInspectionSelection;
            selectionSourceLabel: string;
            message: string;
            preservedFrame?: ReplaySelectedFrameInspection;
        }
    );

export type ReplayInspectorViewModelInput = {
    parsedLog?: ParsedAnalysisLog;
    results: readonly EmulationResult[];
    report?: ReplayValidationReport;
    selection: ReplayInspectionSelection;
    previousResolved?: ReplaySelectedFrameInspection;
};

/**
 * The selection store only needs to remember the chosen frame and where it came
 * from. The more detailed, render-ready state is derived separately so malformed
 * timestamps can preserve the last good panel instead of mutating core state.
 */
export function createEmptyReplayInspectionSelection(): ReplayInspectionSelection {
    return {
        activeTimestamp: null,
        origin: null,
    };
}

function sameSelectionOrigin(
    left: ReplayInspectionSelectionOrigin | null,
    right: ReplayInspectionSelectionOrigin,
): boolean {
    if (!left || left.source !== right.source) {
        return false;
    }

    if (left.source === 'chart' && right.source === 'chart') {
        return true;
    }

    return left.source === 'status-card'
        && right.source === 'status-card'
        && left.key === right.key;
}

/**
 * Chart clicks should toggle the same point off, but two status-card rows are
 * allowed to target the same timestamp without cancelling each other. That keeps
 * same-frame baseline drift and emulated divergence inspectable independently.
 */
export function toggleReplayInspectionSelection(
    current: ReplayInspectionSelection,
    next: {
        timestamp: number;
        origin: ReplayInspectionSelectionOrigin;
    },
): ReplayInspectionSelection {
    const isRepeatSelection =
        current.activeTimestamp === next.timestamp
        && sameSelectionOrigin(current.origin, next.origin);

    return isRepeatSelection
        ? createEmptyReplayInspectionSelection()
        : {
            activeTimestamp: next.timestamp,
            origin: next.origin,
        };
}

export function formatReplayInspectionStatus(
    status: ReplayInspectionStatus,
): string {
    switch (status) {
        case 'runtime_unsupported':
            return 'Runtime unsupported';
        case 'no_logged_reference':
            return 'Logged baseline unavailable';
        case 'within_tolerance':
            return 'Within tolerance';
        case 'drift_detected':
            return 'Drift detected';
        case 'not_run':
            return 'Emulation not run';
        case 'aligned':
            return 'Aligned with original';
        case 'diverged':
            return 'Diverged from original';
        case 'stopped':
            return 'Stopped at override conflict';
    }
}

function summarizeInspectionEvent(
    event: ReplayInspectionEventSummary,
): string {
    switch (event.status) {
        case 'runtime_unsupported':
            return event.support.summary;
        case 'no_logged_reference':
            return 'No logged determine-basal result was available for this comparison.';
        case 'within_tolerance':
            return 'Original replay stayed within tolerance for every inspectable logged frame.';
        case 'drift_detected':
            return 'First logged-baseline drift frame is available for detailed inspection.';
        case 'not_run':
            return 'Counterfactual emulation did not execute for this replay.';
        case 'aligned':
            return 'Counterfactual replay remained aligned with the original branch for every inspectable frame.';
        case 'diverged':
            return 'First counterfactual divergence frame is available for detailed inspection.';
        case 'stopped':
            return event.counterfactualStop?.message
                ?? 'Counterfactual replay stopped at a logged override conflict.';
    }
}

function inspectLabelForStatus(
    status: ReplayInspectionStatus,
): string | undefined {
    switch (status) {
        case 'drift_detected':
            return 'Inspect drift frame';
        case 'diverged':
            return 'Inspect divergence frame';
        case 'stopped':
            return 'Inspect stop frame';
        default:
            return undefined;
    }
}

function describeStatusCardSelection(
    key: ReplayInspectionSummaryKey,
    rows: readonly ReplayInspectionSummaryRow[],
): string {
    const row = rows.find((candidate) => candidate.key === key);
    if (!row) {
        return key === 'firstOriginalDrift'
            ? 'original parity row'
            : 'counterfactual status row';
    }

    if (row.key === 'firstOriginalDrift') {
        return row.status === 'drift_detected'
            ? 'original drift row'
            : 'original parity row';
    }

    switch (row.status) {
        case 'aligned':
            return 'counterfactual alignment row';
        case 'diverged':
            return 'counterfactual divergence row';
        case 'stopped':
            return 'counterfactual stop row';
        default:
            return 'counterfactual status row';
    }
}

export function describeReplayInspectionOrigin(
    origin: ReplayInspectionSelectionOrigin | null,
    rows: readonly ReplayInspectionSummaryRow[] = [],
): string {
    if (!origin) {
        return 'selection';
    }

    if (origin.source === 'chart') {
        return 'chart selection';
    }

    return describeStatusCardSelection(origin.key, rows);
}

function toSummaryRow(
    key: ReplayInspectionSummaryKey,
    event: ReplayInspectionEventSummary,
): ReplayInspectionSummaryRow {
    return {
        key,
        label: event.label,
        status: event.status,
        statusLabel: formatReplayInspectionStatus(event.status),
        supportLabel: event.support.label,
        summary: summarizeInspectionEvent(event),
        reasonSummary: event.reasons[0],
        time: event.time,
        timeIso: event.timeIso,
        canInspect: typeof event.time === 'number',
        inspectLabel: inspectLabelForStatus(event.status),
    };
}

export function buildReplayInspectionSummaryRows(
    inspection: ReplayInspectionModel | undefined,
): ReplayInspectionSummaryRow[] {
    if (!inspection) {
        return [];
    }

    return [
        toSummaryRow('firstOriginalDrift', inspection.firstOriginalDrift),
        toSummaryRow(
            'firstEmulatedDivergence',
            inspection.firstEmulatedDivergence,
        ),
    ];
}

/**
 * The inspector deliberately treats missing timestamps as a visible failure mode.
 * A malformed click should not blank the panel if the operator already has a good
 * frame open; keeping the last resolved payload visible makes the broken path easy
 * to spot and keeps the browser review usable.
 */
export function buildReplayInspectorViewModel(
    input: ReplayInspectorViewModelInput,
): ReplayInspectorViewModel {
    const rows = buildReplayInspectionSummaryRows(input.report?.inspection);
    const support = input.report?.inspection.support;

    if (
        input.selection.activeTimestamp === null
        || !input.parsedLog
        || !input.report
    ) {
        return {
            kind: 'empty',
            rows,
            support,
            title: input.report
                ? 'Select a replay frame to inspect'
                : 'Import a replay log to inspect first drift',
            message: input.report
                ? 'Use a chart point or one of the replay status rows to open the detailed panel.'
                : 'The detailed inspector appears once replay validation data is available.',
        };
    }

    const selectionTimestamp = input.selection.activeTimestamp;
    const resolved = buildSelectedFrameInspection(
        input.parsedLog.frames,
        input.results,
        input.report,
        selectionTimestamp,
    );
    const selectionSourceLabel = describeReplayInspectionOrigin(
        input.selection.origin,
        rows,
    );

    if (resolved) {
        return {
            kind: 'selected',
            rows,
            support,
            selection: input.selection,
            selectionSourceLabel,
            selectedFrame: resolved,
        };
    }

    return {
        kind: 'unavailable',
        rows,
        support,
        selection: input.selection,
        selectionSourceLabel,
        message: `No replay inspection payload is available for ${new Date(selectionTimestamp).toISOString()}. The last resolved frame stays visible until you choose another frame or reload the log.`,
        preservedFrame: input.previousResolved,
    };
}
