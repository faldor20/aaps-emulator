import { beforeEach, describe, expect, it } from 'vitest';

import {
    applyPredictionSelectionClick,
    main_chart_options,
    resultDataSource,
    syncPredictionSelectionOverlay,
} from './charting';
import type { PredictionSelectionState } from './charting/prediction';
import {
    replayInspectionSelection,
    resetReplaySelectionState,
    selectReplayInspectionFromStatusCard,
} from './mainState';
import type { EmulationResult } from './types';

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

function makeReplayResult(timestamp: string): EmulationResult {
    return {
        og: {
            temp: 'absolute',
            bg: 120,
            tick: '+1',
            eventualBG: 135,
            targetBG: 100,
            insulinReq: 0,
            deliverAt: new Date(timestamp),
            sensitivityRatio: 1,
            variable_sens: 45,
            predBGs: { IOB: [120, 118], ZT: [118, 116], UAM: [121, 119] },
            COB: 0,
            IOB: 1,
            reason: '',
            autoISF_msg: '',
            rate: 0.8,
            currentTime: new Date(timestamp),
            is_mg_dl: true,
            insulin: { iob: 1, activity: 0.01, bgi: -2.25 },
            replayFidelity: { level: 'approximate', reasons: [] },
        },
        emulated: {
            temp: 'absolute',
            bg: 120,
            tick: '+1',
            eventualBG: 128,
            targetBG: 100,
            insulinReq: 0,
            deliverAt: new Date(timestamp),
            sensitivityRatio: 1,
            variable_sens: 42,
            predBGs: { IOB: [118, 116], ZT: [116, 114], UAM: [119, 117] },
            COB: 0,
            IOB: 1.3,
            reason: '',
            autoISF_msg: '',
            rate: 1.2,
            currentTime: new Date(timestamp),
            is_mg_dl: true,
            insulin: { iob: 1.3, activity: 0.013, bgi: -2.73 },
            replayFidelity: { level: 'approximate', reasons: [] },
        },
        derived: {
            emulatedBg: 118,
            bgOffset: -2,
            deltaBgi: -0.48,
            activityDelta: 0.003,
        },
        fidelity: { level: 'approximate', reasons: [] },
    };
}

beforeEach(() => {
    resetReplaySelectionState();
});

