import type { ParsedAnalysisLog, ReplayCanonicalEvent, ReplayTimeline, ReplayTimelineEntry, ReplayTimelineTreatmentEntry } from '../types';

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

export function getTimelineSliceBetween(previousTime: number | undefined, nextTime: number, entries: ReplayTimelineEntry[]): ReplayTimelineEntry[] {
    return entries.filter((entry) => (previousTime === undefined || entry.time > previousTime) && entry.time < nextTime);
}

export function getTimelineEntriesAtTime(time: number, entries: ReplayTimelineEntry[]): ReplayTimelineEntry[] {
    return entries.filter((entry) => entry.time === time);
}
