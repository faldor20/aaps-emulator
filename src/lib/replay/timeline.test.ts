import { describe, expect, it } from 'vitest';

import seededLog from '../fixtures/analysis-log.schema-v2.seeded.jsonl?raw';
import sampleAnalysisLog from '../fixtures/analysis-log.sample.jsonl?raw';
import { parseLog } from '../readaapslog';
import { buildCanonicalReplayTimeline } from './timeline';

describe('replay timeline', () => {
    it('orders treatments before checkpoints at the same timestamp', () => {
        const parsed = parseLog(seededLog);
        const timeline = buildCanonicalReplayTimeline(parsed);
        const matching = timeline.entries.filter((entry) => entry.time === parsed.frames[0].input.currentTime);

        expect(matching.map((entry) => entry.kind)).toEqual(['treatment', 'checkpoint']);
    });

    it('keeps v1 logs timeline-compatible', () => {
        const parsed = parseLog(sampleAnalysisLog);
        const timeline = buildCanonicalReplayTimeline(parsed);

        expect(timeline.entries.some((entry) => entry.kind === 'checkpoint')).toBe(true);
        expect(timeline.entries.some((entry) => entry.kind === 'treatment')).toBe(true);
    });

    it('adds inferred treatments to approximate timelines only', () => {
        const approximate = buildCanonicalReplayTimeline(parseLog(sampleAnalysisLog));
        const exact = buildCanonicalReplayTimeline(parseLog(seededLog));

        expect(approximate.entries.filter((entry) => entry.kind === 'inferred-treatment')).toHaveLength(2);
        expect(exact.entries.some((entry) => entry.kind === 'inferred-treatment')).toBe(false);
    });
});