describe('resultDataSource', () => {
    it('maps explicit original and emulated replay fields', () => {
        const row: EmulationResult = {
            og: {
                temp: 'absolute',
                bg: 120,
                tick: '+1',
                eventualBG: 135,
                targetBG: 100,
                insulinReq: 0,
                deliverAt: new Date('2024-03-09T00:00:00Z'),
                sensitivityRatio: 1,
                variable_sens: 45,
                predBGs: { IOB: [120], ZT: [118], UAM: [122] },
                COB: 0,
                IOB: 1,
                reason: '',
                autoISF_msg: '',
                rate: 0.75,
                currentTime: new Date('2024-03-09T00:00:00Z'),
                is_mg_dl: true,
                effectiveBasalRate: 0.75,
                effectiveBasalDuration: 30,
                insulin: { iob: 1, activity: 0.01, bgi: -2.25 },
                replayFidelity: { level: 'approximate', reasons: [] },
            },
            emulated: {
                temp: 'absolute',
                bg: 120,
                tick: '+1',
                eventualBG: 128,
                targetBG: 100,
                insulinReq: 0,
                deliverAt: new Date('2024-03-09T00:00:00Z'),
                sensitivityRatio: 1,
                variable_sens: 42,
                predBGs: { IOB: [118], ZT: [116], UAM: [120] },
                COB: 0,
                IOB: 1.3,
                reason: '',
                autoISF_msg: '',
                rate: 1.1,
                currentTime: new Date('2024-03-09T00:00:00Z'),
                is_mg_dl: true,
                effectiveBasalRate: 1.1,
                effectiveBasalDuration: 30,
                insulin: { iob: 1.3, activity: 0.013, bgi: -2.73 },
                replayFidelity: { level: 'approximate', reasons: [] },
            },
            derived: {
                emulatedBg: 118,
                bgOffset: -2,
                deltaBgi: -0.48,
                activityDelta: 0.003,
            },
            fidelity: { level: 'approximate', reasons: [] },
        };

        const dataset = resultDataSource([row]);
        const [mapped] = (dataset.source ?? []) as Array<Record<string, number | string | undefined>>;

        expect(mapped.emulated_bg).toBe(120);
        expect(mapped.logged_basal).toBe(0.75);
        expect(mapped.emulated_basal).toBe(1.1);
        expect(mapped.emulated_iob).toBe(1.3);
        expect(mapped.emulated_eventual_bg).toBe(128);
        expect(mapped.logged_activity).toBe(0.01);
        expect(mapped.emulated_activity).toBe(0.013);
    });

    it('maps effective basal rates from replay branches', () => {
        const row = makeReplayResult('2024-03-09T00:00:00Z');
        row.og.effectiveBasalRate = 0.75;
        row.emulated!.effectiveBasalRate = 1.1;

        const dataset = resultDataSource([row]);
        const [mapped] = (dataset.source ?? []) as Array<Record<string, number | string | undefined>>;

        expect(mapped.logged_basal).toBe(0.75);
        expect(mapped.emulated_basal).toBe(1.1);
    });

    it('keeps original-only rows safe for chart rendering', () => {
        const row: EmulationResult = {
            og: {
                temp: 'absolute',
                bg: 115,
                tick: '+0',
                eventualBG: 130,
                targetBG: 100,
                insulinReq: 0,
                deliverAt: new Date('2024-03-09T00:05:00Z'),
                sensitivityRatio: 1,
                variable_sens: 45,
                predBGs: { IOB: [115], ZT: [114], UAM: [116] },
                COB: 0,
                IOB: 0.9,
                reason: '',
                autoISF_msg: '',
                currentTime: new Date('2024-03-09T00:05:00Z'),
                is_mg_dl: true,
                insulin: { iob: 0.9, activity: 0.009, bgi: -2.1 },
                replayFidelity: { level: 'approximate', reasons: [] },
            },
            fidelity: { level: 'approximate', reasons: [] },
        };

        const dataset = resultDataSource([row]);
        const [mapped] = (dataset.source ?? []) as Array<Record<string, number | string | undefined>>;

        expect(mapped.logged_bg).toBe(115);
        expect(mapped.emulated_bg).toBeUndefined();
        expect(mapped.logged_basal).toBeUndefined();
        expect(mapped.emulated_basal).toBeUndefined();
        expect(mapped.emulated_iob).toBeUndefined();
        expect(mapped.emulated_eventual_bg).toBeUndefined();
        expect(mapped.emulated_activity).toBeUndefined();
    });

    it('preserves missing branch values instead of coercing them to zero', () => {
        const row: EmulationResult = {
            ...makeReplayResult('2024-03-09T00:00:00Z'),
            og: {
                ...makeReplayResult('2024-03-09T00:00:00Z').og,
                bg: undefined,
                eventualBG: undefined,
                targetBG: undefined,
            },
            emulated: {
                ...makeReplayResult('2024-03-09T00:00:00Z').emulated!,
                bg: undefined,
                eventualBG: undefined,
                effectiveBasalRate: undefined,
            },
            derived: undefined,
        };

        const dataset = resultDataSource([row]);
        const [mapped] = (dataset.source ?? []) as Array<Record<string, number | string | undefined>>;

        expect(mapped.logged_bg).toBeUndefined();
        expect(mapped.emulated_bg).toBeUndefined();
        expect(mapped.logged_target_bg).toBeUndefined();
        expect(mapped.logged_eventual_bg).toBeUndefined();
        expect(mapped.emulated_eventual_bg).toBeUndefined();
        expect(mapped.emulated_basal).toBeUndefined();
    });

    it('prefers logged original frame values for chart datasets', () => {
        const row: EmulationResult = {
            ...makeReplayResult('2024-03-09T00:00:00Z'),
            logged: {
                glucoseStatus: {
                    glucose: 145,
                    noise: 0,
                    delta: 2,
                    short_avgdelta: 2,
                    long_avgdelta: 2,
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
                    bg: 145,
                    eventualBG: 150,
                    targetBG: 100,
                },
                outUnits: 'mg/dL',
                currentTime: new Date('2024-03-09T00:00:00Z'),
                currentBasal: 0.75,
                effectiveBasalRate: 0.75,
                effectiveBasalDuration: 30,
                insulin: {
                    iob: 1,
                    activity: 0.01,
                    bgi: -2.25,
                },
            },
        };

        row.og.bg = undefined;
        row.og.eventualBG = undefined;
        row.og.targetBG = undefined;

        const dataset = resultDataSource([row]);
        const [mapped] = (dataset.source ?? []) as Array<Record<string, number | string | undefined>>;

        expect(mapped.logged_bg).toBe(145);
        expect(mapped.logged_eventual_bg).toBe(150);
        expect(mapped.logged_target_bg).toBe(100);
    });
});

