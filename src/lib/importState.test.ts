import { beforeEach, describe, expect, it } from 'vitest';

import partialSeedLog from './fixtures/analysis-log.schema-v3.partial-seed.jsonl?raw';
import seededLog from './fixtures/analysis-log.schema-v3.seeded.jsonl?raw';
import {
    ImportFlowError,
    importState,
    resetImportState,
    setImportFailure,
    setImportLoading,
    setImportOutcome,
} from './importState';
import { rehydrateSavedLogContent } from './indexdb';
import { runReplayEmulation } from './replay/branch';
import { buildReplayValidationReport } from './replay/validation';
import { parseLog } from './readaapslog';
import type { InsulinConfig } from './types';

const insulinConfig: InsulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: false,
    insulinPeakTime: 55,
};

function buildReport(logText: string) {
    const parsed = parseLog(logText);
    return buildReplayValidationReport(parsed, runReplayEmulation(parsed, insulinConfig));
}

describe('importState', () => {
    beforeEach(() => {
        resetImportState();
    });

    it('tracks exact imports as success with a replay snapshot', () => {
        const report = buildReport(seededLog);

        const state = setImportOutcome('file_import', 'seeded.analysis.log', report);

        expect(state.kind).toBe('success');
        if (state.kind !== 'success') {
            throw new Error('expected success state');
        }

        expect(state.snapshot.runtimeMode).toBe('exact_replay_supported');
        expect(state.snapshot.warningSections.map((section) => section.key)).toContain('runtimeNotes');
        expect(importState.get()).toEqual(state);
    });

    it('tracks validation-only imports as downgraded with grouped warning sections', () => {
        const report = buildReport(partialSeedLog);

        const state = setImportOutcome('saved_log_reload', 'partial.analysis.log', report);

        expect(state.kind).toBe('downgraded');
        if (state.kind !== 'downgraded') {
            throw new Error('expected downgraded state');
        }

        expect(state.headline).toBe('Saved log loaded with validation-only replay');
        expect(state.detail).toContain('validation-only mode');
        expect(state.snapshot.runtimeMode).toBe('validation_only_unsupported');
        expect(state.snapshot.warningSections.map((section) => section.key)).toContain('runtimeUnsupported');
        expect(
            state.snapshot.warningSections.find((section) => section.key === 'runtimeUnsupported')?.warningCount,
        ).toBeGreaterThan(0);
        expect(state.snapshot.warningCount).toBeGreaterThan(0);
    });

    it('records loading state before async import work completes', () => {
        const state = setImportLoading('file_import', 'archive.zip');

        expect(state).toEqual({
            kind: 'loading',
            operation: 'file_import',
            label: 'archive.zip',
            headline: 'Importing log',
            detail: 'Preparing archive.zip for replay validation.',
        });
    });

    it('maps explicit import failures to stable failure codes', () => {
        const state = setImportFailure(
            'file_import',
            'archive.zip',
            new ImportFlowError('missing_analysis_log', 'No analysis.log files found.', ['Pick analysis.log or a zip containing it.']),
            false,
        );

        expect(state).toMatchObject({
            kind: 'failure',
            code: 'missing_analysis_log',
            preservedReplay: false,
            detail: 'No analysis.log files found.',
            details: ['Pick analysis.log or a zip containing it.'],
        });
    });

    it('maps unsupported schema errors to a deterministic failure state', () => {
        const state = setImportFailure(
            'file_import',
            'legacy.analysis.log',
            new Error('Unsupported analysis log schema version: 2. analysis.log v3 is required.'),
            true,
        );

        expect(state).toMatchObject({
            kind: 'failure',
            code: 'unsupported_schema',
            preservedReplay: true,
        });
        if (state.kind !== 'failure') {
            throw new Error('expected failure state');
        }
        expect(state.details).toContain('Only analysis.log schema v3 imports are supported.');
    });

    it('maps stale saved-log reload failures to a stable stale_saved_log code', () => {
        setImportOutcome('file_import', 'seeded.analysis.log', buildReport(seededLog));

        const state = setImportFailure(
            'saved_log_reload',
            'seeded.analysis.log',
            new Error('Saved log cache is stale. Re-import the original analysis.log.'),
            true,
        );

        expect(state).toMatchObject({
            kind: 'failure',
            operation: 'saved_log_reload',
            code: 'stale_saved_log',
            preservedReplay: true,
        });
        if (state.kind !== 'failure') {
            throw new Error('expected failure state');
        }
        expect(state.details).toContain('Re-import the original analysis.log so the cache can be rebuilt.');
    });

    it('maps malformed saved-log reload failures to a stable saved_log_malformed code', () => {
        setImportOutcome('file_import', 'seeded.analysis.log', buildReport(seededLog));

        const state = setImportFailure(
            'saved_log_reload',
            'seeded.analysis.log',
            new SyntaxError('Unexpected token b in JSON at position 1'),
            true,
        );

        expect(state).toMatchObject({
            kind: 'failure',
            operation: 'saved_log_reload',
            code: 'saved_log_malformed',
            preservedReplay: true,
        });
        if (state.kind !== 'failure') {
            throw new Error('expected failure state');
        }
        expect(state.details).toContain('The cached saved-log payload could not be parsed safely.');
    });

    it('recovers cleanly from a failure once a later import succeeds', () => {
        setImportFailure(
            'saved_log_reload',
            'stale cache',
            new Error('Saved log cache is stale. Re-import the original analysis.log.'),
            true,
        );

        const recovered = setImportOutcome('saved_log_reload', 'seeded.analysis.log', buildReport(seededLog));

        expect(importState.get()).toEqual(recovered);
        expect(recovered.kind).toBe('success');
    });
});

describe('rehydrateSavedLogContent', () => {
    it('rehydrates well-formed cached parsed logs', () => {
        const parsed = parseLog(seededLog);
        const rehydrated = rehydrateSavedLogContent(JSON.stringify(parsed));

        expect(rehydrated.schemaVersion).toBe(3);
        expect(rehydrated.replayRuntime.mode).toBe('exact_replay_supported');
        expect(rehydrated.frames).toHaveLength(parsed.frames.length);
    });

    it('rejects malformed cached payloads', () => {
        expect(() => rehydrateSavedLogContent('{bad json')).toThrow(
            'Saved log payload is malformed. Re-import the original analysis.log.',
        );
    });

    it('rejects stale cached payloads that no longer match parsed-log structure', () => {
        expect(() => rehydrateSavedLogContent(JSON.stringify({ schemaVersion: 3, frames: [] }))).toThrow(
            'Saved log cache is stale. Re-import the original analysis.log.',
        );
    });
});
