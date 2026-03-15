import type {
    ReplayCanonicalLoopEvent,
    ReplayCanonicalPumpEnactEvent,
    ReplayDiagnostic,
    ReplayFrame,
} from '../types';

const ENACTMENT_WINDOW_MS = 2 * 60_000;

/**
 * Analyzes pump enact events against frames and loop events to produce diagnostics.
 *
 * Pump enactment is diagnostic/validation-only state. These diagnostics do not affect
 * runtime replay or causal branching.
 */
export function buildPumpEnactDiagnostics(
    pumpEnactEvents: readonly ReplayCanonicalPumpEnactEvent[],
    frames: readonly ReplayFrame[],
    loopEvents: readonly ReplayCanonicalLoopEvent[],
): ReplayDiagnostic[] {
    const diagnostics: ReplayDiagnostic[] = [];

    const treatmentEntityIds = new Set(
        loopEvents.map((e) => e.entityId).filter((id): id is string => id !== undefined),
    );

    for (const event of pumpEnactEvents) {
        if (event.action !== 'result') {
            continue;
        }

        if (event.status === 'failed' || event.status === 'rejected') {
            diagnostics.push({
                code: 'pump_enact_failure',
                message: `Pump enactment ${event.status} for ${event.commandType} at ${event.timestampIso}${event.message ? `: ${event.message}` : ''}.`,
                severity: 'warning',
                ingestOrder: event.provenance.ingestOrder,
                event: event.provenance.rawEvent,
                source: event.provenance.source,
                sourceName: event.provenance.sourceName,
                sourceOrder: event.provenance.sourceOrder,
            });
            continue;
        }

        if (event.status === 'modified') {
            diagnostics.push({
                code: 'pump_enact_modified',
                message: `Pump enacted value differs from requested for ${event.commandType} at ${event.timestampIso}.`,
                severity: 'info',
                ingestOrder: event.provenance.ingestOrder,
                event: event.provenance.rawEvent,
                source: event.provenance.source,
                sourceName: event.provenance.sourceName,
                sourceOrder: event.provenance.sourceOrder,
            });
            continue;
        }

        if (event.status === 'success' && event.linkedTreatmentEntityId !== undefined) {
            if (!treatmentEntityIds.has(event.linkedTreatmentEntityId)) {
                diagnostics.push({
                    code: 'pump_enact_treatment_missing',
                    message: `Successful pump enactment for ${event.commandType} at ${event.timestampIso} references treatment entity ${event.linkedTreatmentEntityId} which was not found in loop events.`,
                    severity: 'warning',
                    ingestOrder: event.provenance.ingestOrder,
                    event: event.provenance.rawEvent,
                    source: event.provenance.source,
                    sourceName: event.provenance.sourceName,
                    sourceOrder: event.provenance.sourceOrder,
                });
            }
        }
    }

    // Check each frame for missing enactment when a non-zero decision was logged
    const resultEventTimestamps = pumpEnactEvents
        .filter((e) => e.action === 'result')
        .map((e) => e.timestamp);

    for (const frame of frames) {
        if (!hasNonZeroDecision(frame)) {
            continue;
        }

        const frameTime = frame.input.currentTime;
        const hasNearbyEnactment = resultEventTimestamps.some(
            (t) => Math.abs(t - frameTime) <= ENACTMENT_WINDOW_MS,
        );

        if (!hasNearbyEnactment) {
            diagnostics.push({
                code: 'pump_enact_no_enactment',
                message: `Frame at ${new Date(frameTime).toISOString()} logged a non-zero decision but no pump enactment event was found within ${ENACTMENT_WINDOW_MS / 60_000} minutes.`,
                severity: 'info',
            });
        }
    }

    return diagnostics;
}

function hasNonZeroDecision(frame: ReplayFrame): boolean {
    const result = frame.loggedResult;
    if (!result) {
        return false;
    }

    const rate = result.rate ?? 0;
    const units = result.units ?? 0;
    return rate > 0 || units > 0;
}
