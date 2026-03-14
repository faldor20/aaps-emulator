import type { ParsedAnalysisLog, ReplayCanonicalEvent, ReplayTimeline, ReplayTimelineEntry, ReplayTimelineTreatmentEntry } from '../types';

/**
 * Loop-controlled dosing sorts first at the same timestamp. This leaves room for future
 * fixed non-loop event kinds without making ordering ambiguous.
 */
function getTreatmentKindOrder(entry: ReplayTimelineTreatmentEntry): number {
    return entry.kind === 'loop_controlled_dosing' ? 0 : 1;
}

function getCanonicalEventIngestOrder(event: ReplayCanonicalEvent): number {
    return event.provenance.ingestOrder;
}

function timelineEntrySort(left: ReplayTimelineEntry, right: ReplayTimelineEntry): number {
    if (left.time !== right.time) {
        return left.time - right.time;
    }

    const leftKindOrder = getTreatmentKindOrder(left);
    const rightKindOrder = getTreatmentKindOrder(right);
    if (leftKindOrder !== rightKindOrder) {
        return leftKindOrder - rightKindOrder;
    }

    if (left.ingestOrder !== right.ingestOrder) {
        return left.ingestOrder - right.ingestOrder;
    }

    return left.dedupeKey.localeCompare(right.dedupeKey);
}

function toTreatmentEntry(event: ReplayCanonicalEvent): ReplayTimelineTreatmentEntry {
    return {
        kind: 'loop_controlled_dosing',
        time: event.timestamp,
        ingestOrder: getCanonicalEventIngestOrder(event),
        source: event.provenance.source,
        dedupeKey: event.dedupeKey,
        payload: {
            historyItem: event.historyItem,
            canonicalEvent: event,
        },
    };
}

/**
 * Converts imported canonical events into the ordered replay timeline consumed by the
 * branch runner.
 *
 * Today only loop-controlled dosing lives in the runtime timeline. Fixed non-loop
 * events are intentionally kept conceptually separate because both branches should see
 * them identically rather than treat them as branch-local loop history.
 */
export function buildCanonicalReplayTimeline(parsedLog: ParsedAnalysisLog): ReplayTimeline {
    const runtimeEvents = parsedLog.replayRuntime.mode === 'exact_replay_supported'
        ? parsedLog.replayRuntime.contract.events
        : [];

    const loopControlledEntries = runtimeEvents.map(toTreatmentEntry);

    loopControlledEntries.sort(timelineEntrySort);

    return {
        loopControlledEntries,
        fixedNonLoopEntries: [],
    };
}

/**
 * Returns entries strictly before the frame boundary.
 * Same-timestamp entries are handled separately so the frame decision itself stays a
 * clean split boundary.
 */
export function getTimelineSliceBetween(previousTime: number | undefined, nextTime: number, entries: ReplayTimelineEntry[]): ReplayTimelineEntry[] {
    return entries.filter((entry) => (previousTime === undefined || entry.time > previousTime) && entry.time < nextTime);
}

/** Returns entries that happen exactly on the frame timestamp. */
export function getTimelineEntriesAtTime(time: number, entries: ReplayTimelineEntry[]): ReplayTimelineEntry[] {
    return entries.filter((entry) => entry.time === time);
}
