import type { DatasetOption, EChartsOption, EChartsType, SeriesOption } from 'echarts/types/dist/shared';

import type { EmulationBranch, EmulationResult, ReplayBranchMode } from '../types.ts';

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
};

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

function getBranchData(mode: ReplayBranchMode, branch: EmulationBranch | undefined, startTime: Date): PredictionBranchData {
    return {
        mode,
        branch,
        families: PREDICTION_FAMILIES.map(({ key, label, color }) => ({
            key,
            label,
            color,
            points: predictionToPoints(branch?.predBGs[key], startTime),
        })),
        reason: formatReason(branch?.reason),
        autoISFMessage: branch?.autoISF_msg?.trim() ?? '',
        isMgDl: branch?.is_mg_dl ?? false,
    };
}

export function getPredictionComparison(results: readonly EmulationResult[], startTime: Date): PredictionComparison | undefined {
    const timestamp = startTime.getTime();
    const row = results.find((result) => result.og.currentTime.getTime() === timestamp);
    if (!row) {
        return undefined;
    }

    return {
        timestamp,
        startTime: new Date(timestamp),
        original: getBranchData('original', row.og, startTime),
        emulated: getBranchData('emulated', row.emulated, startTime),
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

function makeTooltipText(comparison: PredictionComparison) {
    const sections = [comparison.original, comparison.emulated]
        .filter((branchData) => branchData.branch)
        .map((branchData) => {
            const title = branchData.mode === 'original' ? 'Original' : 'Emulated';
            const autoIsf = branchData.autoISFMessage ? `${branchData.autoISFMessage}\n` : '';
            const reason = branchData.reason || 'No reason text available';
            return `${title}\n${autoIsf}${reason}`.trim();
        });

    return sections.join('\n-------------------------------\n');
}

function annotationY(isMgDl: boolean, startTime: Date) {
    if (isMgDl) {
        return startTime.getUTCMinutes() % 15 === 0 ? 200 : 150;
    }

    return startTime.getUTCMinutes() % 15 === 0 ? 16 : 12;
}

function createOverlaySeries(comparison: PredictionComparison): SeriesOption[] {
    const markPointLabel = makeTooltipText(comparison);
    const markPointBranch = comparison.emulated.branch ? comparison.emulated : comparison.original;
    const markPointData = markPointBranch.branch
        ? [{
            name: 'prediction-comparison',
            coord: [comparison.startTime.toISOString(), annotationY(markPointBranch.isMgDl, comparison.startTime)],
        }]
        : [];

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
                },
                markPoint: index === 0 ? {
                    data: markPointData,
                    symbol: 'circle',
                    symbolSize: 12,
                    label: {
                        formatter() {
                            return markPointLabel;
                        },
                        backgroundColor: 'rgb(242,242,242)',
                        borderColor: '#aaa',
                        borderWidth: 1,
                        borderRadius: 4,
                        padding: [4, 10],
                        lineHeight: 22,
                        position: 'top',
                        distance: 20,
                    },
                } : undefined,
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
