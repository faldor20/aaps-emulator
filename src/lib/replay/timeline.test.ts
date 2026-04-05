import { describe, expect, it } from 'vitest';

import seededLog from '../fixtures/analysis-log.schema-v3.seeded.jsonl?raw';
import determineOnlyLog from '../fixtures/analysis-log.schema-v3.determine-only.jsonl?raw';
import v3FoundationLog from '../fixtures/analysis-log.schema-v3.foundation.jsonl?raw';
import { parseLog } from '../readaapslog';
import {
    advanceTimelineFamilyCursorPastTime,
    buildCanonicalReplayTimeline,
    createReplayTimelineCursor,
    getReplayTimelineFamilyRangeAtTime,
    getTimelineFamilyEntriesAtTime,
    getReplayTimelineRangeAtTime,
    getTimelineEntriesAtTime,
    takeTimelineFamilySliceBeforeTime,
    getTimelineSliceBetween,
    takeTimelineSliceBeforeTime,
    takeTimelineFamilySliceThroughTime,
} from './timeline';

describe('replay timeline', () => {
    it('keeps treatment entries time-sorted for runtime replay', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);

        expect(timeline.loopControlledEntries.every((entry) => entry.kind === 'loop_controlled_dosing')).toBe(true);
        expect(timeline.loopControlledEntries.map((entry) => entry.time)).toEqual([...timeline.loopControlledEntries.map((entry) => entry.time)].sort((left, right) => left - right));
        expect(timeline.fixedNonLoopEntries).toEqual([]);
        expect(timeline.glucoseEntries).toEqual([]);
        expect(timeline.pumpEnactEntries).toEqual([]);
    });

    it('returns no runtime timeline treatments for unsupported logs', () => {
        const parsed = parseLog(determineOnlyLog);
        const timeline = buildCanonicalReplayTimeline(parsed);

        expect(timeline.loopControlledEntries).toEqual([]);
        expect(timeline.fixedNonLoopEntries).toEqual([]);
        expect(timeline.glucoseEntries).toEqual([]);
        expect(timeline.pumpEnactEntries).toEqual([]);
    });

    it('includes runtime treatments only when replay is supported', () => {
        const unsupported = buildCanonicalReplayTimeline(parseLog(determineOnlyLog));
        const exact = buildCanonicalReplayTimeline(parseLog(seededLog));

        expect(unsupported.loopControlledEntries.some((entry) => entry.kind === 'loop_controlled_dosing')).toBe(false);
        expect(exact.loopControlledEntries.some((entry) => entry.kind === 'loop_controlled_dosing')).toBe(true);
    });

    it('keeps same-timestamp entries out of pre-frame slices', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const firstFrameTime = parsed.frames[0].timestamp;

        expect(getTimelineSliceBetween(undefined, firstFrameTime, timeline.loopControlledEntries)).toEqual([]);
        expect(getTimelineEntriesAtTime(firstFrameTime, timeline).length).toBeGreaterThan(0);
    });

    it('indexes same-timestamp ranges and advances cursor without crossing the boundary', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const firstFrameTime = parsed.frames[0].timestamp;

        const atTime = getTimelineEntriesAtTime(firstFrameTime, timeline);
        const { entries: beforeTime, cursor } = takeTimelineSliceBeforeTime(
            createReplayTimelineCursor(),
            firstFrameTime,
            timeline.loopControlledEntries,
        );

        expect(atTime.length).toBeGreaterThan(0);
        expect(beforeTime).toEqual([]);
        expect(cursor.nextLoopControlledEntryIndex).toBe(0);
        expect(getReplayTimelineRangeAtTime(firstFrameTime, timeline)).toEqual({
            startIndex: 0,
            endIndex: atTime.length,
        });
    });

    it('indexes deterministic same-timestamp ranges for fixed, glucose, and pump enact families', () => {
        const parsed = parseLog(v3FoundationLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const fixedTimestamp = parsed.fixedEvents[0]?.timestamp;
        const glucoseTimestamp = parsed.glucoseEvents[0]?.timestamp;
        const pumpTimestamp = parsed.pumpEnactEvents[0]?.timestamp;

        if (fixedTimestamp === undefined || glucoseTimestamp === undefined || pumpTimestamp === undefined) {
            throw new Error('expected fixture timestamps');
        }

        expect(timeline.fixedNonLoopEntries.map((entry) => entry.time)).toEqual([1710000120000, 1710000180000, 1710000240000]);
        expect(timeline.fixedNonLoopEntries.map((entry) => entry.payload.kind)).toEqual(['carbs', 'temp_target', 'running_mode']);
        expect(getReplayTimelineFamilyRangeAtTime(fixedTimestamp, timeline, 'fixed')).toEqual({ startIndex: 0, endIndex: 1 });
        expect(getTimelineFamilyEntriesAtTime(fixedTimestamp, timeline, 'fixed').map((entry) => entry.payload.kind)).toEqual(['carbs']);
        expect(getTimelineFamilyEntriesAtTime(glucoseTimestamp, timeline, 'glucose').map((entry) => entry.payload.kind)).toEqual(['glucose_sample']);
        expect(getTimelineFamilyEntriesAtTime(pumpTimestamp, timeline, 'pump_enact').map((entry) => entry.payload.kind)).toEqual(['pump_enact']);
    });

    it('advances independent family cursors without disturbing loop cursor state', () => {
        const parsed = parseLog(v3FoundationLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const lastFixedTimestamp = parsed.fixedEvents.at(-1)?.timestamp;
        const glucoseTimestamp = parsed.glucoseEvents[0]?.timestamp;
        const pumpTimestamp = parsed.pumpEnactEvents[0]?.timestamp;

        if (lastFixedTimestamp === undefined || glucoseTimestamp === undefined || pumpTimestamp === undefined) {
            throw new Error('expected fixture timestamps');
        }

        const fixedSlice = takeTimelineFamilySliceBeforeTime(createReplayTimelineCursor(), lastFixedTimestamp + 1, timeline, 'fixed');
        expect(fixedSlice.entries.map((entry) => entry.payload.kind)).toEqual(['carbs', 'temp_target', 'running_mode']);
        expect(fixedSlice.cursor.nextFixedNonLoopEntryIndex).toBe(3);
        expect(fixedSlice.cursor.nextLoopControlledEntryIndex).toBe(0);

        const glucoseCursor = advanceTimelineFamilyCursorPastTime(createReplayTimelineCursor(), glucoseTimestamp, timeline, 'glucose');
        expect(glucoseCursor.nextGlucoseEntryIndex).toBe(1);
        expect(glucoseCursor.nextLoopControlledEntryIndex).toBe(0);

        const pumpCursor = advanceTimelineFamilyCursorPastTime(createReplayTimelineCursor(), pumpTimestamp, timeline, 'pump_enact');
        expect(pumpCursor.nextPumpEnactEntryIndex).toBe(1);
        expect(pumpCursor.nextFixedNonLoopEntryIndex).toBe(0);
    });

    it('can take through-time family slices so shared events apply on the frame timestamp', () => {
        const parsed = parseLog(v3FoundationLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const cursor = createReplayTimelineCursor();
        const frameTime = parsed.frames[0].timestamp;

        const fixedSlice = takeTimelineFamilySliceThroughTime(cursor, frameTime, timeline, 'fixed');
        const glucoseSlice = takeTimelineFamilySliceThroughTime(cursor, frameTime, timeline, 'glucose');

        expect(fixedSlice.entries.map((entry) => entry.payload.kind)).toEqual(['carbs', 'temp_target', 'running_mode']);
        expect(glucoseSlice.entries.map((entry) => entry.payload.kind)).toEqual(['glucose_sample']);
    });
});
