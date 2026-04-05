import type { EChartsOption, EChartsType } from 'echarts/types/dist/shared';
import type { EmulationResult } from './types';
import { results } from './mainState';
import { resultDataSource } from './charting';

export function autoisf_chart(chart: EChartsType): EChartsOption {
    results.listen((nextResults: readonly EmulationResult[]) => {
        // Re-use the same resultDataSource so the dataset is consistent with
        // the main chart. The main chart's listener fires first (registered
        // earlier) and updates chartResultData; we just pull the same data.
        chart.setOption({ dataset: [resultDataSource(nextResults)] });
    });

    return autoisf_chart_options(results.get());
}

export function autoisf_chart_options(results: readonly EmulationResult[]): EChartsOption {
    const hasEmulated = results.some((r) => r.emulated !== undefined);

    return {
        animationDuration: 300,
        dataset: [resultDataSource(results)],
        title: {
            text: 'AutoISF Factors',
            top: 10,
            left: 'center',
        },
        grid: {
            top: 60,
            bottom: 60,
            left: 60,
            right: 60,
        },
        xAxis: [{ type: 'time', id: 'time-axis' }],
        yAxis: [
            {
                type: 'value',
                name: 'ISF Factor',
                position: 'left',
                id: 'isf-factor',
                axisLabel: { formatter: '{value}x' },
                splitLine: { lineStyle: { type: 'dashed' } },
            },
            {
                type: 'value',
                name: 'ISF (mg/dL / U)',
                position: 'right',
                id: 'isf-value',
                axisLabel: { formatter: '{value}' },
                splitLine: { show: false },
            },
        ],
        tooltip: {
            trigger: 'axis',
            axisPointer: { type: 'cross' },
            valueFormatter: (value: unknown) => {
                if (Array.isArray(value)) return value.join(', ');
                return typeof value === 'number' ? value.toFixed(3) : `${value ?? ''}`;
            },
        },
        legend: { type: 'scroll', top: 30 },
        dataZoom: [
            {
                type: 'slider',
                start: 0,
                end: 100,
                handleStyle: { color: 'blue' },
            },
        ],
        series: [
            {
                name: 'acce_ISF (logged)',
                type: 'line',
                color: '#7c3aed',
                symbol: 'none',
                encode: { x: 'time', y: 'logged_acce_ISF' },
                datasetId: 'result-data',
                yAxisId: 'isf-factor',
            },
            {
                name: 'bg_ISF (logged)',
                type: 'line',
                color: '#dc2626',
                symbol: 'none',
                encode: { x: 'time', y: 'logged_bg_ISF' },
                datasetId: 'result-data',
                yAxisId: 'isf-factor',
            },
            {
                name: 'pp_ISF (logged)',
                type: 'line',
                color: '#ea580c',
                symbol: 'none',
                encode: { x: 'time', y: 'logged_pp_ISF' },
                datasetId: 'result-data',
                yAxisId: 'isf-factor',
            },
            {
                name: 'dura_ISF (logged)',
                type: 'line',
                color: '#0284c7',
                symbol: 'none',
                encode: { x: 'time', y: 'logged_dura_ISF' },
                datasetId: 'result-data',
                yAxisId: 'isf-factor',
            },
            {
                name: 'final_ISF (logged)',
                type: 'line',
                color: '#16a34a',
                lineStyle: { width: 2 },
                symbol: 'none',
                encode: { x: 'time', y: 'logged_final_ISF' },
                datasetId: 'result-data',
                yAxisId: 'isf-factor',
            },
            ...(hasEmulated ? [
                {
                    name: 'acce_ISF (emulated)',
                    type: 'line' as const,
                    color: '#7c3aed',
                    symbol: 'none' as const,
                    lineStyle: { type: 'dashed' as const },
                    encode: { x: 'time', y: 'emulated_acce_ISF' },
                    datasetId: 'result-data',
                    yAxisId: 'isf-factor',
                },
                {
                    name: 'bg_ISF (emulated)',
                    type: 'line' as const,
                    color: '#dc2626',
                    symbol: 'none' as const,
                    lineStyle: { type: 'dashed' as const },
                    encode: { x: 'time', y: 'emulated_bg_ISF' },
                    datasetId: 'result-data',
                    yAxisId: 'isf-factor',
                },
                {
                    name: 'pp_ISF (emulated)',
                    type: 'line' as const,
                    color: '#ea580c',
                    symbol: 'none' as const,
                    lineStyle: { type: 'dashed' as const },
                    encode: { x: 'time', y: 'emulated_pp_ISF' },
                    datasetId: 'result-data',
                    yAxisId: 'isf-factor',
                },
                {
                    name: 'dura_ISF (emulated)',
                    type: 'line' as const,
                    color: '#0284c7',
                    symbol: 'none' as const,
                    lineStyle: { type: 'dashed' as const },
                    encode: { x: 'time', y: 'emulated_dura_ISF' },
                    datasetId: 'result-data',
                    yAxisId: 'isf-factor',
                },
                {
                    name: 'final_ISF (emulated)',
                    type: 'line' as const,
                    color: '#16a34a',
                    lineStyle: { width: 2, type: 'dashed' as const },
                    symbol: 'none' as const,
                    encode: { x: 'time', y: 'emulated_final_ISF' },
                    datasetId: 'result-data',
                    yAxisId: 'isf-factor',
                },
            ] : []),
            {
                name: 'ISF logged',
                type: 'line',
                color: '#64748b',
                symbol: 'none',
                encode: { x: 'time', y: 'logged_variable_sens' },
                datasetId: 'result-data',
                yAxisId: 'isf-value',
            },
            ...(hasEmulated ? [
                {
                    name: 'ISF emulated',
                    type: 'line' as const,
                    color: '#64748b',
                    symbol: 'none' as const,
                    lineStyle: { type: 'dashed' as const },
                    encode: { x: 'time', y: 'emulated_variable_sens' },
                    datasetId: 'result-data',
                    yAxisId: 'isf-value',
                },
            ] : []),
        ],
    };
}
