import type {
    ParsedAnalysisLog,
    ReplayCanonicalFixedEvent,
    ReplayCanonicalGlucoseEvent,
    ReplayCanonicalPumpEnactEvent,
    ReplayRuntimeSupportedLoopEvent,
    ReplayFixedNonLoopEventEntry,
    ReplayGlucoseEventEntry,
    ReplayPumpEnactEventEntry,
    ReplayTimeline,
    ReplayTimelineCursor,
    ReplayTimelineFamily,
    ReplayTimelineFamilyEntries,
    ReplayTimelineEntry,
    ReplayTimelineTimeRange,
    ReplayTimelineTreatmentEntry,
} from '../types';

/**
 * Loop-controlled dosing sorts first at the same timestamp. This leaves room for future
 * fixed non-loop event kinds without making ordering ambiguous.
 */
function getTreatmentKindOrder(entry: ReplayTimelineTreatmentEntry): number {
    return entry.kind === 'loop_controlled_dosing' ? 0 : 1;
}

function getCanonicalEventIngestOrder(event: { provenance: { ingestOrder: number } }): number {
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

function toTreatmentEntry(event: ReplayRuntimeSupportedLoopEvent): ReplayTimelineTreatmentEntry {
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

function buildOrderKey(time: number, ingestOrder: number, suffix: string): string {
    return `${time}|${ingOrder(ingestOrder)}|${suffix}`;
}

function ingOrder(ingestOrder: number): string {
    return ingestOrder.toString().padStart(12, '0');
}

function toFixedNonLoopEntry(event: ReplayCanonicalFixedEvent): ReplayFixedNonLoopEventEntry {
    const ingestOrder = getCanonicalEventIngestOrder(event);
    return {
        kind: 'fixed_non_loop_event',
        time: event.timestamp,
        ingestOrder,
        source: event.provenance.source,
        orderKey: buildOrderKey(event.timestamp, ingestOrder, `${event.kind}|${event.entityId ?? ''}`),
        payload: event,
    };
}

function toGlucoseEntry(event: ReplayCanonicalGlucoseEvent): ReplayGlucoseEventEntry {
    const ingestOrder = getCanonicalEventIngestOrder(event);
    return {
        kind: 'glucose_event',
        time: event.timestamp,
        ingestOrder,
        source: event.provenance.source,
        orderKey: buildOrderKey(event.timestamp, ingestOrder, `${event.kind}|${event.entityId ?? ''}`),
        payload: event,
    };
}

function toPumpEnactEntry(event: ReplayCanonicalPumpEnactEvent): ReplayPumpEnactEventEntry {
    const ingestOrder = getCanonicalEventIngestOrder(event);
    return {
        kind: 'pump_enact_event',
        time: event.timestamp,
        ingestOrder,
        source: event.provenance.source,
        orderKey: buildOrderKey(event.timestamp, ingestOrder, `${event.kind}|${event.entityId ?? ''}`),
        payload: event,
    };
}

function timelineFamilyEntrySort(left: { time: number; ingestOrder: number; orderKey: string }, right: { time: number; ingestOrder: number; orderKey: string }): number {
    if (left.time !== right.time) {
        return left.time - right.time;
    }

    if (left.ingestOrder !== right.ingestOrder) {
        return left.ingestOrder - right.ingestOrder;
    }

    return left.orderKey.localeCompare(right.orderKey);
}

function buildRangesByTime(entries: Array<{ time: number }>): Map<number, ReplayTimelineTimeRange> {
    const rangesByTime = new Map<number, ReplayTimelineTimeRange>();

    for (const [index, entry] of entries.entries()) {
        const existing = rangesByTime.get(entry.time);
        if (existing) {
            existing.endIndex = index + 1;
            continue;
        }

        rangesByTime.set(entry.time, {
            startIndex: index,
            endIndex: index + 1,
        });
    }

    return rangesByTime;
}

export function createReplayTimelineCursor(): ReplayTimelineCursor {
    return {
        nextLoopControlledEntryIndex: 0,
        nextFixedNonLoopEntryIndex: 0,
        nextGlucoseEntryIndex: 0,
        nextPumpEnactEntryIndex: 0,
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
    const runtimeLoopEvents = parsedLog.replayRuntime.mode === 'exact_replay_supported'
        ? parsedLog.replayRuntime.contract.loopEvents
        : [];
    return buildReplayTimelineFromLoopEvents(parsedLog, runtimeLoopEvents);
}

/**
 * Checkpoint validation needs the parsed supported loop history even when runtime exact
 * replay is downgraded for unrelated reasons.
 */
export function buildReplayTimelineFromLoopEvents(
    parsedLog: ParsedAnalysisLog,
    loopEvents: readonly ReplayRuntimeSupportedLoopEvent[],
): ReplayTimeline {
    const runtimeLoopEvents = [...loopEvents];

    const loopControlledEntries = runtimeLoopEvents.map(toTreatmentEntry);
    const fixedNonLoopEntries = parsedLog.fixedEvents.map(toFixedNonLoopEntry);
    const glucoseEntries = parsedLog.glucoseEvents.map(toGlucoseEntry);
    const pumpEnactEntries = parsedLog.pumpEnactEvents.map(toPumpEnactEntry);

    loopControlledEntries.sort(timelineEntrySort);
    fixedNonLoopEntries.sort(timelineFamilyEntrySort);
    glucoseEntries.sort(timelineFamilyEntrySort);
    pumpEnactEntries.sort(timelineFamilyEntrySort);

    return {
        loopControlledEntries,
        loopControlledRangesByTime: buildRangesByTime(loopControlledEntries),
        fixedNonLoopEntries,
        fixedNonLoopRangesByTime: buildRangesByTime(fixedNonLoopEntries),
        glucoseEntries,
        glucoseRangesByTime: buildRangesByTime(glucoseEntries),
        pumpEnactEntries,
        pumpEnactRangesByTime: buildRangesByTime(pumpEnactEntries),
    };
}

export function takeTimelineSliceBeforeTime(cursor: ReplayTimelineCursor, nextTime: number, entries: ReplayTimelineEntry[]): {
    entries: ReplayTimelineEntry[];
    cursor: ReplayTimelineCursor;
} {
    let endIndex = cursor.nextLoopControlledEntryIndex;

    while (endIndex < entries.length && entries[endIndex].time < nextTime) {
        endIndex += 1;
    }

    return {
        entries: entries.slice(cursor.nextLoopControlledEntryIndex, endIndex),
        cursor: {
            ...cursor,
            nextLoopControlledEntryIndex: endIndex,
        },
    };
}

function getFamilyEntries(timeline: ReplayTimeline, family: ReplayTimelineFamily): ReplayTimelineFamilyEntries[ReplayTimelineFamily] {
    switch (family) {
        case 'loop':
            return timeline.loopControlledEntries;
        case 'fixed':
            return timeline.fixedNonLoopEntries;
        case 'glucose':
            return timeline.glucoseEntries;
        case 'pump_enact':
            return timeline.pumpEnactEntries;
    }
}

function getFamilyRanges(timeline: ReplayTimeline, family: ReplayTimelineFamily): Map<number, ReplayTimelineTimeRange> {
    switch (family) {
        case 'loop':
            return timeline.loopControlledRangesByTime;
        case 'fixed':
            return timeline.fixedNonLoopRangesByTime;
        case 'glucose':
            return timeline.glucoseRangesByTime;
        case 'pump_enact':
            return timeline.pumpEnactRangesByTime;
    }
}

function getCursorIndex(cursor: ReplayTimelineCursor, family: ReplayTimelineFamily): number {
    switch (family) {
        case 'loop':
            return cursor.nextLoopControlledEntryIndex;
        case 'fixed':
            return cursor.nextFixedNonLoopEntryIndex;
        case 'glucose':
            return cursor.nextGlucoseEntryIndex;
        case 'pump_enact':
            return cursor.nextPumpEnactEntryIndex;
    }
}

function withCursorIndex(cursor: ReplayTimelineCursor, family: ReplayTimelineFamily, nextIndex: number): ReplayTimelineCursor {
    switch (family) {
        case 'loop':
            return { ...cursor, nextLoopControlledEntryIndex: nextIndex };
        case 'fixed':
            return { ...cursor, nextFixedNonLoopEntryIndex: nextIndex };
        case 'glucose':
            return { ...cursor, nextGlucoseEntryIndex: nextIndex };
        case 'pump_enact':
            return { ...cursor, nextPumpEnactEntryIndex: nextIndex };
    }
}

export function takeTimelineFamilySliceBeforeTime<T extends ReplayTimelineFamily>(
    cursor: ReplayTimelineCursor,
    nextTime: number,
    timeline: ReplayTimeline,
    family: T,
): {
    entries: ReplayTimelineFamilyEntries[T];
    cursor: ReplayTimelineCursor;
} {
    const entries = getFamilyEntries(timeline, family) as ReplayTimelineFamilyEntries[T];
    const startIndex = getCursorIndex(cursor, family);
    let endIndex = startIndex;

    while (endIndex < entries.length && entries[endIndex].time < nextTime) {
        endIndex += 1;
    }

    return {
        entries: entries.slice(startIndex, endIndex) as ReplayTimelineFamilyEntries[T],
        cursor: withCursorIndex(cursor, family, endIndex),
    };
}

export function takeTimelineFamilySliceThroughTime<T extends ReplayTimelineFamily>(
    cursor: ReplayTimelineCursor,
    time: number,
    timeline: ReplayTimeline,
    family: T,
): {
    entries: ReplayTimelineFamilyEntries[T];
    cursor: ReplayTimelineCursor;
} {
    const entries = getFamilyEntries(timeline, family) as ReplayTimelineFamilyEntries[T];
    const startIndex = getCursorIndex(cursor, family);
    let endIndex = startIndex;

    while (endIndex < entries.length && entries[endIndex].time <= time) {
        endIndex += 1;
    }

    return {
        entries: entries.slice(startIndex, endIndex) as ReplayTimelineFamilyEntries[T],
        cursor: withCursorIndex(cursor, family, endIndex),
    };
}

export function advanceTimelineCursorPastTime(cursor: ReplayTimelineCursor, time: number, timeline: ReplayTimeline): ReplayTimelineCursor {
    const range = timeline.loopControlledRangesByTime.get(time);
    if (!range) {
        return cursor;
    }

    return {
        ...cursor,
        nextLoopControlledEntryIndex: Math.max(cursor.nextLoopControlledEntryIndex, range.endIndex),
    };
}

export function advanceTimelineFamilyCursorPastTime(
    cursor: ReplayTimelineCursor,
    time: number,
    timeline: ReplayTimeline,
    family: ReplayTimelineFamily,
): ReplayTimelineCursor {
    const range = getFamilyRanges(timeline, family).get(time);
    if (!range) {
        return cursor;
    }

    return withCursorIndex(cursor, family, Math.max(getCursorIndex(cursor, family), range.endIndex));
}

export function getReplayTimelineRangeAtTime(time: number, timeline: ReplayTimeline): ReplayTimelineTimeRange | undefined {
    const range = timeline.loopControlledRangesByTime.get(time);
    return range ? { ...range } : undefined;
}

export function getReplayTimelineFamilyRangeAtTime(
    time: number,
    timeline: ReplayTimeline,
    family: ReplayTimelineFamily,
): ReplayTimelineTimeRange | undefined {
    const range = getFamilyRanges(timeline, family).get(time);
    return range ? { ...range } : undefined;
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
export function getTimelineEntriesAtTime(time: number, timeline: ReplayTimeline): ReplayTimelineEntry[] {
    const range = getReplayTimelineRangeAtTime(time, timeline);
    if (!range) {
        return [];
    }

    return timeline.loopControlledEntries.slice(range.startIndex, range.endIndex);
}

export function getTimelineFamilyEntriesAtTime<T extends ReplayTimelineFamily>(
    time: number,
    timeline: ReplayTimeline,
    family: T,
): ReplayTimelineFamilyEntries[T] {
    const range = getReplayTimelineFamilyRangeAtTime(time, timeline, family);
    if (!range) {
        return [] as ReplayTimelineFamilyEntries[T];
    }

    return getFamilyEntries(timeline, family).slice(range.startIndex, range.endIndex) as ReplayTimelineFamilyEntries[T];
}
