import { describe, expect, it } from 'vitest';

import analysisV3Log from '../../../test-data/analysis-v3.log?raw';
import { parseLog } from '../readaapslog';
import type {
    EmulationResult,
    ReplayInspectionModel,
    ReplayValidationReport,
} from '../types';
import { runReplayEmulation } from './branch';
import {
    buildReplayInspectionSummaryRows,
    buildReplayInspectorViewModel,
    createEmptyReplayInspectionSelection,
    toggleReplayInspectionSelection,
    type ReplayInspectionSelection,
} from './inspectionViewModel';
import { buildReplayValidationReport } from './validation';

const insulinConfig = {
    dia: 9,
    peak: 55,
    curve: 'ultra-rapid',
    useCustomPeakTime: true,
    insulinPeakTime: 55,
} as const;

/**
 * These focused fixtures let the inspector tests exercise selection semantics
 * without pulling a Svelte component harness into the loop.
 */
function buildInspectorFixture() {
    const firstTime = Date.parse('2024-03-09T16:00:00.000Z');
    const secondTime = Date.parse('2024-03-09T16:05:00.000Z');

    const makeFrame = (time: number) => ({
        input: {
            currentTime: time,
            currentTemp: {
                temp: 'absolute',
                rate: 1.1,
                duration: 25,
                minutesrunning: 5,
            },
            profile: {
                current_basal: 1.1,
                target_bg: 100,
                min_bg: 90,
                max_bg: 110,
                sens: 45,
                carb_ratio: 9,
                profile_percentage: 100,
                temptargetSet: false,
            },
        },
        loggedResult: {
            bg: 110,
            eventualBG: 118,
            IOB: 1.4,
            rate: 1.1,
            duration: 30,
            variable_sens: 45,
            reason: 'logged baseline',
        },
    });

    const makeContext = (time: number, hasEmulatedDosingHistory: boolean) => ({
        activeTemp: {
            temp: 'absolute',
            rate: 1.1,
            duration: 25,
            minutesrunning: 5,
        },
        derivedProfile: {
            current_basal: 1.1,
            target_bg: 100,
            min_bg: 90,
            max_bg: 110,
            sens: 45,
            carb_ratio: 9,
            profile_percentage: 100,
            temptargetSet: false,
        },
        recentTreatments: {
            latestTreatment: {
                type: 'temp_basal',
                timestamp: time - 300_000,
                rate: 1.1,
                duration: 30,
            },
            latestAppliedTreatment: undefined,
            firstPostSplitEmittedTreatment: undefined,
            hasEmulatedDosingHistory,
        },
    });

    const makeBranch = (reason: string) => ({
        bg: 110,
        eventualBG: 118,
        currentBasal: 1.1,
        insulin: { iob: 1.4 },
        rate: 1.1,
        duration: 30,
        variable_sens: 45,
        reason,
        autoISF_msg: '',
        effectiveBasalRate: 1.1,
        effectiveBasalDuration: 30,
    });

    const frames = [makeFrame(firstTime), makeFrame(secondTime)] as any;
    const results = [
        {
            diagnostics: {
                executionMode: 'parity',
                emulatedBranchExecuted: true,
                originalContext: makeContext(firstTime, false),
                emulatedContext: makeContext(firstTime, true),
            },
        },
        {
            diagnostics: {
                executionMode: 'counterfactual',
                emulatedBranchExecuted: true,
                originalContext: makeContext(secondTime, false),
                emulatedContext: makeContext(secondTime, true),
            },
        },
    ] as any;

    const report = {
        fidelity: { level: 'exact', reasons: [] },
        runtime: { mode: 'exact_replay_supported', unsupportedReasons: [] },
        tolerances: {},
        missingEventClasses: [],
        frames: [
            {
                time: firstTime,
                logged: frames[0].loggedResult,
                original: makeBranch('original first'),
                emulated: makeBranch('emulated first'),
                originalVsLogged: {
                    matched: false,
                    hasReference: true,
                    deltas: { bg: 5 },
                    reasons: ['first baseline drift'],
                },
                emulatedVsOriginal: {
                    matched: true,
                    hasReference: true,
                    deltas: {},
                    reasons: [],
                },
            },
            {
                time: secondTime,
                logged: frames[1].loggedResult,
                original: makeBranch('original second'),
                emulated: makeBranch('emulated second'),
                originalVsLogged: {
                    matched: true,
                    hasReference: true,
                    deltas: {},
                    reasons: [],
                },
                emulatedVsOriginal: {
                    matched: false,
                    hasReference: true,
                    deltas: { duration: 30 },
                    reasons: ['first emulated divergence'],
                },
            },
        ],
        sections: {
            runtimeUnsupported: [],
            runtimeNotes: [],
            importFidelity: [],
            checkpointContinuity: [],
            originalParity: [],
            emulatedDivergence: [],
            pumpEnactment: [],
        },
        summary: {
            totalFrames: 2,
            loggedFrameCount: 2,
            originalWithinToleranceCount: 1,
            originalWithinToleranceRatio: 0.5,
            meanAbsBgDelta: 0,
            meanAbsEventualBgDelta: 0,
            maxAbsEventualBgDelta: 0,
            maxAbsCurrentBasalDelta: 0,
            maxAbsIobDelta: 0,
            maxAbsRateDelta: 0,
            maxAbsDurationDelta: 30,
            maxAbsUnitsDelta: 0,
            maxAbsVariableSensDelta: 0,
            parityStatus: 'drift_detected',
            firstOriginalDriftTime: firstTime,
            emulationStatus: 'diverged_from_original',
            emulatedDivergenceFrameCount: 1,
            firstEmulatedDivergenceTime: secondTime,
            warnings: [],
        },
    } as unknown as ReplayValidationReport;

    const inspection = {
        support: {
            level: 'high',
            label: 'high confidence',
            summary: 'Frame localization comes from exact runtime replay.',
            reasons: [],
        },
        firstOriginalDrift: {
            kind: 'original_vs_logged',
            label: 'Original replay vs logged baseline',
            status: 'drift_detected',
            time: firstTime,
            timeIso: new Date(firstTime).toISOString(),
            frameIndex: 0,
            support: {
                level: 'high',
                label: 'high confidence',
                summary: 'Frame localization comes from exact runtime replay.',
                reasons: [],
            },
            reasons: ['first baseline drift'],
            deltas: [{ field: 'bg', delta: 5, reference: 110, candidate: 115 }],
        },
        firstEmulatedDivergence: {
            kind: 'emulated_vs_original',
            label: 'Emulated branch vs original branch',
            status: 'diverged',
            time: secondTime,
            timeIso: new Date(secondTime).toISOString(),
            frameIndex: 1,
            support: {
                level: 'high',
                label: 'high confidence',
                summary: 'Frame localization comes from exact runtime replay.',
                reasons: [],
            },
            reasons: ['first emulated divergence'],
            deltas: [
                {
                    field: 'duration',
                    delta: 30,
                    reference: 30,
                    candidate: 60,
                },
            ],
        },
    } as unknown as ReplayInspectionModel;

    report.inspection = inspection;

    return {
        frames,
        results: results as readonly EmulationResult[],
        report,
        firstTime,
        secondTime,
    };
}

