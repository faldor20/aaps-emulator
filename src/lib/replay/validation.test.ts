import { describe, expect, it } from 'vitest';

import multiStepDivergenceLog from '../fixtures/golden/multi-step-divergence.jsonl?raw';
import partialApproximateLog from '../fixtures/golden/partial-approximate.jsonl?raw';
import seededExactLog from '../fixtures/golden/seeded-exact.jsonl?raw';
import { parseLog } from '../readaapslog';
import { runReplayEmulation } from './branch';
import { buildReplayValidationReport, summarizeValidationWarnings } from './validation';

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

describe('replay validation reporting', () => {
    it('keeps a fully seeded fixture exact while separating validation drift from fidelity', () => {
        const parsed = parseLog(seededExactLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(report.fidelity.level).toBe('exact');
        expect(report.missingEventClasses).toEqual([]);
        expect(report.summary.loggedFrameCount).toBe(1);
        expect(report.summary.originalWithinToleranceCount).toBeLessThanOrEqual(1);
        expect(report.summary.warnings.every((warning) => warning.code !== 'missing_seed_history')).toBe(true);
    });

    it('keeps partial fixtures approximate with stable missing coverage warnings', () => {
        const parsed = parseLog(partialApproximateLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));

        expect(report.fidelity.level).toBe('approximate');
        expect(report.fidelity.reasons).toEqual(expect.arrayContaining([
            'history24 coverage is incomplete or missing',
            'basal profile coverage is incomplete or missing',
        ]));
        expect(summarizeValidationWarnings(report)).toEqual(expect.arrayContaining([
            '24h replay history is missing or incomplete.',
            'Replay basal profile is missing or incomplete.',
        ]));
    });

    it('computes aggregate drift and emulated divergence for multi-step fixtures', () => {
        const parsed = parseLog(multiStepDivergenceLog);
        const results = runReplayEmulation(parsed, insulinConfig, parsed.frames[0].input.currentTime, { sens: 38 });
        const report = buildReplayValidationReport(parsed, results);

        expect(report.frames).toHaveLength(3);
        expect(report.summary.loggedFrameCount).toBe(3);
        expect(report.summary.originalWithinToleranceCount).toBeLessThan(3);
        expect(report.summary.meanAbsEventualBgDelta).toBeGreaterThan(0);
        expect(report.summary.maxAbsEventualBgDelta).toBeGreaterThan(0);
        expect(report.summary.firstOriginalDriftTime).toBeDefined();
        expect(report.summary.emulatedDivergenceFrameCount).toBeGreaterThan(0);
        expect(report.summary.firstEmulatedDivergenceTime).toBeDefined();
        expect(summarizeValidationWarnings(report)).toEqual(expect.arrayContaining([
            'Original replay drifts materially from logged outputs.',
            'Emulated branch diverges from original replay after the override point.',
        ]));
    });

    it('dedupes validation warnings for UI consumption', () => {
        const parsed = parseLog(partialApproximateLog);
        const report = buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));
        const messages = summarizeValidationWarnings(report);

        expect(new Set(messages).size).toBe(messages.length);
    });
});