describe('main_chart_options', () => {
    it('adds basal step lines and scales the units axis for basal rates', () => {
        const row = makeReplayResult('2024-03-09T00:00:00Z');
        if (!row.emulated) {
            throw new Error('expected emulated branch in fixture');
        }
        row.og.effectiveBasalRate = 1.4;
        row.emulated.effectiveBasalRate = 2;
        const chart = {
            on() {
                return undefined;
            },
        };

        const options = main_chart_options({
            results: [row],
            bolusData: [],
            chart: chart as never,
            is_mg_dl: true,
        });

        const series = (options.series ?? []) as Array<Record<string, unknown>>;
        const loggedBasal = series.find((item) => item.id === 'logged-basal-data');
        const emulatedBasal = series.find((item) => item.id === 'emulated-basal-data');
        const emulatedSmb = series.find((item) => item.id === 'emulated-smb-data');
        const yAxes = (options.yAxis ?? []) as Array<Record<string, unknown>>;
        const unitsAxis = yAxes.find((item) => item.id === 'units');

        expect(loggedBasal).toMatchObject({
            name: 'Logged Basal',
            type: 'line',
            step: 'end',
            yAxisId: 'units',
            datasetId: 'result-data',
            encode: { x: 'time', y: 'logged_basal' },
        });
        expect(emulatedBasal).toMatchObject({
            name: 'Emulated Basal',
            type: 'line',
            step: 'end',
            yAxisId: 'units',
            datasetId: 'result-data',
            encode: { x: 'time', y: 'emulated_basal' },
            lineStyle: { type: 'dashed' },
        });
        expect(emulatedSmb).toMatchObject({
            name: 'Emulated SMB',
            type: 'scatter',
            datasetId: 'emulated-smb-data',
            yAxisId: 'units',
        });
        expect(unitsAxis).toMatchObject({
            max: 2.6,
        });
        expect(series.map((item) => item.name)).toContain('Emulated SMB');
    });

    it('includes only emitted emulated SMB markers in the initial datasets', () => {
        const first = makeReplayResult('2024-03-09T00:00:00Z');
        const second = makeReplayResult('2024-03-09T00:05:00Z');
        const third = makeReplayResult('2024-03-09T00:10:00Z');
        if (!first.emulated || !second.emulated || !third.emulated) {
            throw new Error('expected emulated branch in fixture');
        }
        first.emulated.units = 0.3;
        first.emulated.deliverAt = new Date('2024-03-09T00:00:00Z');
        second.emulated.units = 0;
        second.emulated.deliverAt = new Date('2024-03-09T00:05:00Z');
        third.emulated.units = 0.15;
        third.emulated.deliverAt = new Date('2024-03-09T00:10:00Z');
        const chart = {
            on() {
                return undefined;
            },
        };

        const options = main_chart_options({
            results: [first, second, third],
            bolusData: [],
            chart: chart as never,
            is_mg_dl: true,
        });

        const datasets = (options.dataset ?? []) as Array<{ id?: string; source?: Array<Record<string, unknown>> }>;
        const emulatedSmbDataset = datasets.find((dataset) => dataset.id === 'emulated-smb-data');

        expect(emulatedSmbDataset?.source).toEqual([
            {
                time: '2024-03-09T00:00:00.000Z',
                units: 0.3,
            },
            {
                time: '2024-03-09T00:10:00.000Z',
                units: 0.15,
            },
        ]);
    });

    it('treats lowercase imported smb boluses as SMB markers', () => {
        const chart = {
            on() {
                return undefined;
            },
        };

        const options = main_chart_options({
            results: [makeReplayResult('2024-03-09T00:00:00Z')],
            bolusData: [
                { id: 1, timestamp: new Date('2024-03-09T00:00:00Z').getTime(), amount: 0.5, type: 'smb', isBasalInsulin: false },
                { id: 2, timestamp: new Date('2024-03-09T00:05:00Z').getTime(), amount: 1, type: 'normal', isBasalInsulin: false },
            ],
            chart: chart as never,
            is_mg_dl: true,
        });

        const datasets = (options.dataset ?? []) as Array<{ id?: string; source?: Array<Record<string, unknown>> }>;
        const smbDataset = datasets.find((dataset) => dataset.id === 'smb-data');
        const bolusDataset = datasets.find((dataset) => dataset.id === 'bolus-data');

        expect(smbDataset?.source).toEqual([{ time: '2024-03-09T00:00:00.000Z', units: 0.5 }]);
        expect(bolusDataset?.source).toEqual([{ time: '2024-03-09T00:05:00.000Z', units: 1 }]);
    });

    it('adds emulated non-SMB boluses to a separate chart dataset', () => {
        const row = makeReplayResult('2024-03-09T00:00:00Z');
        if (!row.emulated) {
            throw new Error('expected emulated branch');
        }
        row.emulated.units = 0.7;

        const chart = {
            on() {
                return undefined;
            },
        };

        const options = main_chart_options({
            results: [row],
            bolusData: [],
            chart: chart as never,
            is_mg_dl: true,
        });

        const datasets = (options.dataset ?? []) as Array<{ id?: string; source?: Array<Record<string, unknown>> }>;
        const emulatedBolusDataset = datasets.find((dataset) => dataset.id === 'emulated-bolus-data');

        expect(emulatedBolusDataset?.source).toEqual([{ time: '2024-03-09T00:00:00.000Z', units: 0.7 }]);
    });

    it('plots effective basal rates from replay diagnostics across frames', () => {
        const first = makeReplayResult('2024-03-09T00:00:00Z');
        const second = makeReplayResult('2024-03-09T00:05:00Z');
        first.og.effectiveBasalRate = 0.75;
        first.emulated!.effectiveBasalRate = 1.1;
        second.og.effectiveBasalRate = 0.6;
        second.emulated!.effectiveBasalRate = 0.9;

        const dataset = resultDataSource([first, second]);
        const source = (dataset.source ?? []) as Array<Record<string, number | string | undefined>>;

        expect(source.map((row) => row.logged_basal)).toEqual([0.75, 0.6]);
        expect(source.map((row) => row.emulated_basal)).toEqual([1.1, 0.9]);
    });

    it('prefers newly issued temp basal rates over the carried current temp', () => {
        const row = makeReplayResult('2024-03-09T00:00:00Z');
        row.og.effectiveBasalRate = 2.0;
        row.emulated!.effectiveBasalRate = 2.4;

        const dataset = resultDataSource([row]);
        const [mapped] = (dataset.source ?? []) as Array<Record<string, number | string | undefined>>;

        expect(mapped.logged_basal).toBe(2.0);
        expect(mapped.emulated_basal).toBe(2.4);
    });

    it('keeps emulated basal populated across frames while an active temp continues', () => {
        const commandFrame = makeReplayResult('2024-03-09T00:00:00Z');
        const carriedFrame = makeReplayResult('2024-03-09T00:05:00Z');
        if (!commandFrame.emulated || !carriedFrame.emulated) {
            throw new Error('expected emulated branch in fixture');
        }

        commandFrame.og.rate = 0.75;
        commandFrame.og.duration = 30;
        commandFrame.og.effectiveBasalRate = 0.75;
        commandFrame.emulated.rate = 1.1;
        commandFrame.emulated.duration = 30;
        commandFrame.emulated.effectiveBasalRate = 1.1;

        carriedFrame.og.rate = undefined;
        carriedFrame.og.duration = undefined;
        carriedFrame.og.effectiveBasalRate = 0.75;
        carriedFrame.emulated.rate = undefined;
        carriedFrame.emulated.duration = undefined;
        carriedFrame.emulated.effectiveBasalRate = 1.1;

        const chart = {
            on() {
                return undefined;
            },
        };

        const options = main_chart_options({
            results: [commandFrame, carriedFrame],
            bolusData: [],
            chart: chart as never,
            is_mg_dl: true,
        });

        const datasets = (options.dataset ?? []) as Array<{ id?: string; source?: Array<Record<string, unknown>> }>;
        const resultDataset = datasets.find((dataset) => dataset.id === 'result-data');
        const source = resultDataset?.source ?? [];

        expect(source.map((row) => row.logged_basal)).toEqual([0.75, 0.75]);
        expect(source.map((row) => row.emulated_basal)).toEqual([1.1, 1.1]);
    });
});