describe('inspection view model helpers', () => {
    it('builds labeled first-drift summary rows', () => {
        const fixture = buildInspectorFixture();
        const rows = buildReplayInspectionSummaryRows(fixture.report.inspection);

        expect(rows).toEqual([
            expect.objectContaining({
                key: 'firstOriginalDrift',
                label: 'Original replay vs logged baseline',
                status: 'drift_detected',
                canInspect: true,
            }),
            expect.objectContaining({
                key: 'firstEmulatedDivergence',
                label: 'Emulated branch vs original branch',
                status: 'diverged',
                canInspect: true,
            }),
        ]);
    });

    it('toggles only when the same timestamp is selected from the same origin', () => {
        let selection: ReplayInspectionSelection =
            createEmptyReplayInspectionSelection();

        selection = toggleReplayInspectionSelection(selection, {
            timestamp: 100,
            origin: { source: 'chart' },
        });
        expect(selection).toEqual({
            activeTimestamp: 100,
            origin: { source: 'chart' },
        });

        selection = toggleReplayInspectionSelection(selection, {
            timestamp: 100,
            origin: { source: 'chart' },
        });
        expect(selection).toEqual(createEmptyReplayInspectionSelection());

        selection = toggleReplayInspectionSelection(selection, {
            timestamp: 200,
            origin: {
                source: 'status-card',
                key: 'firstOriginalDrift',
            },
        });
        selection = toggleReplayInspectionSelection(selection, {
            timestamp: 200,
            origin: {
                source: 'status-card',
                key: 'firstEmulatedDivergence',
            },
        });
        expect(selection).toEqual({
            activeTimestamp: 200,
            origin: {
                source: 'status-card',
                key: 'firstEmulatedDivergence',
            },
        });
    });

    it('returns an empty state when no frame is selected', () => {
        const fixture = buildInspectorFixture();
        const viewModel = buildReplayInspectorViewModel({
            parsedLog: { frames: fixture.frames } as any,
            results: fixture.results,
            report: fixture.report,
            selection: createEmptyReplayInspectionSelection(),
        });

        expect(viewModel.kind).toBe('empty');
        expect(viewModel.rows).toHaveLength(2);
    });

    it('resolves first and last frames through the shared inspection helper', () => {
        const fixture = buildInspectorFixture();
        const parsedLog = { frames: fixture.frames } as any;

        const firstViewModel = buildReplayInspectorViewModel({
            parsedLog,
            results: fixture.results,
            report: fixture.report,
            selection: {
                activeTimestamp: fixture.firstTime,
                origin: { source: 'chart' },
            },
        });
        const lastViewModel = buildReplayInspectorViewModel({
            parsedLog,
            results: fixture.results,
            report: fixture.report,
            selection: {
                activeTimestamp: fixture.secondTime,
                origin: {
                    source: 'status-card',
                    key: 'firstEmulatedDivergence',
                },
            },
        });

        expect(firstViewModel).toMatchObject({
            kind: 'selected',
            selectedFrame: { frameIndex: 0, time: fixture.firstTime },
        });
        expect(lastViewModel).toMatchObject({
            kind: 'selected',
            selectedFrame: { frameIndex: 1, time: fixture.secondTime },
        });
    });

    it('keeps the last resolved frame visible when a selected timestamp has no payload', () => {
        const fixture = buildInspectorFixture();
        const parsedLog = { frames: fixture.frames } as any;
        const previousResolved = buildReplayInspectorViewModel({
            parsedLog,
            results: fixture.results,
            report: fixture.report,
            selection: {
                activeTimestamp: fixture.firstTime,
                origin: { source: 'chart' },
            },
        });

        if (previousResolved.kind !== 'selected') {
            throw new Error('expected selected fixture');
        }

        const unavailable = buildReplayInspectorViewModel({
            parsedLog,
            results: fixture.results,
            report: fixture.report,
            selection: {
                activeTimestamp: fixture.secondTime + 300_000,
                origin: { source: 'chart' },
            },
            previousResolved: previousResolved.selectedFrame,
        });

        expect(unavailable).toMatchObject({
            kind: 'unavailable',
            preservedFrame: {
                time: fixture.firstTime,
            },
        });
        expect(unavailable.kind === 'unavailable' && unavailable.message).toContain(
            'No replay inspection payload is available',
        );
    });

    it('accepts partially missing branch context without throwing', () => {
        const fixture = buildInspectorFixture();
        const parsedLog = { frames: fixture.frames } as any;
        const sparseResults = [
            {
                diagnostics: {
                    executionMode: 'parity',
                    emulatedBranchExecuted: true,
                    originalContext: {
                        activeTemp: {
                            temp: 'absolute',
                            rate: 1.1,
                            duration: 25,
                            minutesrunning: 5,
                        },
                    },
                    emulatedContext: undefined,
                },
            },
            fixture.results[1],
        ] as any;

        const viewModel = buildReplayInspectorViewModel({
            parsedLog,
            results: sparseResults,
            report: fixture.report,
            selection: {
                activeTimestamp: fixture.firstTime,
                origin: { source: 'chart' },
            },
        });

        expect(viewModel.kind).toBe('selected');
        if (viewModel.kind !== 'selected') {
            throw new Error('expected selected frame');
        }
        expect(viewModel.selectedFrame.branches.original?.context).toEqual(
            expect.objectContaining({
                activeTemp: expect.objectContaining({ rate: 1.1 }),
            }),
        );
    });

    it('keeps same-timestamp drift classes separately inspectable on the real log', () => {
        const parsed = parseLog(analysisV3Log);
        const results = runReplayEmulation(
            parsed,
            insulinConfig,
            parsed.frames[0].input.currentTime,
            {},
        );
        const report = buildReplayValidationReport(parsed, results);
        const rows = buildReplayInspectionSummaryRows(report.inspection);

        expect(rows[0].time).toBe(rows[1].time);
        expect(rows[0].canInspect).toBe(true);
        expect(rows[1].canInspect).toBe(true);
    });
});
