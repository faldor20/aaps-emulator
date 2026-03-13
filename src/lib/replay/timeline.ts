import { buildReplayHistory, getReplayHistoryItemDedupeKey, getReplayHistoryItemTimestamp, mergeReplayHistorySorted } from '../replayHistory';
import type { DetermineBasalResult, ParsedAnalysisLog, ReplayCanonicalEvent, ReplayFrame, ReplayHistoryItem, ReplayTimeline, ReplayTimelineEntry, ReplayTimelineTreatmentEntry } from '../types';

const CHECKPOINT_KIND_ORDER = 2;

function getTreatmentKindOrder(entry: ReplayTimelineTreatmentEntry): number {
    return entry.kind === 'treatment' ? 0 : 1;
}

function getCanonicalEventIngestOrder(event: ReplayCanonicalEvent): number {
    return event.provenance.ingestOrder;
}

function timelineEntrySort(left: ReplayTimelineEntry, right: ReplayTimelineEntry): number {
    if (left.time !== right.time) {
        return left.time - right.time;
    }

    const leftKindOrder = left.kind === 'checkpoint' ? CHECKPOINT_KIND_ORDER : getTreatmentKindOrder(left);
    const rightKindOrder = right.kind === 'checkpoint' ? CHECKPOINT_KIND_ORDER : getTreatmentKindOrder(right);
    if (leftKindOrder !== rightKindOrder) {
        return leftKindOrder - rightKindOrder;
    }

    if (left.ingestOrder !== right.ingestOrder) {
        return left.ingestOrder - right.ingestOrder;
    }

    if (left.kind === 'checkpoint' || right.kind === 'checkpoint') {
        return 0;
    }

    return left.dedupeKey.localeCompare(right.dedupeKey);
}

function toTreatmentEntry(event: ReplayCanonicalEvent): ReplayTimelineTreatmentEntry {
    return {
        kind: 'treatment',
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
    const entries: ReplayTimelineEntry[] = [];

    parsedLog.canonicalEvents
        .filter((event) => event.includedInMergedHistory)
        .forEach((event) => {
            entries.push(toTreatmentEntry(event));
        });

    parsedLog.frames.forEach((frame, frameIndex) => {
        if (parsedLog.fidelitySummary.level === 'approximate') {
            entries.push(...createInferredTreatmentEntries(frameIndex, frame.input.currentTime, buildInferredHistoryFromLoggedResult(frame)));
        }

        entries.push({
            kind: 'checkpoint',
            time: frame.input.currentTime,
            ingestOrder: 1_000_000 + frameIndex,
            source: 'aps.determine_basal',
            payload: {
                frameIndex,
                frame,
            },
        });
    });

    entries.sort(timelineEntrySort);

    return {
        entries,
        checkpointIndices: entries.flatMap((entry, index) => (entry.kind === 'checkpoint' ? [index] : [])),
    };
}

export function getPreOverrideHistory(parsedLog: ParsedAnalysisLog, overrideStartTime?: number): ReplayHistoryItem[] {
    if (overrideStartTime === undefined) {
        return mergeReplayHistorySorted(parsedLog.replaySeed?.history ?? [], parsedLog.events);
    }

    const importedHistory = parsedLog.canonicalEvents
        .filter((event) => event.includedInMergedHistory && event.timestamp < overrideStartTime)
        .map((event) => event.historyItem);

    return mergeReplayHistorySorted([], importedHistory);
}

export function getTimelineSliceBetween(previousTime: number | undefined, nextTime: number, entries: ReplayTimelineEntry[]): ReplayTimelineEntry[] {
    return entries.filter((entry) => {
        if (entry.kind === 'checkpoint') {
            return false;
        }

        return (previousTime === undefined || entry.time > previousTime) && entry.time <= nextTime;
    });
}

export function buildInferredHistoryFromLoggedResult(frame: ReplayFrame): ReplayHistoryItem[] {
    const logged = frame.loggedResult;
    if (!logged) {
        return [];
    }

    const timestamp = new Date(logged.deliverAt ?? frame.input.currentTime);
    const inferredResult: DetermineBasalResult = {
        temp: logged.temp ?? 'absolute',
        bg: logged.bg ?? frame.input.glucoseStatus.glucose,
        tick: '',
        eventualBG: logged.eventualBG ?? frame.input.glucoseStatus.glucose,
        targetBG: logged.targetBG ?? frame.input.profile.target_bg,
        insulinReq: logged.insulinReq ?? 0,
        deliverAt: timestamp,
        sensitivityRatio: logged.sensitivityRatio ?? 1,
        variable_sens: logged.variable_sens ?? frame.input.profile.sens,
        predBGs: { IOB: [], ZT: [] },
        COB: frame.input.mealData.mealCOB,
        IOB: frame.input.iobData[0]?.iob ?? 0,
        reason: logged.reason ?? '',
        autoISF_msg: '',
        units: logged.units,
        rate: logged.rate,
        duration: logged.duration,
    };

    return buildReplayHistory(inferredResult, timestamp);
}

export function createInferredTreatmentEntries(frameIndex: number, frameTime: number, historyItems: ReplayHistoryItem[]): ReplayTimelineTreatmentEntry[] {
    return historyItems.map((historyItem, index) => ({
        kind: 'inferred-treatment',
        time: getReplayHistoryItemTimestamp(historyItem),
        ingestOrder: 2_000_000 + (frameIndex * 10) + index,
        source: 'logged-result',
        dedupeKey: `${getReplayHistoryItemDedupeKey(historyItem)}|inferred|${frameTime}|${index}`,
        payload: {
            historyItem,
            frameIndex,
            reason: 'inferred from logged determine-basal result',
        },
    }));
}
