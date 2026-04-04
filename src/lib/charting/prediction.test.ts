import { describe, expect, it } from 'vitest';

import {
    buildPredictionOverlayOptions,
    getPredictionComparison,
    reconcilePredictionOverlays,
    togglePredictionSelection,
    type PredictionSelectionState,
} from './prediction';
import type { EmulationResult } from '../types';

function makeChartStub(initialOption: { dataset?: unknown[]; series?: unknown[] } = {}) {
    let currentOption = {
        dataset: initialOption.dataset ?? [],
        series: initialOption.series ?? [],
    };

    return {
        chart: {
            getOption() {
                return currentOption;
            },
            setOption(nextOption: { dataset?: unknown[]; series?: unknown[] }) {
                currentOption = {
                    dataset: nextOption.dataset ?? [],
                    series: nextOption.series ?? [],
                };
            },
        },
        getOption() {
            return currentOption;
        },
    };
}

function makeResult(): EmulationResult {
    return {
        og: {
            temp: 'absolute',
            bg: 120,
            tick: '+1',
            eventualBG: 140,
            targetBG: 100,
            insulinReq: 0,
            deliverAt: new Date('2024-03-09T00:00:00Z'),
            sensitivityRatio: 1,
            variable_sens: 45,
            predBGs: { IOB: [120, 118], ZT: [119, 117], UAM: [121, 120] },
            COB: 0,
            IOB: 1,
            reason: 'original reason one,original reason two',
            autoISF_msg: 'original autoISF',
            currentTime: new Date('2024-03-09T00:00:00Z'),
            is_mg_dl: true,
            insulin: { iob: 1, activity: 0.01, bgi: -2.25 },
            replayFidelity: { level: 'approximate', reasons: [] },
        },
        emulated: {
            temp: 'absolute',
            bg: 118,
            tick: '+1',
            eventualBG: 130,
            targetBG: 100,
            insulinReq: 0,
            deliverAt: new Date('2024-03-09T00:00:00Z'),
            sensitivityRatio: 1,
            variable_sens: 43,
            predBGs: { IOB: [118, 116], ZT: [117, 115], UAM: [119, 118] },
            COB: 0,
            IOB: 1.2,
            reason: 'emulated reason one,emulated reason two',
            autoISF_msg: 'emulated autoISF',
            currentTime: new Date('2024-03-09T00:00:00Z'),
            is_mg_dl: true,
            insulin: { iob: 1.2, activity: 0.012, bgi: -2.5 },
            replayFidelity: { level: 'approximate', reasons: [] },
        },
        derived: {
            emulatedBg: 118,
            bgOffset: -2,
            deltaBgi: -0.25,
            activityDelta: 0.002,
        },
        fidelity: { level: 'approximate', reasons: [] },
    };
}

