import type { DatasetOption, EChartsOption, EChartsType, SeriesOption } from 'echarts/types/dist/shared';

import type { EmulationBranch, EmulationResult, ReplayBranchMode } from '../types.ts';

import { convert_bg } from '../aaps/determineBasal';

type PredictionFamilyKey = 'IOB' | 'ZT' | 'UAM';

type PredictionPoint = {
    time: string;
    value: number;
};

type PredictionFamily = {
    key: PredictionFamilyKey;
    label: string;
    color: string;
    points: PredictionPoint[];
};

type PredictionBranchData = {
    mode: ReplayBranchMode;
    branch?: EmulationBranch;
    families: PredictionFamily[];
    reason: string;
    autoISFMessage: string;
    isMgDl: boolean;
    iob?: number;
    activity?: number;
    bg?: number;
    eventualBG?: number;
    targetBG?: number;
    delta?: number;
    shortDelta?: number;
    longDelta?: number;
};

function fallbackBg(result: EmulationBranch | undefined): number | undefined {
    return result?.bg ?? result?.glucoseStatus?.glucose;
}

function convertLoggedValue(value: number | undefined, outUnits: string | undefined) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return undefined;
    }

    return convert_bg(value, { out_units: outUnits } as never);
}

export type PredictionComparison = {
    timestamp: number;
    startTime: Date;
    original: PredictionBranchData;
    emulated: PredictionBranchData;
};

export type PredictionSelectionState = {
    activeTimestamp: number | null;
};

const PREDICTION_FAMILIES: Array<{ key: PredictionFamilyKey; label: string; color: string }> = [
    { key: 'IOB', label: 'IOB', color: '#38bdf8' },
    { key: 'ZT', label: 'ZT', color: '#2563eb' },
    { key: 'UAM', label: 'UAM', color: '#f59e0b' },
];

const OVERLAY_DATASET_PREFIX = 'prediction-overlay-dataset';
const OVERLAY_SERIES_PREFIX = 'prediction-overlay-series';

function seriesId(timestamp: number, mode: ReplayBranchMode, familyKey: PredictionFamilyKey) {
    return `${OVERLAY_SERIES_PREFIX}-${timestamp}-${mode}-${familyKey.toLowerCase()}`;
}

function datasetId(timestamp: number, mode: ReplayBranchMode, familyKey: PredictionFamilyKey) {
    return `${OVERLAY_DATASET_PREFIX}-${timestamp}-${mode}-${familyKey.toLowerCase()}`;
}

function isOverlayDatasetId(id: unknown): id is string {
    return typeof id === 'string' && id.startsWith(OVERLAY_DATASET_PREFIX);
}

function isOverlaySeriesId(id: unknown): id is string {
    return typeof id === 'string' && id.startsWith(OVERLAY_SERIES_PREFIX);
}

function formatReason(reason: string | undefined) {
    return (reason ?? '')
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .reduce((acc: string[], item: string, index: number) => {
            acc.push(item);
            if ((index + 1) % 5 === 0) {
                acc.push('\n');
            }
            return acc;
        }, [])
        .join(', ')
        .trim();
}

function predictionToPoints(values: number[] | undefined, startTime: Date) {
    return (values ?? []).map((value, index) => ({
        time: new Date(startTime.getTime() + index * 5 * 60000).toISOString(),
        value,
    }));
}

function getBranchData(mode: ReplayBranchMode, row: EmulationResult, startTime: Date): PredictionBranchData {
    const branch = mode === 'original' ? row.og : row.emulated;
    const logged = mode === 'original' ? row.logged : undefined;
    const isMgDl = logged?.outUnits ? logged.outUnits === 'mg/dL' : (branch?.is_mg_dl ?? false);
    const profile = { out_units: isMgDl ? 'mg/dL' : 'mmol/L' };
    const loggedGlucoseStatus = logged?.glucoseStatus;
    const loggedResult = logged?.result;

    return {
        mode,
        branch,
        families: PREDICTION_FAMILIES.map(({ key, label, color }) => ({
            key,
            label,
            color,
            points: predictionToPoints(branch?.predBGs?.[key], startTime),
        })),
        reason: formatReason(loggedResult?.reason ?? branch?.reason),
        autoISFMessage: branch?.autoISF_msg?.trim() ?? '',
        isMgDl,
        iob: branch?.insulin.iob,
        activity: branch?.insulin.activity,
        bg: convertLoggedValue(loggedResult?.bg, logged?.outUnits)
            ?? convertLoggedValue(loggedGlucoseStatus?.glucose, logged?.outUnits)
            ?? fallbackBg(branch),
        eventualBG: convertLoggedValue(loggedResult?.eventualBG, logged?.outUnits) ?? branch?.eventualBG,
        targetBG: convertLoggedValue(loggedResult?.targetBG, logged?.outUnits) ?? branch?.targetBG,
        delta: loggedGlucoseStatus ? convert_bg(loggedGlucoseStatus.delta, profile as any) : (branch?.glucoseStatus ? convert_bg(branch.glucoseStatus.delta, profile as any) : undefined),
        shortDelta: loggedGlucoseStatus ? convert_bg(loggedGlucoseStatus.short_avgdelta, profile as any) : (branch?.glucoseStatus ? convert_bg(branch.glucoseStatus.short_avgdelta, profile as any) : undefined),
        longDelta: loggedGlucoseStatus ? convert_bg(loggedGlucoseStatus.long_avgdelta, profile as any) : (branch?.glucoseStatus ? convert_bg(branch.glucoseStatus.long_avgdelta, profile as any) : undefined),
    };
}

