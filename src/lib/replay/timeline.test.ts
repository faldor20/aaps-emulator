import { describe, expect, it } from 'vitest';

import seededLog from '../fixtures/analysis-log.schema-v2.seeded.jsonl?raw';
import sampleAnalysisLog from '../fixtures/analysis-log.sample.jsonl?raw';
import { parseLog } from '../readaapslog';
import { buildCanonicalReplayTimeline, getTimelineEntriesAtTime, getTimelineSliceBetween } from './timeline';

describe('replay timeline', () => {
    it('keeps treatment entries time-sorted for runtime replay', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);

        expect(timeline.loopControlledEntries.every((entry) => entry.kind === 'loop_controlled_dosing')).toBe(true);
        expect(timeline.loopControlledEntries.map((entry) => entry.time)).toEqual([...timeline.loopControlledEntries.map((entry) => entry.time)].sort((left, right) => left - right));
        expect(timeline.fixedNonLoopEntries).toEqual([]);
    });

    it('returns no runtime timeline treatments for unsupported logs', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const timeline = buildCanonicalReplayTimeline(parsed);

        expect(timeline.loopControlledEntries).toEqual([]);
        expect(timeline.fixedNonLoopEntries).toEqual([]);
    });

    it('includes runtime treatments only when replay is supported', () => {
        const unsupported = buildCanonicalReplayTimeline(parseLog(sampleAnalysisLog));
        const exact = buildCanonicalReplayTimeline(parseLog(seededLog));

        expect(unsupported.loopControlledEntries.some((entry) => entry.kind === 'loop_controlled_dosing')).toBe(false);
        expect(exact.loopControlledEntries.some((entry) => entry.kind === 'loop_controlled_dosing')).toBe(true);
    });

    it('keeps same-timestamp entries out of pre-frame slices', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const firstFrameTime = parsed.frames[0].timestamp;

        expect(getTimelineSliceBetween(undefined, firstFrameTime, timeline.loopControlledEntries)).toEqual([]);
        expect(getTimelineEntriesAtTime(firstFrameTime, timeline.loopControlledEntries).length).toBeGreaterThan(0);
    });
});