describe('prediction overlays', () => {
    it('builds paired original and emulated overlay series', () => {
        const comparison = getPredictionComparison([makeResult()], new Date('2024-03-09T00:00:00Z'));

        expect(comparison).toBeDefined();
        const overlay = buildPredictionOverlayOptions(comparison);
        const datasets = Array.isArray(overlay.dataset) ? overlay.dataset : [overlay.dataset];
        const series = Array.isArray(overlay.series) ? overlay.series : [overlay.series];

        expect(datasets).toHaveLength(6);
        expect(series).toHaveLength(6);
        expect(series.map((item) => item?.id)).toContain('prediction-overlay-series-1709942400000-original-iob');
        expect(series.map((item) => item?.id)).toContain('prediction-overlay-series-1709942400000-emulated-iob');
        expect((series.find((item) => item?.id === 'prediction-overlay-series-1709942400000-original-iob') as { lineStyle?: { type?: string } } | undefined)?.lineStyle).toMatchObject({ type: 'solid' });
        expect((series.find((item) => item?.id === 'prediction-overlay-series-1709942400000-emulated-iob') as { lineStyle?: { type?: string } } | undefined)?.lineStyle).toMatchObject({ type: 'dashed' });
    });

    it('supports original-only comparison rows', () => {
        const originalOnly: EmulationResult = {
            ...makeResult(),
            emulated: undefined,
            derived: undefined,
        };

        const comparison = getPredictionComparison([originalOnly], new Date('2024-03-09T00:00:00Z'));
        const overlay = buildPredictionOverlayOptions(comparison);
        const datasets = Array.isArray(overlay.dataset) ? overlay.dataset : [overlay.dataset];
        const series = Array.isArray(overlay.series) ? overlay.series : [overlay.series];

        expect(datasets).toHaveLength(3);
        expect(series).toHaveLength(3);
        expect(series.every((item) => `${item?.id}`.includes('original'))).toBe(true);
    });

    it('handles nullish prediction arrays without crashing', () => {
        const sparse = {
            ...makeResult(),
            og: {
                ...makeResult().og,
                predBGs: undefined,
            },
            emulated: {
                ...makeResult().emulated!,
                predBGs: undefined,
            },
        } satisfies EmulationResult;

        const comparison = getPredictionComparison([sparse], new Date('2024-03-09T00:00:00Z'));
        const overlay = buildPredictionOverlayOptions(comparison);
        const datasets = Array.isArray(overlay.dataset) ? overlay.dataset : [overlay.dataset];
        const series = Array.isArray(overlay.series) ? overlay.series : [overlay.series];

        expect(comparison).toBeDefined();
        expect(datasets).toHaveLength(0);
        expect(series).toHaveLength(0);
    });

    it('falls back to glucoseStatus glucose when branch bg is missing', () => {
        const sparse = {
            ...makeResult(),
            og: {
                ...makeResult().og,
                bg: undefined,
                glucoseStatus: {
                    glucose: 123,
                    noise: 0,
                    delta: 1,
                    short_avgdelta: 1,
                    long_avgdelta: 1,
                    date: new Date('2024-03-09T00:00:00Z').getTime(),
                    dura_ISF_minutes: 0,
                    dura_ISF_average: 0,
                    useFSL1minuteRaw: false,
                    parabola_fit_correlation: 0,
                    parabola_fit_minutes: 0,
                    parabola_fit_last_delta: 0,
                    parabola_fit_next_delta: 0,
                    parabola_fit_a0: 0,
                    parabola_fit_a1: 0,
                    parabola_fit_a2: 0,
                    bg_acceleration: 0,
                },
            },
        } satisfies EmulationResult;

        const comparison = getPredictionComparison([sparse], new Date('2024-03-09T00:00:00Z'));

        expect(comparison?.original.bg).toBe(123);
    });

    it('prefers logged original values for the viewer payload', () => {
        const result = {
            ...makeResult(),
            logged: {
                glucoseStatus: {
                    glucose: 180,
                    noise: 0,
                    delta: 9,
                    short_avgdelta: 7,
                    long_avgdelta: 5,
                    date: new Date('2024-03-09T00:00:00Z').getTime(),
                    dura_ISF_minutes: 0,
                    dura_ISF_average: 0,
                    useFSL1minuteRaw: false,
                    parabola_fit_correlation: 0,
                    parabola_fit_minutes: 0,
                    parabola_fit_last_delta: 0,
                    parabola_fit_next_delta: 0,
                    parabola_fit_a0: 0,
                    parabola_fit_a1: 0,
                    parabola_fit_a2: 0,
                    bg_acceleration: 0,
                },
                result: {
                    bg: 180,
                    eventualBG: 200,
                    targetBG: 100,
                    reason: 'logged reason',
                },
                outUnits: 'mg/dL',
                currentTime: new Date('2024-03-09T00:00:00Z'),
                currentBasal: 0.8,
                effectiveBasalRate: 0.8,
                effectiveBasalDuration: 0,
                insulin: {
                    iob: 1,
                    activity: 0.01,
                    bgi: -2.25,
                },
            },
        } satisfies EmulationResult;

        const comparison = getPredictionComparison([result], new Date('2024-03-09T00:00:00Z'));

        expect(comparison?.original.bg).toBe(180);
        expect(comparison?.original.eventualBG).toBe(200);
        expect(comparison?.original.targetBG).toBe(100);
        expect(comparison?.original.reason).toContain('logged reason');
    });

    it('toggles one active comparison timestamp', () => {
        const selection: PredictionSelectionState = { activeTimestamp: null };

        expect(togglePredictionSelection(selection, 123)).toBe(123);
        expect(selection.activeTimestamp).toBe(123);
        expect(togglePredictionSelection(selection, 123)).toBeNull();
        expect(selection.activeTimestamp).toBeNull();
        expect(togglePredictionSelection(selection, 456)).toBe(456);
        expect(selection.activeTimestamp).toBe(456);
    });

    it('reconciles overlay lifecycle across add switch and clear', () => {
        const first = makeResult();
        const second = {
            ...makeResult(),
            og: {
                ...makeResult().og,
                currentTime: new Date('2024-03-09T00:05:00Z'),
                deliverAt: new Date('2024-03-09T00:05:00Z'),
            },
            emulated: {
                ...makeResult().emulated!,
                currentTime: new Date('2024-03-09T00:05:00Z'),
                deliverAt: new Date('2024-03-09T00:05:00Z'),
            },
        } satisfies EmulationResult;
        const stub = makeChartStub({
            dataset: [{ id: 'result-data' }],
            series: [{ id: 'bg-data' }],
        });
        const firstComparison = getPredictionComparison([first, second], first.og.currentTime)!;
        const secondComparison = getPredictionComparison([first, second], second.og.currentTime)!;

        reconcilePredictionOverlays(stub.chart as never, firstComparison);
        let option = stub.getOption();
        expect(option.dataset).toHaveLength(7);
        expect(option.series).toHaveLength(7);
        expect(option.dataset.some((item) => `${(item as { id?: string }).id}`.includes('1709942400000'))).toBe(true);

        reconcilePredictionOverlays(stub.chart as never, secondComparison);
        option = stub.getOption();
        expect(option.dataset).toHaveLength(7);
        expect(option.series).toHaveLength(7);
        expect(option.dataset.some((item) => `${(item as { id?: string }).id}`.includes('1709942400000'))).toBe(false);
        expect(option.dataset.some((item) => `${(item as { id?: string }).id}`.includes('1709942700000'))).toBe(true);
        expect(option.series.some((item) => `${(item as { id?: string }).id}`.includes('1709942400000'))).toBe(false);
        expect(option.series.some((item) => `${(item as { id?: string }).id}`.includes('1709942700000'))).toBe(true);

        reconcilePredictionOverlays(stub.chart as never, undefined);
        option = stub.getOption();
        expect(option.dataset).toEqual([{ id: 'result-data' }]);
        expect(option.series).toEqual([{ id: 'bg-data' }]);
    });
});