export function getPredictionComparison(results: readonly EmulationResult[], startTime: Date): PredictionComparison | undefined {
    const timestamp = startTime.getTime();
    const row = results.find((result) => result.og.currentTime.getTime() === timestamp);
    if (!row) {
        return undefined;
    }

    // We need to find the frame in the original steps/frames to get the GlucoseStatus
    // But since we don't have direct access to 'steps' here, we might have to rely on what's in the result.
    // The result 'og' and 'emulated' are EmulationBranch which includes 'DetermineBasalResultWithTime'.
    // That result doesn't have the input GlucoseStatus deltas.

    return {
        timestamp,
        startTime: new Date(timestamp),
        original: getBranchData('original', row, startTime),
        emulated: getBranchData('emulated', row, startTime),
    };
}

function createOverlayDatasets(comparison: PredictionComparison): DatasetOption[] {
    return [comparison.original, comparison.emulated].flatMap((branchData) => {
        if (!branchData.branch) {
            return [];
        }

        return branchData.families
            .filter((family) => family.points.length > 0)
            .map((family) => ({
                id: datasetId(comparison.timestamp, branchData.mode, family.key),
                dimensions: ['time', 'value'],
                source: family.points,
            }));
    });
}

function createOverlaySeries(comparison: PredictionComparison): SeriesOption[] {
    return [comparison.original, comparison.emulated].flatMap((branchData) => {
        if (!branchData.branch) {
            return [];
        }

        return branchData.families
            .filter((family) => family.points.length > 0)
            .map((family, index) => ({
                id: seriesId(comparison.timestamp, branchData.mode, family.key),
                name: `${family.label} Prediction (${branchData.mode === 'original' ? 'Original' : 'Emulated'})`,
                datasetId: datasetId(comparison.timestamp, branchData.mode, family.key),
                type: 'line',
                color: family.color,
                smooth: false,
                symbol: 'none',
                lineStyle: {
                    type: branchData.mode === 'original' ? 'solid' : 'dashed',
                    width: 2,
                },
                encode: {
                    x: 'time',
                    y: 'value',
                }
            }));
    });
}

export function buildPredictionOverlayOptions(comparison: PredictionComparison | undefined): Pick<EChartsOption, 'dataset' | 'series'> {
    if (!comparison) {
        return { dataset: [], series: [] };
    }

    return {
        dataset: createOverlayDatasets(comparison),
        series: createOverlaySeries(comparison),
    };
}

function toArray<T>(value: T | T[] | undefined): T[] {
    if (!value) {
        return [];
    }

    return Array.isArray(value) ? value : [value];
}

function stripOverlayOptions(chart: EChartsType) {
    const currentOption = chart.getOption() as EChartsOption & { dataset?: DatasetOption[]; series?: SeriesOption[] };
    const datasets = toArray(currentOption.dataset).filter((dataset) => !isOverlayDatasetId(dataset?.id));
    const series = toArray(currentOption.series).filter((item) => !isOverlaySeriesId(item?.id));
    return { datasets, series };
}

export function reconcilePredictionOverlays(chart: EChartsType, comparison: PredictionComparison | undefined) {
    const base = stripOverlayOptions(chart);
    const overlay = buildPredictionOverlayOptions(comparison);
    chart.setOption({
        dataset: [...base.datasets, ...toArray(overlay.dataset)],
        series: [...base.series, ...toArray(overlay.series)],
    }, {
        replaceMerge: ['dataset', 'series'],
    });
}

export function togglePredictionSelection(selection: PredictionSelectionState, timestamp: number) {
    selection.activeTimestamp = selection.activeTimestamp === timestamp ? null : timestamp;
    return selection.activeTimestamp;
}
