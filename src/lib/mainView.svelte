<script lang="ts">
    import { autoisf_chart } from "$lib/autoisf_chart";
    import { convert_bg } from "$lib/aaps/determineBasal";
    import { main_chart, syncPredictionSelectionOverlay } from "$lib/charting";
    import Chart from "$lib/charts/Chart.svelte";
    import DataEditor from "$lib/dataEditor.svelte";
    import ReplayStatusCard from "$lib/replayStatusCard.svelte";
    import { formatReplayInspectionStatus } from "$lib/replay/inspectionViewModel";
    import { init } from "echarts/core";
    import type { EChartsType } from "echarts";

    import {
        activePredictionComparison,
        bgDisplayMax,
        bolusData,
        clearReplayInspectionSelection,
        is_mg_dl,
        originalLogContent,
        overriddenStep,
        profileOverrideConfig,
        replayInspector,
        results,
    } from "./mainState";

    import * as nano from "nanostores";

    let chartOptions: any = $state({});
    let autoISFChartOptions: any = $state({});
    let onclick: (event: unknown) => void;
    let myChart: EChartsType | undefined = $state(undefined);

    const currentInspectionFrame = $derived.by(() => {
        if ($replayInspector.kind === "selected") {
            return $replayInspector.selectedFrame;
        }

        if ($replayInspector.kind === "unavailable") {
            return $replayInspector.preservedFrame;
        }

        return undefined;
    });
    const inspectorEmptyMessage = $derived.by(() =>
        $replayInspector.kind === "empty" ? $replayInspector.message : "",
    );

    const comparisonEntries = $derived.by(() => {
        if (!currentInspectionFrame) {
            return [];
        }

        return [
            {
                key: "originalVsLogged",
                label: currentInspectionFrame.comparisons.originalVsLogged
                    .label,
                comparison: currentInspectionFrame.comparisons.originalVsLogged,
            },
            {
                key: "emulatedVsOriginal",
                label: currentInspectionFrame.comparisons.emulatedVsOriginal
                    .label,
                comparison:
                    currentInspectionFrame.comparisons.emulatedVsOriginal,
            },
        ];
    });

    const branchEntries = $derived.by(() => {
        if (!currentInspectionFrame) {
            return [];
        }

        return [
            {
                key: "logged",
                label: "Logged baseline",
                accent: "text-slate-700",
                branch: currentInspectionFrame.branches.logged,
            },
            {
                key: "original",
                label: "Replay branch",
                accent: "text-blue-700",
                branch: currentInspectionFrame.branches.original,
            },
            {
                key: "emulated",
                label: "Emulated branch",
                accent: "text-teal-700",
                branch: currentInspectionFrame.branches.emulated,
            },
        ].filter((entry) => entry.branch !== undefined);
    });

    let showDataEditor = nano.computed(
        [overriddenStep],
        (nextOverriddenStep) => nextOverriddenStep !== undefined,
    );

    const MMOL_FACTOR = 18.018;

    function mgToMmol(mg: number): number {
        return Math.round((mg / MMOL_FACTOR) * 10) / 10;
    }

    function mmolToMg(mmol: number): number {
        return Math.round(mmol * MMOL_FACTOR);
    }

    function convertLoggedValue(value: number | undefined, outUnits: string | undefined) {
        return typeof value === "number" && Number.isFinite(value)
            ? convert_bg(value, { out_units: outUnits } as never)
            : undefined;
    }

    function computeBgAutoMaxMmol(res: typeof $results): number {
        let m = 0;
        for (const r of res) {
            const loggedBg = convertLoggedValue(r.logged?.result?.bg, r.logged?.outUnits)
                ?? convertLoggedValue(r.logged?.glucoseStatus.glucose, r.logged?.outUnits)
                ?? r.og.bg;
            const loggedEventualBg = convertLoggedValue(r.logged?.result?.eventualBG, r.logged?.outUnits)
                ?? r.og.eventualBG;
            m = Math.max(
                m,
                loggedBg ?? 0,
                loggedEventualBg ?? 0,
                r.emulated?.bg ?? 0,
                r.emulated?.eventualBG ?? 0,
                r.derived?.emulatedBg ?? 0,
            );
        }
        const autoMg = Math.ceil((m * 1.3) / 10) * 10 || 400;
        // Clamp to the slider range so a new import cannot leave the UI with an
        // impossible control value.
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

    function formatTimeLabel(timeIso: string | undefined) {
        return timeIso ? new Date(timeIso).toLocaleString() : "Unavailable";
    }

    function formatTempSummary(
        branch: (typeof branchEntries)[number]["branch"],
    ) {
        const activeTemp = branch?.context?.activeTemp;
        if (!activeTemp) {
            return "No active temp snapshot";
        }

        return `${formatMaybeNumber(activeTemp.rate, 2)} U/h for ${activeTemp.duration ?? "--"} min (${activeTemp.minutesrunning ?? "--"} min running)`;
    }

    function formatTreatmentSummary(
        treatment:
            | {
                  type?: string;
                  timestamp?: number;
                  amount?: number;
                  rate?: number;
                  duration?: number;
              }
            | undefined,
    ) {
        if (!treatment?.timestamp) {
            return "—";
        }

        const quantity =
            typeof treatment.amount === "number"
                ? `${treatment.amount.toFixed(2)} U`
                : typeof treatment.rate === "number"
                  ? `${treatment.rate.toFixed(2)} U/h`
                  : "no quantity";
        const duration =
            typeof treatment.duration === "number"
                ? ` for ${treatment.duration} min`
                : "";

        return `${treatment.type ?? "event"} · ${new Date(treatment.timestamp).toLocaleTimeString()} · ${quantity}${duration}`;
    }

    function comparisonTone(status: string) {
        switch (status) {
            case "drift_detected":
            case "diverged":
            case "stopped":
                return "border-amber-200 bg-amber-50/70";
            case "runtime_unsupported":
            case "not_run":
            case "no_logged_reference":
                return "border-slate-200 bg-slate-50";
            default:
                return "border-emerald-200 bg-emerald-50/70";
        }
    }

    function statusBannerTone(status: string | undefined) {
        switch (status) {
            case "within_tolerance":
            case "aligned":
                return "border-emerald-200 bg-emerald-50/70 text-emerald-900";
            case "drift_detected":
            case "diverged":
            case "stopped":
                return "border-amber-200 bg-amber-50/70 text-amber-900";
            default:
                return "border-slate-200 bg-slate-50 text-slate-700";
        }
    }

    function formatComparisonBanner(
        label: string,
        status: string | undefined,
        reason: string | undefined,
    ) {
        switch (status) {
            case "within_tolerance":
                return `${label} stayed within tolerance at this frame.`;
            case "aligned":
                return `${label} remained aligned at this frame.`;
            case "drift_detected":
                return reason
                    ? `${label} drifted at this frame. ${reason}`
                    : `${label} drifted at this frame.`;
            case "diverged":
                return reason
                    ? `${label} diverged at this frame. ${reason}`
                    : `${label} diverged at this frame.`;
            case "stopped":
                return reason
                    ? `${label} stopped at this frame. ${reason}`
                    : `${label} stopped at this frame because a logged override conflict was hit.`;
            case "not_run":
                return `${label} did not run for this replay.`;
            case "runtime_unsupported":
                return `${label} is unavailable because exact runtime replay did not execute.`;
            case "no_logged_reference":
                return `${label} has no logged determine-basal reference at this frame.`;
            default:
                return `${label} status is unavailable at this frame.`;
        }
    }

    function formatUnavailableEmulatedBranchMessage() {
        if (!currentInspectionFrame) {
            return undefined;
        }

        const comparison =
            currentInspectionFrame.comparisons.emulatedVsOriginal;
        if (currentInspectionFrame.branches.emulated) {
            return undefined;
        }

        switch (comparison.status) {
            case "stopped":
                return `${comparison.counterfactualStop?.message ?? "Counterfactual emulation stopped at this frame."} No emulated branch snapshot exists beyond the stop boundary.`;
            case "not_run":
                return "Counterfactual emulation did not run for this replay, so there is no emulated branch snapshot for this frame.";
            default:
                return "No emulated branch snapshot is available for this frame.";
        }
    }

    const originalComparison = $derived.by(
        () => currentInspectionFrame?.comparisons.originalVsLogged,
    );
    const counterfactualComparison = $derived.by(
        () => currentInspectionFrame?.comparisons.emulatedVsOriginal,
    );
    const unavailableEmulatedBranchMessage = $derived.by(() =>
        formatUnavailableEmulatedBranchMessage(),
    );

    function clearInspectorPanel() {
        clearReplayInspectionSelection();
        activePredictionComparison.set(undefined);
        if (myChart) {
            syncPredictionSelectionOverlay(
                myChart as never,
                { activeTimestamp: null },
                results.get(),
            );
        }
    }

    const bgAutoMaxMmol = $derived(computeBgAutoMaxMmol($results));

    // The slider operates in mmol/L while the store keeps the canonical mg/dL
    // value used by charting and validation.
    let bgRangeSlider: number = $state(25);
    let bgRangeAuto: boolean = $state(true);

    $effect(() => {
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

<div class="flex h-full min-h-[90vh] w-full flex-col gap-4 xl:flex-row">
    <div class="flex flex-1 flex-col gap-4 xl:w-3/4">
        <ReplayStatusCard />

        <div class="flex items-center gap-3 px-1">
            <label
                class="shrink-0 text-xs font-medium text-slate-600"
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
                class="shrink-0 rounded border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs hover:bg-slate-200 {bgRangeAuto
                    ? 'cursor-default opacity-40'
                    : ''}"
                onclick={resetBgRange}
                disabled={bgRangeAuto}>auto</button
            >
            <button
                class="shrink-0 rounded border border-blue-300 bg-blue-50 px-2 py-0.5 text-xs text-blue-700 hover:bg-blue-100 {!$originalLogContent
                    ? 'cursor-default opacity-40'
                    : ''}"
                onclick={downloadLog}
                disabled={!$originalLogContent}>Download Log</button
            >
        </div>
        <div
            class="relative min-h-[60vh] flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
            <Chart
                bind:chart={myChart}
                init={(element, theme) => {
                    const inited = init(element, theme);
                    // Chart.svelte hands us the real chart instance here; we keep
                    // it locally so the inspector clear action can remove overlays.
                    // @ts-ignore ECharts core and bundle types are structurally compatible.
                    myChart = inited;
                    const opts = main_chart({
                        results: results.get(),
                        bolusData: bolusData.get(),
                        chart: inited as never,
                        is_mg_dl: is_mg_dl.get(),
                    });
                    chartOptions = opts.options;
                    onclick = (event: unknown) => {
                        opts.onclick(event as never);
                    };
                    inited.setOption(opts.options);
                    return inited;
                }}
                options={chartOptions}
                on:click={(event) => onclick(event)}
            />
        </div>

        <div
            class="min-h-[35vh] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
            <Chart
                init={(element) => {
                    const inited = init(element);
                    autoISFChartOptions = autoisf_chart(inited as never);
                    inited.setOption(autoISFChartOptions);
                    return inited;
                }}
                options={autoISFChartOptions}
            />
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div
                class="flex flex-col gap-3 border-b pb-3 sm:flex-row sm:items-start sm:justify-between"
            >
                <div>
                    <h3 class="text-lg font-bold text-slate-900">
                        Replay frame inspector
                    </h3>
                    {#if currentInspectionFrame}
                        <div class="mt-1 text-sm text-slate-600">
                            {formatTimeLabel(currentInspectionFrame.timeIso)} · frame
                            #{currentInspectionFrame.frameIndex + 1} ·
                            {currentInspectionFrame.executionMode ??
                                "validation"} ·
                            {$replayInspector.kind === "selected"
                                ? $replayInspector.selectionSourceLabel
                                : "last resolved frame"}
                        </div>
                    {:else}
                        <div class="mt-1 text-sm text-slate-600">
                            {inspectorEmptyMessage}
                        </div>
                    {/if}
                </div>
                {#if $replayInspector.kind !== "empty"}
                    <button
                        class="self-start rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 transition hover:border-slate-400 hover:bg-slate-100"
                        onclick={clearInspectorPanel}
                    >
                        Clear selection
                    </button>
                {/if}
            </div>

            {#if $replayInspector.kind === "unavailable"}
                <div
                    class="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900"
                >
                    {$replayInspector.message}
                </div>
            {/if}

            {#if currentInspectionFrame}
                <div class="mt-4 grid gap-3 lg:grid-cols-2">
                    {#if originalComparison}
                        <div
                            class="rounded-xl border px-3 py-3 text-sm {statusBannerTone(
                                originalComparison.status,
                            )}"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wide opacity-70"
                            >
                                Replay parity
                            </div>
                            <div class="mt-1 font-medium">
                                {formatReplayInspectionStatus(
                                    originalComparison.status,
                                )}
                            </div>
                            <div class="mt-2 text-xs">
                                {formatComparisonBanner(
                                    "Replay vs logged baseline",
                                    originalComparison.status,
                                    originalComparison.reasons[0],
                                )}
                            </div>
                        </div>
                    {/if}
                    {#if counterfactualComparison}
                        <div
                            class="rounded-xl border px-3 py-3 text-sm {statusBannerTone(
                                counterfactualComparison.status,
                            )}"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wide opacity-70"
                            >
                                Emulation branch
                            </div>
                            <div class="mt-1 font-medium">
                                {formatReplayInspectionStatus(
                                    counterfactualComparison.status,
                                )}
                            </div>
                            <div class="mt-2 text-xs">
                                {formatComparisonBanner(
                                    "Counterfactual emulation",
                                    counterfactualComparison.status,
                                    counterfactualComparison.reasons[0],
                                )}
                            </div>
                        </div>
                    {/if}
                </div>

                <div class="mt-4 grid gap-3 lg:grid-cols-2">
                    {#each comparisonEntries as entry}
                        <div
                            class="rounded-xl border p-3 {comparisonTone(
                                entry.comparison.status,
                            )}"
                        >
                            <div class="flex items-start justify-between gap-3">
                                <div>
                                    <div
                                        class="text-xs font-semibold uppercase tracking-wide text-slate-500"
                                    >
                                        {entry.label}
                                    </div>
                                    <div
                                        class="mt-1 font-medium text-slate-900"
                                    >
                                        {formatReplayInspectionStatus(
                                            entry.comparison.status,
                                        )}
                                    </div>
                                </div>
                                <div
                                    class="rounded-full bg-white/80 px-2 py-1 text-[11px] font-medium text-slate-700"
                                >
                                    {entry.comparison.deltas.length} deltas
                                </div>
                            </div>
                            {#if entry.comparison.reasons.length > 0}
                                <div class="mt-2 text-xs text-slate-700">
                                    {entry.comparison.reasons[0]}
                                </div>
                            {/if}
                            <details
                                class="mt-3 rounded-lg border border-slate-200 bg-white/80 px-3 py-2"
                            >
                                <summary
                                    class="cursor-pointer text-xs font-medium text-slate-700"
                                >
                                    Raw diff details
                                </summary>
                                {#if entry.comparison.deltas.length > 0}
                                    <div class="mt-3 overflow-x-auto">
                                        <table
                                            class="min-w-full text-left text-xs text-slate-700"
                                        >
                                            <thead class="text-slate-500">
                                                <tr>
                                                    <th
                                                        class="pb-2 pr-3 font-medium"
                                                        >Field</th
                                                    >
                                                    <th
                                                        class="pb-2 pr-3 font-medium"
                                                        >Reference</th
                                                    >
                                                    <th
                                                        class="pb-2 pr-3 font-medium"
                                                        >Candidate</th
                                                    >
                                                    <th class="pb-2 font-medium"
                                                        >Delta</th
                                                    >
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {#each entry.comparison.deltas as delta}
                                                    <tr
                                                        class="border-t border-slate-100"
                                                    >
                                                        <td
                                                            class="py-2 pr-3 font-medium text-slate-800"
                                                        >
                                                            {delta.field}
                                                        </td>
                                                        <td class="py-2 pr-3">
                                                            {formatMaybeNumber(
                                                                delta.reference,
                                                                2,
                                                            )}
                                                        </td>
                                                        <td class="py-2 pr-3">
                                                            {formatMaybeNumber(
                                                                delta.candidate,
                                                                2,
                                                            )}
                                                        </td>
                                                        <td
                                                            class="py-2 font-mono"
                                                        >
                                                            {formatSignedMaybeNumber(
                                                                delta.delta,
                                                                2,
                                                            )}
                                                        </td>
                                                    </tr>
                                                {/each}
                                            </tbody>
                                        </table>
                                    </div>
                                {:else}
                                    <div class="mt-3 text-xs text-slate-600">
                                        No raw delta fields were recorded for
                                        this comparison.
                                    </div>
                                {/if}
                                {#if entry.comparison.reasons.length > 1}
                                    <ul
                                        class="mt-3 list-disc space-y-1 pl-5 text-xs text-slate-600"
                                    >
                                        {#each entry.comparison.reasons.slice(1) as reason}
                                            <li>{reason}</li>
                                        {/each}
                                    </ul>
                                {/if}
                            </details>
                        </div>
                    {/each}
                </div>

                <div class="mt-4 grid gap-3 xl:grid-cols-3">
                    {#each branchEntries as entry}
                        <div
                            class="rounded-xl border border-slate-200 bg-slate-50/70 p-3"
                        >
                            <div class="flex items-start justify-between gap-3">
                                <div>
                                    <div
                                        class="text-xs font-semibold uppercase tracking-wide text-slate-500"
                                    >
                                        {entry.label}
                                    </div>
                                    <div
                                        class="mt-1 font-medium {entry.accent}"
                                    >
                                        {formatTempSummary(entry.branch)}
                                    </div>
                                </div>
                                <div
                                    class="rounded-full bg-white/80 px-2 py-1 text-[11px] font-medium text-slate-700"
                                >
                                    {currentInspectionFrame.support.label}
                                </div>
                            </div>

                            <div
                                class="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-700"
                            >
                                <div
                                    class="rounded-lg border border-slate-200 bg-white px-3 py-2"
                                >
                                    <div
                                        class="text-[10px] uppercase tracking-wide text-slate-500"
                                    >
                                        BG
                                    </div>
                                    <div class="mt-1 font-mono text-sm">
                                        {formatMaybeNumber(
                                            entry.branch?.values.bg,
                                            1,
                                        )}
                                    </div>
                                </div>
                                <div
                                    class="rounded-lg border border-slate-200 bg-white px-3 py-2"
                                >
                                    <div
                                        class="text-[10px] uppercase tracking-wide text-slate-500"
                                    >
                                        Eventual BG
                                    </div>
                                    <div class="mt-1 font-mono text-sm">
                                        {formatMaybeNumber(
                                            entry.branch?.values.eventualBG,
                                            1,
                                        )}
                                    </div>
                                </div>
                                <div
                                    class="rounded-lg border border-slate-200 bg-white px-3 py-2"
                                >
                                    <div
                                        class="text-[10px] uppercase tracking-wide text-slate-500"
                                    >
                                        IOB
                                    </div>
                                    <div class="mt-1 font-mono text-sm">
                                        {formatMaybeNumber(
                                            entry.branch?.values.iob,
                                            2,
                                        )}
                                    </div>
                                </div>
                                <div
                                    class="rounded-lg border border-slate-200 bg-white px-3 py-2"
                                >
                                    <div
                                        class="text-[10px] uppercase tracking-wide text-slate-500"
                                    >
                                        Effective basal
                                    </div>
                                    <div class="mt-1 font-mono text-sm">
                                        {formatMaybeNumber(
                                            entry.branch?.values
                                                .effectiveBasalRate,
                                            2,
                                        )}
                                    </div>
                                </div>
                            </div>

                            <div class="mt-3 space-y-2 text-xs text-slate-700">
                                <div
                                    class="rounded-lg border border-slate-200 bg-white px-3 py-2"
                                >
                                    <div class="font-medium text-slate-800">
                                        Derived profile
                                    </div>
                                    <div
                                        class="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-600"
                                    >
                                        <div>
                                            Basal: {formatMaybeNumber(
                                                entry.branch?.context
                                                    ?.derivedProfile
                                                    ?.current_basal,
                                                2,
                                            )}
                                        </div>
                                        <div>
                                            Target: {formatMaybeNumber(
                                                entry.branch?.context
                                                    ?.derivedProfile?.target_bg,
                                                1,
                                            )}
                                        </div>
                                        <div>
                                            Min: {formatMaybeNumber(
                                                entry.branch?.context
                                                    ?.derivedProfile?.min_bg,
                                                1,
                                            )}
                                        </div>
                                        <div>
                                            Max: {formatMaybeNumber(
                                                entry.branch?.context
                                                    ?.derivedProfile?.max_bg,
                                                1,
                                            )}
                                        </div>
                                        <div>
                                            Sens: {formatMaybeNumber(
                                                entry.branch?.context
                                                    ?.derivedProfile?.sens,
                                                1,
                                            )}
                                        </div>
                                        <div>
                                            Carb ratio: {formatMaybeNumber(
                                                entry.branch?.context
                                                    ?.derivedProfile
                                                    ?.carb_ratio,
                                                1,
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div
                                    class="rounded-lg border border-slate-200 bg-white px-3 py-2"
                                >
                                    <div class="font-medium text-slate-800">
                                        Recent treatments
                                    </div>
                                    <div
                                        class="mt-2 space-y-1 text-[11px] text-slate-600"
                                    >
                                        <div>
                                            Latest: {formatTreatmentSummary(
                                                entry.branch?.context
                                                    ?.recentTreatments
                                                    ?.latestTreatment,
                                            )}
                                        </div>
                                        <div>
                                            Applied: {formatTreatmentSummary(
                                                entry.branch?.context
                                                    ?.recentTreatments
                                                    ?.latestAppliedTreatment,
                                            )}
                                        </div>
                                        <div>
                                            First post-split: {formatTreatmentSummary(
                                                entry.branch?.context
                                                    ?.recentTreatments
                                                    ?.firstPostSplitEmittedTreatment,
                                            )}
                                        </div>
                                        <div>
                                            Emulated dosing history: {entry
                                                .branch?.context
                                                ?.recentTreatments
                                                ?.hasEmulatedDosingHistory
                                                ? "yes"
                                                : "no"}
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <details
                                class="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2"
                            >
                                <summary
                                    class="cursor-pointer text-xs font-medium text-slate-700"
                                >
                                    Raw determine-basal details
                                </summary>
                                <div
                                    class="mt-3 space-y-3 text-xs text-slate-700"
                                >
                                    <div>
                                        <div class="font-medium text-slate-800">
                                            Reason
                                        </div>
                                        <div
                                            class="mt-1 whitespace-pre-wrap rounded bg-slate-50 px-2 py-2 text-slate-600"
                                        >
                                            {entry.branch?.values.reason ||
                                                "No reason text recorded."}
                                        </div>
                                    </div>
                                    <div>
                                        <div class="font-medium text-slate-800">
                                            AutoISF message
                                        </div>
                                        <div
                                            class="mt-1 whitespace-pre-wrap rounded bg-slate-50 px-2 py-2 text-slate-600"
                                        >
                                            {entry.branch?.values
                                                .autoISFMessage ||
                                                "No autoISF message recorded."}
                                        </div>
                                    </div>
                                    <div
                                        class="grid grid-cols-2 gap-2 text-[11px] text-slate-600"
                                    >
                                        <div>
                                            Current basal: {formatMaybeNumber(
                                                entry.branch?.values
                                                    .currentBasal,
                                                2,
                                            )}
                                        </div>
                                        <div>
                                            Rate: {formatMaybeNumber(
                                                entry.branch?.values.rate,
                                                2,
                                            )}
                                        </div>
                                        <div>
                                            Duration: {formatMaybeNumber(
                                                entry.branch?.values.duration,
                                                0,
                                            )}
                                        </div>
                                        <div>
                                            Units: {formatMaybeNumber(
                                                entry.branch?.values.units,
                                                2,
                                            )}
                                        </div>
                                        <div>
                                            Variable sens: {formatMaybeNumber(
                                                entry.branch?.values
                                                    .variableSens,
                                                2,
                                            )}
                                        </div>
                                        <div>
                                            Effective duration: {formatMaybeNumber(
                                                entry.branch?.values
                                                    .effectiveBasalDuration,
                                                0,
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </details>
                        </div>
                    {/each}

                    {#if unavailableEmulatedBranchMessage}
                        <div
                            class="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-sm text-amber-900"
                        >
                            <div
                                class="text-xs font-semibold uppercase tracking-wide text-amber-700"
                            >
                                Emulated branch unavailable
                            </div>
                            <div class="mt-2">
                                {unavailableEmulatedBranchMessage}
                            </div>
                        </div>
                    {/if}
                </div>
            {:else}
                <div
                    class="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-6 text-sm text-slate-600"
                >
                    {inspectorEmptyMessage}
                </div>
            {/if}
        </div>
    </div>

    {#if $showDataEditor && $overriddenStep}
        <div
            class="max-h-[90vh] w-full overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm xl:w-[400px] xl:shrink-0"
        >
            <DataEditor
                profile={$overriddenStep.profile}
                onDataSaved={(profile) => {
                    profileOverrideConfig.set(profile);
                }}
            />
        </div>
    {/if}
</div>
