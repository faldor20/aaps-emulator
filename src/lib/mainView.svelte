<script lang="ts">
    import { main_chart } from "$lib/charting";
    import { autoisf_chart } from "$lib/autoisf_chart";
    import Chart from "$lib/charts/Chart.svelte";
    import { init } from "echarts/core";
    import type { ECMouseEvent } from "$lib/charts/events";
    import type { EChartsType } from "echarts";
    import DataEditor from "$lib/dataEditor.svelte";
    import ReplayStatusCard from "$lib/replayStatusCard.svelte";

    import {
        activePredictionComparison,
        bgDisplayMax,
        overriddenStep,
        profileOverrideConfig,
        results,
        bolusData,
        is_mg_dl,
        steps,
        originalLogContent,
    } from "./mainState";

    import * as nano from "nanostores";
    import { syncPredictionSelectionOverlay } from "$lib/charting";
    let chartOptions: any = $state({});
    let autoISFChartOptions: any = $state({});
    let onclick: (event: CustomEvent<ECMouseEvent>) => void;
    let myChart: EChartsType | undefined = $state(undefined);

    const predictionSelection: { activeTimestamp: number | null } = {
        activeTimestamp: null,
    };

    const currentTimestamp = $derived($activePredictionComparison?.timestamp);
    const allStepTimestamps = $derived(
        $steps.map((s) => s.currentTime).sort((a, b) => a - b),
    );
    const currentIndex = $derived(
        currentTimestamp !== undefined
            ? allStepTimestamps.indexOf(currentTimestamp)
            : -1,
    );

    const isFirst = $derived(currentIndex <= 0);
    const isLast = $derived(
        currentIndex === -1 || currentIndex >= allStepTimestamps.length - 1,
    );

    function navigatePrediction(direction: "next" | "prev") {
        if (!myChart || !$activePredictionComparison) return;

        let nextIndex = currentIndex;
        if (direction === "next") {
            if (isLast) return;
            nextIndex = currentIndex + 1;
        } else {
            if (isFirst) return;
            nextIndex = currentIndex - 1;
        }

        if (nextIndex >= 0 && nextIndex < allStepTimestamps.length) {
            const nextTimestamp = allStepTimestamps[nextIndex];
            predictionSelection.activeTimestamp = nextTimestamp;
            syncPredictionSelectionOverlay(
                myChart as any,
                predictionSelection,
                results.get(),
            );
        }
    }

    let showDataEditor = nano.computed(
        [overriddenStep],
        (overriddenStep) => overriddenStep !== undefined,
    );

    const MMOL_FACTOR = 18.018;

    function mgToMmol(mg: number): number {
        return Math.round((mg / MMOL_FACTOR) * 10) / 10;
    }

    function mmolToMg(mmol: number): number {
        return Math.round(mmol * MMOL_FACTOR);
    }

    function computeBgAutoMaxMmol(res: typeof $results): number {
        let m = 0;
        for (const r of res) {
            m = Math.max(
                m,
                r.og.bg ?? 0,
                r.og.eventualBG ?? 0,
                r.emulated?.bg ?? 0,
                r.emulated?.eventualBG ?? 0,
                r.derived?.emulatedBg ?? 0,
            );
        }
        const autoMg = Math.ceil((m * 1.3) / 10) * 10 || 400;
        // Clamp to slider range [8, 25] mmol/L
        return Math.min(25, Math.max(8, mgToMmol(autoMg)));
    }

    function formatMaybeNumber(value: number | undefined, digits: number) {
        return typeof value === "number" && Number.isFinite(value)
            ? value.toFixed(digits)
            : "--";
    }

    function formatSignedMaybeNumber(
        value: number | undefined,
        digits: number,
    ) {
        if (typeof value !== "number" || !Number.isFinite(value)) {
            return "--";
        }

        return `${value >= 0 ? "+" : ""}${value.toFixed(digits)}`;
    }

    const bgAutoMaxMmol = $derived(computeBgAutoMaxMmol($results));

    // Slider operates in mmol/L; atom stores mg/dL
    let bgRangeSlider: number = $state(25);
    let bgRangeAuto: boolean = $state(true);

    $effect(() => {
        // When auto max changes (new data loaded), keep slider value in sync
        bgRangeSlider = bgAutoMaxMmol;
    });

    function onBgRangeInput(e: Event) {
        const mmol = Number((e.target as HTMLInputElement).value);
        bgRangeSlider = mmol;
        bgRangeAuto = false;
        bgDisplayMax.set(mmolToMg(mmol));
    }

    function resetBgRange() {
        bgRangeAuto = true;
        bgDisplayMax.set(null);
        bgRangeSlider = bgAutoMaxMmol;
    }

    function downloadLog() {
        if (!$originalLogContent) return;
        const blob = new Blob([$originalLogContent], { type: "text/plain" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "concatenated_analysis.log";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }
</script>

<div class="w-full h-full min-h-[90vh] flex flex-col xl:flex-row gap-4">
    <div class="flex-1 xl:w-3/4 flex flex-col gap-4">
        <ReplayStatusCard />

        <div class="flex items-center gap-3 px-1">
            <label
                class="text-xs font-medium text-slate-600 shrink-0"
                for="bg-range-slider"
            >
                BG range: {bgRangeAuto ? "auto" : bgRangeSlider + " mmol/L"}
            </label>
            <input
                id="bg-range-slider"
                type="range"
                min={8}
                max={25}
                step={0.1}
                value={bgRangeSlider}
                oninput={onBgRangeInput}
                class="flex-1 accent-green-600"
            />
            <button
                class="text-xs px-2 py-0.5 rounded border border-slate-300 bg-slate-100 hover:bg-slate-200 shrink-0 {bgRangeAuto
                    ? 'opacity-40 cursor-default'
                    : ''}"
                onclick={resetBgRange}
                disabled={bgRangeAuto}>auto</button
            >
            <button
                class="text-xs px-2 py-0.5 rounded border border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100 shrink-0 {!$originalLogContent
                    ? 'opacity-40 cursor-default'
                    : ''}"
                onclick={downloadLog}
                disabled={!$originalLogContent}>Download Log</button
            >
        </div>
        <div
            class="flex-1 min-h-[60vh] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative"
        >
            <Chart
                bind:chart={myChart}
                init={(element, theme) => {
                    const inited = init(element, theme);
                    //TODO: fix this
                    //@ts-ignore
                    myChart = inited;
                    let opts = main_chart({
                        results: results.get(),
                        bolusData: bolusData.get(),
                        chart: inited as any,
                        is_mg_dl: is_mg_dl.get(),
                    });
                    chartOptions = opts.options;
                    onclick = (event: any) => {
                        opts.onclick(event);
                        // Sync predictionSelection state for navigation buttons
                        if (activePredictionComparison.get()) {
                            predictionSelection.activeTimestamp =
                                activePredictionComparison.get()!.timestamp;
                        } else {
                            predictionSelection.activeTimestamp = null;
                        }
                    };
                    inited.setOption(opts.options);
                    return inited;
                }}
                options={chartOptions}
                on:click={(event) => onclick(event)}
                on:mousedown={(event) => console.log("mousedown:", event)}
            />
        </div>

        <div
            class="min-h-[35vh] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden"
        >
            <Chart
                init={(element) => {
                    const inited = init(element);
                    autoISFChartOptions = autoisf_chart(inited as any);
                    inited.setOption(autoISFChartOptions);
                    return inited;
                }}
                options={autoISFChartOptions}
            />
        </div>

        {#if $activePredictionComparison}
            <div
                class="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-4"
            >
                <div class="flex items-center justify-between border-b pb-2">
                    <div class="flex items-center gap-4">
                        <h3 class="font-bold text-lg">
                            Prediction Details for {new Date(
                                $activePredictionComparison.timestamp,
                            ).toLocaleTimeString()}
                        </h3>
                        <div class="flex gap-1">
                            <button
                                class="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 disabled:opacity-50"
                                onclick={() => navigatePrediction("prev")}
                                disabled={isFirst}
                            >
                                ← Prev
                            </button>
                            <button
                                class="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 disabled:opacity-50"
                                onclick={() => navigatePrediction("next")}
                                disabled={isLast}
                            >
                                Next →
                            </button>
                        </div>
                    </div>
                    <button
                        class="text-slate-400 hover:text-slate-600"
                        onclick={() => {
                            activePredictionComparison.set(undefined);
                            if (myChart) {
                                predictionSelection.activeTimestamp = null;
                                syncPredictionSelectionOverlay(
                                    myChart as any,
                                    predictionSelection,
                                    results.get(),
                                );
                            }
                        }}>✕</button
                    >
                </div>

                <div class="grid md:grid-cols-2 gap-6">
                    {#each [$activePredictionComparison.original, $activePredictionComparison.emulated] as branch}
                        {#if branch.branch}
                            <div class="space-y-4">
                                <div class="flex items-center justify-between">
                                    <h4
                                        class="font-semibold uppercase text-sm tracking-wider {branch.mode ===
                                        'original'
                                            ? 'text-blue-600'
                                            : 'text-teal-600'}"
                                    >
                                        {branch.mode} Branch
                                    </h4>
                                </div>

                                <div
                                    class="grid grid-cols-2 sm:grid-cols-4 gap-2"
                                >
                                    <div
                                        class="bg-slate-50 p-2 rounded border border-slate-100"
                                    >
                                        <div
                                            class="text-[10px] uppercase text-slate-500 font-bold"
                                        >
                                            BG
                                        </div>
                                        <div class="text-sm font-mono">
                                            {formatMaybeNumber(branch.bg, 1)}
                                            <span class="text-[10px]"
                                                >{branch.isMgDl
                                                    ? "mg/dL"
                                                    : "mmol"}</span
                                            >
                                        </div>
                                    </div>
                                    <div
                                        class="bg-slate-50 p-2 rounded border border-slate-100"
                                    >
                                        <div
                                            class="text-[10px] uppercase text-slate-500 font-bold"
                                        >
                                            IOB
                                        </div>
                                        <div class="text-sm font-mono">
                                            {formatMaybeNumber(branch.iob, 2)}
                                            <span class="text-[10px]">U</span>
                                        </div>
                                    </div>
                                    <div
                                        class="bg-slate-50 p-2 rounded border border-slate-100"
                                    >
                                        <div
                                            class="text-[10px] uppercase text-slate-500 font-bold"
                                        >
                                            Delta
                                        </div>
                                        <div
                                            class="text-sm font-mono {typeof branch.delta ===
                                                'number' && branch.delta >= 0
                                                ? 'text-green-600'
                                                : 'text-red-600'}"
                                        >
                                            {formatSignedMaybeNumber(
                                                branch.delta,
                                                1,
                                            )}
                                        </div>
                                    </div>
                                    <div
                                        class="bg-slate-50 p-2 rounded border border-slate-100"
                                    >
                                        <div
                                            class="text-[10px] uppercase text-slate-500 font-bold"
                                        >
                                            Eventual
                                        </div>
                                        <div class="text-sm font-mono">
                                            {formatMaybeNumber(
                                                branch.eventualBG,
                                                1,
                                            )}
                                        </div>
                                    </div>
                                    <div
                                        class="bg-slate-50 p-2 rounded border border-slate-100"
                                    >
                                        <div
                                            class="text-[10px] uppercase text-slate-500 font-bold"
                                        >
                                            Short Δ
                                        </div>
                                        <div class="text-sm font-mono">
                                            {formatMaybeNumber(
                                                branch.shortDelta,
                                                1,
                                            )}
                                        </div>
                                    </div>
                                    <div
                                        class="bg-slate-50 p-2 rounded border border-slate-100"
                                    >
                                        <div
                                            class="text-[10px] uppercase text-slate-500 font-bold"
                                        >
                                            Long Δ
                                        </div>
                                        <div class="text-sm font-mono">
                                            {formatMaybeNumber(
                                                branch.longDelta,
                                                1,
                                            )}
                                        </div>
                                    </div>
                                    <div
                                        class="bg-slate-50 p-2 rounded border border-slate-100"
                                    >
                                        <div
                                            class="text-[10px] uppercase text-slate-500 font-bold"
                                        >
                                            Activity
                                        </div>
                                        <div class="text-sm font-mono">
                                            {formatMaybeNumber(
                                                branch.activity,
                                                4,
                                            )}
                                        </div>
                                    </div>
                                    <div
                                        class="bg-slate-50 p-2 rounded border border-slate-100"
                                    >
                                        <div
                                            class="text-[10px] uppercase text-slate-500 font-bold"
                                        >
                                            Target
                                        </div>
                                        <div class="text-sm font-mono">
                                            {formatMaybeNumber(
                                                branch.targetBG,
                                                1,
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {#if branch.autoISFMessage}
                                    <div
                                        class="text-xs font-mono bg-slate-50 p-2 rounded border border-slate-100 whitespace-pre-wrap"
                                    >
                                        {branch.autoISFMessage}
                                    </div>
                                {/if}
                                <div
                                    class="text-sm text-slate-700 bg-slate-50 p-2 rounded border border-slate-100 whitespace-pre-wrap leading-relaxed"
                                >
                                    {branch.reason ||
                                        "No reason text available"}
                                </div>
                            </div>
                        {/if}
                    {/each}
                </div>
            </div>
        {/if}
    </div>

    {#if $showDataEditor && $overriddenStep}
        <div
            class="w-full xl:w-[400px] xl:shrink-0 bg-white rounded-xl shadow-sm border border-slate-200 p-4 overflow-y-auto max-h-[90vh]"
        >
            <DataEditor
                profile={$overriddenStep.profile}
                onDataSaved={(profile) => {
                    console.log("altered profile saved", profile);
                    profileOverrideConfig.set(profile);
                }}
            />
        </div>
    {/if}
</div>
