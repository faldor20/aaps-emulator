import { init, use } from 'echarts/core'
import { BarChart, LineChart, ScatterChart } from 'echarts/charts'
import { GridComponent, TitleComponent, DatasetComponent, TooltipComponent, DataZoomComponent, AxisPointerComponent, LegendComponent, MarkPointComponent, GraphicComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

import type { BolusData, ChartData, EmulationResult } from './types.ts';
import { parseAutoISFFactors } from './aaps/autoisfFactors';
import { convert_bg } from './aaps/determineBasal';
import type { ECMouseEvent } from './charts/events.ts';
import type { DatasetOption, EChartsOption, EChartsType, SeriesOption } from 'echarts/types/dist/shared';
import {
    activePredictionComparison,
    bgDisplayMax,
    overriddenStep,
    results,
    selectReplayInspectionFromChart,
    steps,
} from './mainState';
import * as prediction from './charting/prediction';
// now with tree-shaking
use([GraphicComponent, GridComponent, CanvasRenderer, TitleComponent, LineChart, DatasetComponent, TooltipComponent, DataZoomComponent, AxisPointerComponent, LegendComponent, ScatterChart, MarkPointComponent])

let options: EChartsOption & { series?: SeriesOption[], dataset?: DatasetOption[] };

let chartResultData = []

type PredictionClickValue = {
    time?: string | number | Date;
};

function definedNumbers(values: Array<number | undefined>) {
    return values.filter((value): value is number => typeof value === 'number' && Number.isFinite(value));
}

export type PredictionClickDetail = {
    componentType?: ECMouseEvent['componentType'];
    data?: unknown;
    value?: unknown;
};

function makeLabelwithStalk(label: string, width: number, stalkLength: number) {
    const stalk = '|\n'.padStart(width/2-1,' ').repeat(stalkLength);
    return `${stalk}${label}`;
}

function buildEmulatedSmbDataset(results: readonly EmulationResult[]) {
    return results
        .filter((result) => typeof result.emulated?.units === 'number' && result.emulated.units > 0)
        .map((result) => ({
            time: new Date(result.emulated!.deliverAt).toISOString(),
            units: result.emulated!.units,
        }));
}

function convertLoggedValue(value: number | undefined, outUnits: string | undefined) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        return undefined;
    }

    return convert_bg(value, { out_units: outUnits } as never);
}

/**
 * Chart surfaces must distinguish immutable logged data from replay output.
 * These helpers keep every logged-series field anchored to imported log payloads
 * and only fall back to replay values when a test fixture omits logged data.
 */
function loggedBgValue(result: EmulationResult) {
    return convertLoggedValue(result.logged?.result?.bg, result.logged?.outUnits)
        ?? convertLoggedValue(result.logged?.glucoseStatus.glucose, result.logged?.outUnits)
        ?? (result.og.bg === 0 && result.og.glucoseStatus?.glucose !== undefined
            ? result.og.glucoseStatus.glucose
            : result.og.bg);
}

function loggedEventualBgValue(result: EmulationResult) {
    return convertLoggedValue(result.logged?.result?.eventualBG, result.logged?.outUnits)
        ?? result.og.eventualBG;
}

function loggedTargetBgValue(result: EmulationResult) {
    return convertLoggedValue(result.logged?.result?.targetBG, result.logged?.outUnits)
        ?? result.og.targetBG;
}

function loggedVariableSensValue(result: EmulationResult) {
    return convertLoggedValue(result.logged?.result?.variable_sens, result.logged?.outUnits)
        ?? result.og.variable_sens;
}

function buildEmulatedBolusDataset(results: readonly EmulationResult[]) {
    return results
        .filter((result) => typeof result.emulated?.units === 'number' && result.emulated.units > 0)
        .map((result) => ({
            time: new Date(result.emulated!.deliverAt).toISOString(),
            units: result.emulated!.units,
        }));
}

function emulatedBolusDataset(results: readonly EmulationResult[]): DatasetOption {
    return {
        dimensions: ['time', { name: 'units', type: 'number' }],
        id: 'emulated-bolus-data',
        source: buildEmulatedBolusDataset(results),
    };
}