describe('prediction selection updates', () => {
    it('toggles chart overlays on repeated row clicks and mirrors the inspector selection', () => {
        const row = makeReplayResult('2024-03-09T00:00:00Z');
        const selection: PredictionSelectionState = { activeTimestamp: null };
        const stub = makeChartStub({ dataset: [{ id: 'result-data' }], series: [{ id: 'bg-data' }] });

        const first = applyPredictionSelectionClick(stub.chart as never, selection, [row], {
            componentType: 'series',
            value: { time: row.og.currentTime.toISOString() },
            data: undefined,
        });
        expect(first).toBe(row.og.currentTime.getTime());
        expect(stub.getOption().dataset).toHaveLength(7);
        expect(stub.getOption().series).toHaveLength(7);
        expect(replayInspectionSelection.get()).toEqual({
            activeTimestamp: row.og.currentTime.getTime(),
            origin: { source: 'chart' },
        });

        const second = applyPredictionSelectionClick(stub.chart as never, selection, [row], {
            componentType: 'series',
            value: { time: row.og.currentTime.toISOString() },
            data: undefined,
        });
        expect(second).toBeNull();
        expect(stub.getOption().dataset).toEqual([{ id: 'result-data' }]);
        expect(stub.getOption().series).toEqual([{ id: 'bg-data' }]);
        expect(replayInspectionSelection.get()).toEqual({
            activeTimestamp: null,
            origin: null,
        });
    });

    it('reselects another timestamp from chart interactions', () => {
        const firstRow = makeReplayResult('2024-03-09T00:00:00Z');
        const secondRow = makeReplayResult('2024-03-09T00:05:00Z');
        const selection: PredictionSelectionState = { activeTimestamp: null };
        const stub = makeChartStub({ dataset: [{ id: 'result-data' }], series: [{ id: 'bg-data' }] });

        applyPredictionSelectionClick(stub.chart as never, selection, [firstRow, secondRow], {
            componentType: 'series',
            value: { time: firstRow.og.currentTime.toISOString() },
            data: undefined,
        });
        expect(selection.activeTimestamp).toBe(firstRow.og.currentTime.getTime());

        applyPredictionSelectionClick(stub.chart as never, selection, [firstRow, secondRow], {
            componentType: 'series',
            value: { time: secondRow.og.currentTime.toISOString() },
            data: undefined,
        });
        expect(selection.activeTimestamp).toBe(secondRow.og.currentTime.getTime());
        expect(replayInspectionSelection.get()).toEqual({
            activeTimestamp: secondRow.og.currentTime.getTime(),
            origin: { source: 'chart' },
        });
        expect(stub.getOption().dataset.some((item) => `${(item as { id?: string }).id}`.includes('1709942400000'))).toBe(false);
        expect(stub.getOption().series.some((item) => `${(item as { id?: string }).id}`.includes('1709942700000'))).toBe(true);
    });

    it('ignores malformed chart payloads and preserves the existing status-card selection', () => {
        const row = makeReplayResult('2024-03-09T00:00:00Z');
        const selection: PredictionSelectionState = { activeTimestamp: null };
        const stub = makeChartStub({ dataset: [{ id: 'result-data' }], series: [{ id: 'bg-data' }] });

        selectReplayInspectionFromStatusCard(
            'firstOriginalDrift',
            row.og.currentTime.getTime(),
        );

        const nextSelection = applyPredictionSelectionClick(
            stub.chart as never,
            selection,
            [row],
            {
                componentType: 'series',
                value: { foo: 'bar' },
                data: undefined,
            },
        );

        expect(nextSelection).toBeNull();
        expect(replayInspectionSelection.get()).toEqual({
            activeTimestamp: row.og.currentTime.getTime(),
            origin: {
                source: 'status-card',
                key: 'firstOriginalDrift',
            },
        });
        expect(stub.getOption()).toEqual({
            dataset: [{ id: 'result-data' }],
            series: [{ id: 'bg-data' }],
        });
    });

    it('clears overlay state when refreshed results drop the selected row without mutating the inspector selection', () => {
        const firstRow = makeReplayResult('2024-03-09T00:00:00Z');
        const secondRow = makeReplayResult('2024-03-09T00:05:00Z');
        const selection: PredictionSelectionState = { activeTimestamp: null };
        const stub = makeChartStub({ dataset: [{ id: 'result-data' }], series: [{ id: 'bg-data' }] });

        applyPredictionSelectionClick(stub.chart as never, selection, [firstRow, secondRow], {
            componentType: 'series',
            value: { time: secondRow.og.currentTime.toISOString() },
            data: undefined,
        });
        expect(selection.activeTimestamp).toBe(secondRow.og.currentTime.getTime());

        const nextSelection = syncPredictionSelectionOverlay(stub.chart as never, selection, [firstRow]);
        expect(nextSelection).toBeNull();
        expect(selection.activeTimestamp).toBeNull();
        expect(replayInspectionSelection.get()).toEqual({
            activeTimestamp: secondRow.og.currentTime.getTime(),
            origin: { source: 'chart' },
        });
        expect(stub.getOption().dataset).toEqual([{ id: 'result-data' }]);
        expect(stub.getOption().series).toEqual([{ id: 'bg-data' }]);
    });
});
