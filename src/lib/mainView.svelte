<script lang="ts">

    import { main_chart } from "$lib/charting";
    import Chart from "$lib/charts/Chart.svelte";
    import { init } from "echarts/core";
    import { onMount } from "svelte";
    import type { ECMouseEvent } from "$lib/charts/events";
    import type { EChartsType } from "echarts";
    import DataEditor from "$lib/dataEditor.svelte";
  
    import { activePredictionComparison, overriddenStep, profileOverrideConfig, results, bolusData, is_mg_dl, replayValidationSummary, steps } from "./mainState";
  
    import * as nano from "nanostores";
    import { applyPredictionSelectionClick, syncPredictionSelectionOverlay } from "$lib/charting";
    type ValidationWarning = { message: string };
    type ValidationSections = Record<string, ValidationWarning[]>;
    let chartOptions: any = $state({});
    let onclick: ( event: CustomEvent<ECMouseEvent>) => void;
    let myChart: EChartsType|undefined=$state(undefined);

    const predictionSelection: { activeTimestamp: number | null } = { activeTimestamp: null };

    function navigatePrediction(direction: 'next' | 'prev') {
      if (!myChart || !$activePredictionComparison) return;
      
      const currentTimestamp = $activePredictionComparison.timestamp;
      const allSteps = $steps;
      if (allSteps.length === 0) return;

      const timestamps = allSteps.map(s => s.currentTime).sort((a, b) => a - b);
      const currentIndex = timestamps.indexOf(currentTimestamp);
      
      let nextIndex = currentIndex;
      if (direction === 'next') {
        nextIndex = currentIndex + 1;
      } else {
        nextIndex = currentIndex - 1;
      }

      if (nextIndex >= 0 && nextIndex < timestamps.length) {
        const nextTimestamp = timestamps[nextIndex];
        predictionSelection.activeTimestamp = nextTimestamp;
        syncPredictionSelectionOverlay(myChart, predictionSelection, results.get());
      }
    }

    let showDataEditor= nano.computed([overriddenStep],
    (overriddenStep)=>overriddenStep !== undefined);
    let replayFidelity = nano.computed([replayValidationSummary], (report) => report?.fidelity);
    let replayRuntime = nano.computed([replayValidationSummary], (report) => (report as any)?.runtime);
    let validationSummary = nano.computed([replayValidationSummary], (report) => report?.summary);
    let validationWarnings = nano.computed([replayValidationSummary], (report) => report?.summary.warnings ?? []);
    let validationSections = nano.computed([replayValidationSummary], (report) => (report as any)?.sections as ValidationSections | undefined);
    let missingEventClasses = nano.computed([replayValidationSummary], (report) => report?.missingEventClasses ?? []);

    function runtimeReasonCodes(report: any): string {
      if (!report || report.runtime?.mode !== 'validation_only_unsupported') {
        return '';
      }

      return report.runtime.unsupportedReasons.map((reason: any) => reason.code).join(', ');
    }

    function formatSectionTitle(key: string): string {
      if (key === 'runtimeUnsupported') return 'Unsupported replay';
      if (key === 'importFidelity') return 'Import coverage';
      if (key === 'originalParity') return 'Original parity';
      if (key === 'emulatedDivergence') return 'Emulated divergence';
      return key;
    }

    function parityLabel(summary: any): string {
      if (!summary) return 'unknown';
      if (summary.parityStatus === 'runtime_unsupported') return 'runtime unsupported';
      if (summary.parityStatus === 'no_logged_results') return 'no logged results';
      if (summary.parityStatus === 'exact_parity') return 'exact parity';
      return 'drift detected';
    }

    function emulationLabel(summary: any): string {
      if (!summary) return 'unknown';
      if (summary.emulationStatus === 'not_run') return 'not run';
      if (summary.emulationStatus === 'aligned_with_original') return 'aligned with original';
      return 'diverged from original';
    }

    function validationSectionEntries(sections: ValidationSections | undefined): [string, ValidationWarning[]][] {
      if (!sections) {
        return [];
      }

      return Object.entries(sections) as [string, ValidationWarning[]][];
    }
  
    onMount(async () => {
      
    });

  </script>

  
  <div class="w-full h-full min-h-[90vh] flex flex-col xl:flex-row gap-4">
    <div class="flex-1 xl:w-3/4 flex flex-col gap-4">
      <div class="flex-1 min-h-[60vh] bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
        <Chart 
          bind:chart={myChart}  
          init={(element,theme,initOptions)=>{
            const inited=init(element,theme);
            //TODO: fix this
            //@ts-ignore
        myChart=inited;
        let opts=main_chart({ results: results.get(), bolusData: bolusData.get(), chart: inited, is_mg_dl: is_mg_dl.get() });
        chartOptions=opts.options;
        onclick= (event: any) => {
          opts.onclick(event);
          // Sync predictionSelection state for navigation buttons
          if (activePredictionComparison.get()) {
            predictionSelection.activeTimestamp = activePredictionComparison.get()!.timestamp;
          } else {
            predictionSelection.activeTimestamp = null;
          }
        };
        inited.setOption(opts.options);
        return inited;

            }
          }
          options={chartOptions}
          on:click={(event) => onclick( event)}
          on:mousedown={(event) => console.log("mousedown:", event)}
        />
      </div>

      {#if $activePredictionComparison}
        <div class="bg-white rounded-xl shadow-sm border border-slate-200 p-4 space-y-4">
          <div class="flex items-center justify-between border-b pb-2">
            <div class="flex items-center gap-4">
              <h3 class="font-bold text-lg">Prediction Details for {new Date($activePredictionComparison.timestamp).toLocaleTimeString()}</h3>
              <div class="flex gap-1">
                <button 
                  class="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 disabled:opacity-50"
                  on:click={() => navigatePrediction('prev')}
                >
                  ← Prev
                </button>
                <button 
                  class="px-2 py-1 text-xs bg-slate-100 hover:bg-slate-200 rounded border border-slate-300 disabled:opacity-50"
                  on:click={() => navigatePrediction('next')}
                >
                  Next →
                </button>
              </div>
            </div>
            <button class="text-slate-400 hover:text-slate-600" on:click={() => {
              activePredictionComparison.set(undefined);
              if (myChart) {
                predictionSelection.activeTimestamp = null;
                syncPredictionSelectionOverlay(myChart, predictionSelection, results.get());
              }
            }}>✕</button>
          </div>
          
          <div class="grid md:grid-cols-2 gap-6">
            {#each [$activePredictionComparison.original, $activePredictionComparison.emulated] as branch}
              {#if branch.branch}
                <div class="space-y-2">
                  <h4 class="font-semibold uppercase text-sm tracking-wider {branch.mode === 'original' ? 'text-blue-600' : 'text-teal-600'}">
                    {branch.mode} Branch
                  </h4>
                  {#if branch.autoISFMessage}
                    <div class="text-xs font-mono bg-slate-50 p-2 rounded border border-slate-100 whitespace-pre-wrap">
                      {branch.autoISFMessage}
                    </div>
                  {/if}
                  <div class="text-sm text-slate-700 bg-slate-50 p-2 rounded border border-slate-100 whitespace-pre-wrap leading-relaxed">
                    {branch.reason || 'No reason text available'}
                  </div>
                </div>
              {/if}
            {/each}
          </div>
        </div>
      {/if}
    </div>

    {#if $showDataEditor && $overriddenStep}
      <div class="w-full xl:w-[400px] xl:shrink-0 bg-white rounded-xl shadow-sm border border-slate-200 p-4 overflow-y-auto max-h-[90vh]">
        {#if $replayFidelity}
          <div class="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
            <div class="font-semibold text-slate-900">Replay runtime: {$replayRuntime?.mode ?? 'unknown'}</div>
            <div class="mt-1 text-slate-600">Replay fidelity: {$replayFidelity.level}</div>
            {#if $replayFidelity.reasons.length > 0}
              <div class="mt-1">{$replayFidelity.reasons.join('; ')}</div>
            {/if}
            {#if $replayRuntime?.mode === 'validation_only_unsupported'}
              <div class="mt-2 text-xs text-amber-800">Unsupported reasons: {runtimeReasonCodes($replayValidationSummary)}</div>
            {/if}
            {#if $validationSummary}
              <div class="mt-3 grid gap-1 text-xs text-slate-600">
                <div>Original replay within tolerance: {$validationSummary.originalWithinToleranceCount}/{$validationSummary.loggedFrameCount}</div>
                <div>Original parity: {parityLabel($validationSummary)}</div>
                <div>Mean eventual BG drift: {$validationSummary.meanAbsEventualBgDelta.toFixed(2)}</div>
                <div>Max eventual BG drift: {$validationSummary.maxAbsEventualBgDelta.toFixed(2)}</div>
                <div>Emulation: {emulationLabel($validationSummary)} ({$validationSummary.emulatedDivergenceFrameCount} divergent frames)</div>
                {#if $missingEventClasses.length > 0}
                  <div>Missing event classes: {$missingEventClasses.join(', ')}</div>
                {/if}
              </div>
            {/if}
            {#if $validationSections}
              <div class="mt-3 space-y-2 text-xs text-amber-800">
                {#each validationSectionEntries($validationSections) as [sectionKey, sectionWarnings]}
                  {#if sectionWarnings.length > 0}
                    <div>
                      <div class="mb-1 font-semibold uppercase tracking-wide text-slate-500">{formatSectionTitle(sectionKey)}</div>
                      <div class="space-y-1">
                        {#each sectionWarnings as warning}
                          <div class="rounded-md border border-amber-200 bg-amber-50 px-2 py-1">{warning.message}</div>
                        {/each}
                      </div>
                    </div>
                  {/if}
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
