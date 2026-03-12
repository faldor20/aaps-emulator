<script lang="ts">

    import { main_chart } from "$lib/charting";
    import Chart from "$lib/charts/Chart.svelte";
    import { init } from "echarts/core";
    import { onMount } from "svelte";
    import type { ECMouseEvent } from "$lib/charts/events";
    import type { EChartsType } from "echarts";
    import DataEditor from "$lib/dataEditor.svelte";
  
    import { overriddenStep, profileOverrideConfig, results,bolusData, is_mg_dl } from "./mainState";
  
    import * as nano from "nanostores";
    let chartOptions: any = $state({});
    let onclick: ( event: CustomEvent<ECMouseEvent>) => void;
    let myChart: EChartsType|undefined=$state(undefined);

    let showDataEditor= nano.computed([overriddenStep],
    (overriddenStep)=>overriddenStep !== undefined);
  
    onMount(async () => {
      
    });

  </script>

  
  <div class="w-full h-full min-h-[90vh] flex flex-col xl:flex-row gap-4">
    <div class="flex-1 xl:w-3/4 min-h-[60vh] xl:min-h-full bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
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
        <DataEditor profile={($overriddenStep).profile} onDataSaved={(profile)=>{
          console.log("altered profile saved",profile);
          profileOverrideConfig.set(profile);
        }} />
      </div>
    {/if}
  </div>
