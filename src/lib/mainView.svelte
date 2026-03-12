<script lang="ts">

    import { main_chart } from "$lib/charting";
    import Chart from "$lib/charts/Chart.svelte";
    import { init } from "echarts/core";
    import { onMount } from "svelte";
    import type { ECMouseEvent } from "$lib/charts/events";
    import type { EChartsType } from "echarts";
    import DataEditor from "$lib/dataEditor.svelte";
  
    import { overriddenStep, profileOverrideConfig, results, bolusData, is_mg_dl, replayValidationSummary } from "./mainState";
  
    import * as nano from "nanostores";
    let chartOptions: any = $state({});
    let onclick: ( event: CustomEvent<ECMouseEvent>) => void;
    let myChart: EChartsType|undefined=$state(undefined);

    let showDataEditor= nano.computed([overriddenStep],
    (overriddenStep)=>overriddenStep !== undefined);
    let replayFidelity = nano.computed([replayValidationSummary], (report) => report?.fidelity);
    let validationSummary = nano.computed([replayValidationSummary], (report) => report?.summary);
    let validationWarnings = nano.computed([replayValidationSummary], (report) => report?.summary.warnings ?? []);
    let missingEventClasses = nano.computed([replayValidationSummary], (report) => report?.missingEventClasses ?? []);
  
    onMount(async () => {
      
    });

  </script>

  
  <div class="w-full h-full min-h-[90vh] flex flex-col xl:flex-row gap-4">
    <div class="flex-1 xl:w-3/4 min-h-[60vh] xl:min-h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
    {#if $replayFidelity || $validationSummary || $validationWarnings.length > 0}
      <div class="absolute top-3 left-3 right-3 z-10 flex max-w-md flex-col gap-2 pointer-events-none">
        {#if $replayFidelity}
          <div class="w-fit rounded-full border px-3 py-1 text-xs font-semibold shadow-sm {($replayFidelity.level === 'exact' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-800 border-amber-200')}">
            Replay fidelity: {$replayFidelity.level}
          </div>
        {/if}
        {#if $validationSummary || $validationWarnings.length > 0}
          <div class="rounded-lg border border-slate-200 bg-white/95 p-3 text-xs text-slate-700 shadow-sm backdrop-blur-sm">
            {#if $validationSummary}
              <div class="grid gap-1 text-slate-600">
                <div>Original replay within tolerance: {$validationSummary.originalWithinToleranceCount}/{$validationSummary.loggedFrameCount}</div>
                <div>Mean eventual BG drift: {$validationSummary.meanAbsEventualBgDelta.toFixed(2)}</div>
                <div>Emulated divergence frames: {$validationSummary.emulatedDivergenceFrameCount}</div>
              </div>
            {/if}
            {#if $validationWarnings.length > 0}
              <div class="mt-2 space-y-1 text-amber-800">
                {#each $validationWarnings as warning}
                  <div class="rounded-md border border-amber-200 bg-amber-50 px-2 py-1">{warning.message}</div>
                {/each}
              </div>
            {/if}
          </div>
        {/if}
      </div>
    {/if}
    <Chart 
      
      bind:chart={myChart}  
      init={(element,theme,initOptions)=>{
        const inited=init(element,theme);
        //TODO: fix this
        //@ts-ignore
        myChart=inited;
        let opts=main_chart({ results: results.get(), bolusData: bolusData.get(), chart: inited, is_mg_dl: is_mg_dl.get() });
        chartOptions=opts.options;
        onclick=opts.onclick;
        inited.setOption(opts.options);
        return inited;
        }
      }
      options={chartOptions}
      on:click={(event) => onclick( event)}
      on:mousedown={(event) => console.log("mousedown:", event)}
    />
    </div>
    {#if $showDataEditor && $overriddenStep}
      <div class="w-full xl:w-[400px] xl:shrink-0 bg-white rounded-xl shadow-sm border border-slate-200 p-4 overflow-y-auto max-h-[90vh]">
        {#if $replayFidelity}
          <div class="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            <div class="font-semibold text-slate-900">Replay fidelity: {$replayFidelity.level}</div>
            {#if $replayFidelity.reasons.length > 0}
              <div class="mt-1">{$replayFidelity.reasons.join('; ')}</div>
            {/if}
            {#if $validationSummary}
              <div class="mt-3 grid gap-1 text-xs text-slate-600">
                <div>Original replay within tolerance: {$validationSummary.originalWithinToleranceCount}/{$validationSummary.loggedFrameCount}</div>
                <div>Mean eventual BG drift: {$validationSummary.meanAbsEventualBgDelta.toFixed(2)}</div>
                <div>Max eventual BG drift: {$validationSummary.maxAbsEventualBgDelta.toFixed(2)}</div>
                <div>Emulated divergence frames: {$validationSummary.emulatedDivergenceFrameCount}</div>
                {#if $missingEventClasses.length > 0}
                  <div>Missing event classes: {$missingEventClasses.join(', ')}</div>
                {/if}
              </div>
            {/if}
            {#if $validationWarnings.length > 0}
              <div class="mt-3 space-y-1 text-xs text-amber-800">
                {#each $validationWarnings as warning}
                  <div class="rounded-md border border-amber-200 bg-amber-50 px-2 py-1">{warning.message}</div>
                {/each}
              </div>
            {/if}
          </div>
        {/if}
        <DataEditor profile={($overriddenStep).profile} onDataSaved={(profile)=>{
          console.log("altered profile saved",profile);
          profileOverrideConfig.set(profile);
        }} />
      </div>
    {/if}
  </div>