function emulatedSmbDataset(results: readonly EmulationResult[]): DatasetOption {
    return {
        dimensions: ['time', { name: 'units', type: 'number' }],
        id: 'emulated-smb-data',
        source: buildEmulatedSmbDataset(results),
    };
}

function emulatedSmbSeries(): SeriesOption {
    return {
        id: 'emulated-smb-data',
        name: 'Emulated SMB',
        type: 'scatter',
        symbol: 'triangle',
        color: '#29a674',
        symbolSize: function (data: any) {
            return Math.min(20, 5 + data.units * 20);
        },
        encode: {
            x: 'time',
            y: 'units',
        },
        yAxisId: 'units',
        datasetId: 'emulated-smb-data',
        z: 101,
        label: {
            show: true,
            formatter: makeLabelwithStalk('{@units} U', 10, 12),
            position: 'bottom',
            color: '#29a674',
        }
    };
}

function emulatedBolusSeries(): SeriesOption {
    return {
        id: 'emulated-bolus-series',
        name: 'Emulated Bolus',
        type: 'scatter',
        symbol: 'square',
        color: '#1d4ed8',
        symbolSize: function (data: any) {
            return Math.min(20, 5 + data.units * 5);
        },
        encode: {
            x: 'time',
            y: 'units',
        },
        yAxisId: 'units',
        datasetId: 'emulated-bolus-data',
        z: 101,
        label: {
            show: true,
            formatter: '{@units} U',
            position: 'bottom',
            color: '#1d4ed8',
        }
    };
}

function setAdjustedSmbs(chart:EChartsType,results: readonly EmulationResult[]) {
    chart.setOption({
        dataset: [emulatedSmbDataset(results), emulatedBolusDataset(results)],
        series: [emulatedSmbSeries(), emulatedBolusSeries()]
    });
}

export function syncPredictionSelectionOverlay(
    chart: EChartsType,
    selection: prediction.PredictionSelectionState,
    nextResults: readonly EmulationResult[],
) {
    if (selection.activeTimestamp === null) {
        prediction.reconcilePredictionOverlays(chart, undefined);
        activePredictionComparison.set(undefined);
        return selection.activeTimestamp;
    }

    const comparison = prediction.getPredictionComparison(nextResults, new Date(selection.activeTimestamp));
    if (!comparison) {
        selection.activeTimestamp = null;
        activePredictionComparison.set(undefined);
    } else {
        activePredictionComparison.set(comparison);
    }

    prediction.reconcilePredictionOverlays(chart, comparison);
    return selection.activeTimestamp;
}

export function getPredictionClickTimestamp(detail: PredictionClickDetail) {
    const rowValue = typeof detail.value === 'object' && detail.value !== null
        ? detail.value as PredictionClickValue
        : undefined;
    const time = rowValue?.time;

    if (typeof time !== 'string' && typeof time !== 'number' && !(time instanceof Date)) {
        return null;
    }

    const timestamp = new Date(time).getTime();
    return Number.isFinite(timestamp) ? timestamp : null;
}

export function applyPredictionSelectionClick(
    chart: EChartsType,
    selection: prediction.PredictionSelectionState,
    nextResults: readonly EmulationResult[],
    detail: PredictionClickDetail,
) {
    const timestamp = getPredictionClickTimestamp(detail);
    if (timestamp === null) {
        return selection.activeTimestamp;
    }

    const previousTimestamp = selection.activeTimestamp;
    prediction.togglePredictionSelection(selection, timestamp);
    const nextTimestamp = syncPredictionSelectionOverlay(
        chart,
        selection,
        nextResults,
    );

    // The prediction overlay still owns the chart-specific view, but chart clicks
    // also drive the dedicated replay inspector so both surfaces stay aligned.
    if (nextTimestamp === null && previousTimestamp === timestamp) {
        selectReplayInspectionFromChart(timestamp);
    } else if (typeof nextTimestamp === 'number') {
        selectReplayInspectionFromChart(nextTimestamp);
    }

    return nextTimestamp;
}

