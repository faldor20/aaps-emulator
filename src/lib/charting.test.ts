import { describe, expect, it } from 'vitest';

import { applyPredictionSelectionClick, resultDataSource, syncPredictionSelectionOverlay } from './charting';
import type { PredictionSelectionState } from './charting/prediction';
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
                currentTime: new Date('2024-03-09T00:00:00Z'),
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
                deliverAt: new Date('2024-03-09T00:00:00Z'),
                sensitivityRatio: 1,
                variable_sens: 42,
                predBGs: { IOB: [118], ZT: [116], UAM: [120] },
                COB: 0,
                IOB: 1.3,
                reason: '',
                autoISF_msg: '',
                currentTime: new Date('2024-03-09T00:00:00Z'),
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

        const dataset = resultDataSource([row]);
        const [mapped] = (dataset.source ?? []) as Array<Record<string, number | string | undefined>>;

        expect(mapped.emulated_bg).toBe(118);
        expect(mapped.emulated_iob).toBe(1.3);
        expect(mapped.emulated_eventualBG).toBe(128);
        expect(mapped.og_activity).toBe(0.01);
        expect(mapped.emulated_activity).toBe(0.013);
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

        expect(mapped.bg).toBe(115);
        expect(mapped.emulated_bg).toBeUndefined();
        expect(mapped.emulated_iob).toBeUndefined();
        expect(mapped.emulated_eventualBG).toBeUndefined();
        expect(mapped.emulated_activity).toBeUndefined();
    });
});

describe('prediction selection updates', () => {
    it('toggles chart overlays on repeated row clicks', () => {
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

        const second = applyPredictionSelectionClick(stub.chart as never, selection, [row], {
            componentType: 'series',
            value: { time: row.og.currentTime.toISOString() },
            data: undefined,
        });
        expect(second).toBeNull();
        expect(stub.getOption().dataset).toEqual([{ id: 'result-data' }]);
        expect(stub.getOption().series).toEqual([{ id: 'bg-data' }]);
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
            componentType: 'markPoint',
            data: { coord: [secondRow.og.currentTime.toISOString(), 200] as [string, number] },
            value: undefined,
        });
        expect(selection.activeTimestamp).toBe(secondRow.og.currentTime.getTime());
        expect(stub.getOption().dataset.some((item) => `${(item as { id?: string }).id}`.includes('1709942400000'))).toBe(false);
        expect(stub.getOption().series.some((item) => `${(item as { id?: string }).id}`.includes('1709942700000'))).toBe(true);
    });

    it('clears active selection when refreshed results drop the selected row', () => {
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
        expect(stub.getOption().dataset).toEqual([{ id: 'result-data' }]);
        expect(stub.getOption().series).toEqual([{ id: 'bg-data' }]);
    });
});