export function main_chart(chartData: ChartData) {

    const options_ret = main_chart_options(chartData);
    const { chart } = chartData;
    let latestResults: readonly EmulationResult[] = chartData.results;
    const predictionSelection: prediction.PredictionSelectionState = {
        activeTimestamp: null,
    };

    results.listen((results:readonly EmulationResult[]) => {
        latestResults = results;
        const dataset = resultDataSource(results);
        chart.setOption({ dataset: [dataset] });
        syncPredictionSelectionOverlay(chart, predictionSelection, results);

        setAdjustedSmbs(chart,results);
    });

    bgDisplayMax.listen((maxOverride) => {
        let yMax: number | undefined;
        if (maxOverride !== null) {
            yMax = maxOverride;
        } else {
            // Recompute auto max from the same logged/emulated surfaces the chart renders.
            let datMax = 0;
            latestResults.forEach(v => {
                const rowMax = Math.max(...definedNumbers([
                    loggedBgValue(v),
                    loggedEventualBgValue(v),
                    v.emulated?.bg,
                    v.emulated?.eventualBG,
                    v.derived?.emulatedBg,
                ]), 0);
                datMax = Math.max(datMax, rowMax);
            });
            yMax = datMax * 1.3;
        }
        chart.setOption({ yAxis: [{ max: yMax }] });
    });

    return {
        options: options_ret,
        
        onclick: ({ detail }: CustomEvent<ECMouseEvent>) => {
            if (chart) {
                console.log("onclick", detail);
                applyPredictionSelectionClick(chart, predictionSelection, latestResults, detail);
            }

        }
    };
}


export function resultDataSource(results: readonly EmulationResult[]): DatasetOption {
    chartResultData = results.map((r) => {
        const loggedFactors = parseAutoISFFactors(r.logged?.result?.autoISF_msg ?? r.og.autoISF_msg ?? '');
        const emulatedFactors = r.emulated ? parseAutoISFFactors(r.emulated.autoISF_msg ?? '') : undefined;

        return {
            time: r.og.currentTime.toISOString(),
            logged_bg: loggedBgValue(r),
            emulated_bg: r.emulated?.bg ?? r.derived?.emulatedBg,
            logged_basal: r.logged?.effectiveBasalRate ?? r.og.effectiveBasalRate,
            emulated_basal: r.emulated?.effectiveBasalRate,
            logged_iob: r.logged?.insulin.iob ?? r.og.insulin.iob,
            emulated_iob: r.emulated?.insulin.iob,
            logged_activity: r.logged?.insulin.activity ?? r.og.insulin.activity,
            emulated_activity: r.emulated?.insulin.activity,
            activity_delta: r.derived?.activityDelta,
            logged_target_bg: loggedTargetBgValue(r),
            logged_eventual_bg: loggedEventualBgValue(r),
            emulated_eventual_bg: r.emulated?.eventualBG,
            bg_offset: r.derived?.bgOffset,
            logged_variable_sens: loggedVariableSensValue(r),
            emulated_variable_sens: r.emulated?.variable_sens,
            logged_acce_ISF: loggedFactors.acce_ISF,
            logged_bg_ISF: loggedFactors.bg_ISF,
            logged_pp_ISF: loggedFactors.pp_ISF,
            logged_dura_ISF: loggedFactors.dura_ISF,
            logged_final_ISF: loggedFactors.final_ISF,
            emulated_acce_ISF: emulatedFactors?.acce_ISF,
            emulated_bg_ISF: emulatedFactors?.bg_ISF,
            emulated_pp_ISF: emulatedFactors?.pp_ISF,
            emulated_dura_ISF: emulatedFactors?.dura_ISF,
            emulated_final_ISF: emulatedFactors?.final_ISF,
        };
    });

    return {
        dimensions: [
            'time',
            { name: 'logged_bg', type: 'number' },
            { name: 'emulated_bg', type: 'number' },
            { name: 'logged_basal', type: 'number' },
            { name: 'emulated_basal', type: 'number' },
            { name: 'logged_iob', type: 'number' },
            { name: 'emulated_iob', type: 'number' },
            { name: 'logged_activity', type: 'number' },
            { name: 'emulated_activity', type: 'number' },
            { name: 'activity_delta', type: 'number' },
            { name: 'logged_target_bg', type: 'number' },
            { name: 'logged_eventual_bg', type: 'number' },
            { name: 'emulated_eventual_bg', type: 'number' },
            { name: 'bg_offset', type: 'number' },
            { name: 'logged_variable_sens', type: 'number' },
            { name: 'emulated_variable_sens', type: 'number' },
            { name: 'logged_acce_ISF', type: 'number' },
            { name: 'logged_bg_ISF', type: 'number' },
            { name: 'logged_pp_ISF', type: 'number' },
            { name: 'logged_dura_ISF', type: 'number' },
            { name: 'logged_final_ISF', type: 'number' },
            { name: 'emulated_acce_ISF', type: 'number' },
            { name: 'emulated_bg_ISF', type: 'number' },
            { name: 'emulated_pp_ISF', type: 'number' },
            { name: 'emulated_dura_ISF', type: 'number' },
            { name: 'emulated_final_ISF', type: 'number' },
        ],
        source: chartResultData,
        id: "result-data",
    };
}
let drag_position = { time: 0, bg: 0 };


export function main_chart_options({ results, bolusData, is_mg_dl, chart }: ChartData): EChartsOption {


    const bolus_data = bolusData.filter(b => b.type.toLowerCase() !== "smb").map(b => ({ time: new Date(b.timestamp).toISOString(), units: b.amount }));
    const smb_data = bolusData.filter(b => b.type.toLowerCase() === "smb").map(b => ({ time: new Date(b.timestamp).toISOString(), units: b.amount }));
    const bg_units=is_mg_dl? "mg/dL": "mmol/L";

    let max_bg= 0; 
    let max_units= 0; 
    // biome-ignore lint/complexity/noForEach: <explanation>
    results.forEach(v=>{
        max_bg = Math.max(max_bg, Math.max(...definedNumbers([
            loggedBgValue(v),
            loggedEventualBgValue(v),
            v.emulated?.bg,
            v.emulated?.eventualBG,
            v.derived?.emulatedBg,
        ]), 0));
        max_units = Math.max(max_units, Math.max(...definedNumbers([
            v.logged?.insulin.iob,
            v.emulated?.insulin.iob,
            v.logged?.effectiveBasalRate,
            v.emulated?.effectiveBasalRate,
        ]), 0));
    } );

    const bgYMax = bgDisplayMax.get() ?? max_bg * 1.3;

    if (typeof window !== 'undefined') {
        chart.on('finished', () => window.dispatchEvent(new Event('echarts.finished')));
        //TOOD: THis is obviously a hack...
        let updateTimer: number | null = null;
        window.addEventListener('echarts.finished', () => {
            if (updateTimer !== null) {
                clearTimeout(updateTimer);
            }
            updateTimer = setTimeout(() => {
                updateDragPosition(chart);
                updateTimer = null;
            }, 500);
        });
    }
    options = {

        animationDuration: 300,
        // animation:false,
        // animationDelay:100,
        dataset: [
            resultDataSource(results),
            {
                dimensions: ['time', { name: 'units', type: 'number' }],
                source: bolus_data,
                id: "bolus-data",
            },
            {
                dimensions: ['time', { name: 'units', type: 'number' }],
                source: smb_data,
                id: "smb-data",
            },
            {
                ...emulatedSmbDataset(results),
            },
            {
                ...emulatedBolusDataset(results),
            },

        ],
        title: {
            text: 'Blood Glucose and Predictions',
            top: 10,
            left: 'center'
        },
        grid: {
            top: 80,
            bottom: 80,
            left: 50,
            right: 50
        },
        xAxis: [{
            type: 'time',
            name: 'Time',
            id: 'time-axis',
            // axisPointer: {
            //     // value: '2016-10-7',
            //     snap: true,

            //     triggerOn: 'mousemove',
            //     lineStyle: {
            //         color: '#7581BD',
            //         width: 2
            //     },

            //     // label: {
            //     //   show: true,
            //     //   formatter: function (params) {
            //     //     return echarts.format.formatTime('yyyy-MM-dd', params.value);
            //     //   },
            //     //   backgroundColor: '#7581BD'
            //     // },
            //     handle: {
            //         show: true,
            //         color: '#7581BD'
            //     }
            // },

        },],

        yAxis: [{
            type: 'value',
            name: bg_units,
            min: 0,
            max: bgYMax,

            position: 'left',
            axisLabel: {
                formatter: `{value} ${bg_units}`
            }
        },
        {
            type: 'value',
            name: 'U',
            position: 'right',
            min: -1.5,
            max: max_units*1.3,
            axisLabel: {
                formatter: '{value} U'
            },
            id: 'units'
        },
        {
            type: 'value',
            name: 'Activity',
            position: 'right',
            min: 0,
            max: 0.15,
            axisLabel: {
                formatter: '{value} Activity'
            },
            id: 'activity'
        }
        ],

        tooltip: {
            trigger: 'axis',
            axisPointer: {
                type: 'cross',

            },
            valueFormatter: function (value) {
                if (Array.isArray(value)) {
                    return value.join(', ');
                }
                return `${value ?? ''}`;
            },

        },
        legend: {
            type: 'scroll',
            top: 40
        },


        series: [
            {
                name: 'Logged BG',
                type: 'line',
                color: 'green',
                encode: {
                    x: 'time',
                    y: 'logged_bg',
                },
                symbolSize: 15,
                datasetId: "result-data",
                id: "bg-data",
            },
            {
                name: 'Emulated BG',
                type: 'line',
                color: '#0f766e',
                encode: {
                    x: 'time',
                    y: 'emulated_bg',
                },
                symbolSize: 10,
                datasetId: 'result-data',
                id: 'emulated-bg-data',
                lineStyle: {
                    type: 'dashed'
                }
            },
            {
                name: 'Logged Eventual BG',
                type: 'scatter',
                color: 'orange',
                symbol: 'diamond',
                encode: {
                    x: 'time',
                    y: 'logged_eventual_bg',
                },

                symbolSize: 15,
                datasetId: "result-data",
                id: "eventualbg-data",
            },
            {
                name: 'Emulated Eventual BG',
                type: 'scatter',
                color: '#d97706',
                symbol: 'diamond',
                encode: {
                    x: 'time',
                    y: 'emulated_eventual_bg',
                },
                symbolSize: 12,
                datasetId: 'result-data',
                id: 'emulated-eventualbg-data',
            },
            {
                name: 'Logged Basal',
                id: 'logged-basal-data',
                type: 'line',
                color: '#2563eb',
                encode: {
                    x: 'time',
                    y: 'logged_basal',
                },
                yAxisId: 'units',
                datasetId: 'result-data',
                symbol: 'none',
                step: 'end'
            },
            {
                name: 'Emulated Basal',
                id: 'emulated-basal-data',
                type: 'line',
                color: '#2563eb',
                encode: {
                    x: 'time',
                    y: 'emulated_basal',
                },
                yAxisId: 'units',
                datasetId: 'result-data',
                symbol: 'none',
                step: 'end',
                lineStyle: {
                    type: 'dashed'
                }
            },
            {
                name: 'Logged IOB',
                id: "logged-iob-data",
                type: 'line',
                color: 'blue',
                encode: {
                    x: 'time',
                    y: 'logged_iob',
                },
                yAxisId: 'units',
                datasetId: "result-data",
                symbol: 'none',
                smooth: true
            },
            {
                name: 'Emulated IOB',
                id: "emulated-iob-data",
                type: 'line',
                color: 'blue',
                encode: {
                    x: 'time',
                    y: 'emulated_iob',
                },
                yAxisId: 'units',
                datasetId: "result-data",
                symbol: 'none',
                smooth: true,
                lineStyle: {
                    type: 'dotted'
                }
            },
            {name:"Logged activity",
            type:'line',
            symbol:'none',
            color:'#f59e0b',
            encode:{
                x:'time',
                y:'logged_activity',
            },
            yAxisId:'activity',
            datasetId:"result-data",
            },
            {name:"Emulated activity",
            type:'line',
            symbol:'none',
            color:'#ea580c',
            encode:{
                x:'time',
                y:'emulated_activity',
            },
            yAxisId:'activity',
            datasetId:"result-data",
            lineStyle: {
                type: 'dashed'
            }
            },
            {
                name: 'Logged Target',
                id: "target-data",
                type: 'line',
                color: 'lightgreen',
                encode: {
                    x: 'time',
                    y: 'logged_target_bg',
                },
                datasetId: "result-data",
                symbol: 'none'
            },


            {
                name: 'Bolus',
                type: 'scatter',
                symbol: 'square',
                symbolSize: function (data) {
                    const units = data.units;
                    return Math.min(20, 5 + units * 5); // Scale between 5 and 20
                },
                color: 'blue',
                encode: {
                    x: 'time',
                    y: 'units',
                },
                yAxisId: 'units',
                datasetId: "bolus-data",
                id: "bolus-data",
                label: {
                    show: true,
                    formatter: '{@units} U',
                    position: 'top'
                }
            },
            {
                name: 'SMB',
                type: 'scatter',
                symbol: 'triangle',
                symbolSize: function (data) {
                    const units = data.units;
                    return Math.min(20, 5 + units * 20); // Scale between 5 and 20
                },
                color: 'blue',
                encode: {
                    x: 'time',
                    y: 'units',
                },
                yAxisId: 'units',
                datasetId: "smb-data",
                id: "smb-data",
                z: 100,
                label: {
                 
                    show: true,
                    formatter: makeLabelwithStalk('{@units} U',5,6),
                    position: 'bottom',
                    color: 'blue'

                }
            },
            emulatedSmbSeries()
            ,
            emulatedBolusSeries()

        ],
        dataZoom: [
            {
                type: 'slider',
                start: 0,
                end: 100,
                handleStyle: {
                    color: 'blue'
                }
            }
        ],
        graphic: [
            {
                id: 'drag-handle',
                type: 'group',
                left: '10%',
                bottom: '1%',
                draggable: true,


                ondrag: function (this, e) {
                    let x = e.offsetX;
                    let y = e.offsetY;
                    const [time, bg] = chart.convertFromPixel({ seriesId: "bg-data" }, [x, y]);
                    const closest = results.reduce((prev, curr) => {
                        return (Math.abs(curr.og.currentTime.getTime() - time) < Math.abs(prev.og.currentTime.getTime() - time) ? curr : prev);
                    });

                    const [x2, y2] = chart.convertToPixel({ seriesId: "bg-data" }, [closest.og.currentTime, -1]);
                    //@ts-ignore
                    this.x = x2;
                    //@ts-ignore
                    this.y = y2;
                    drag_position.time = closest.og.currentTime.getTime();
                    drag_position.bg = -1;

                    console.log(time);
                },
                ondragend: function (this, e) {

                    updateDragPosition(chart);
                    
                    const x=e.offsetX;
                    const y=e.offsetY;

                    const [time, bg] = chart.convertFromPixel({ seriesId: "bg-data" }, [x, y]);

                    const closest = results.reduce((prev, curr) => {
                        return (Math.abs(curr.og.currentTime.getTime() - time) < Math.abs(prev.og.currentTime.getTime() - time) ? curr : prev);
                    });
                    const closestTime = closest.og.currentTime.getTime();
                    const closestStep = steps.get().reduce((prev, curr) => {
                        return ((curr.currentTime - closestTime) < Math.abs(prev.currentTime - closestTime) ? curr : prev);
                    });
                    overriddenStep.set(closestStep);
                },

                children: [
                    {

                        type: 'circle',
                        z: 100,
                        left: 'center',
                        top: 'middle',
                        shape: {
                            // cx: 20,
                            // cy: 30,
                            r: 10
                        },
                        style: {
                            fill: 'pink',
                            stroke: '#555',
                            lineWidth: 1,
                            shadowBlur: 8,
                            shadowOffsetX: 3,
                            shadowOffsetY: 3,
                            shadowColor: 'rgba(0,0,0,0.2)'
                        }
                    },
                    {
                        type: 'rect',
                        z: 100,
                        shape: {
                            height: 10000,
                            width: 1
                        },
                        style: {
                            stroke: 'pink',
                            lineWidth: 1,
                            fill: 'pink'

                        },
                        left: 'center',
                        bottom: '90%'

                    }


                ]
            }
        ]
    }
    return options;
}


function updateDragPosition(chart: EChartsType | undefined) {
    if (chart && drag_position.time && drag_position.bg) {
        console.log("updateDragPosition", drag_position.time, drag_position.bg);
        const res = chart.convertToPixel({ seriesId: "bg-data" }, [drag_position.time, drag_position.bg]);
        if (res) {
            const [x, y] = res;
            chart.setOption({
                graphic: [
                    {
                        id: 'drag-handle',
                        x,
                        y,
                        left: null,
                        bottom: null
                    }
                ]
            });
        }
    }
}
