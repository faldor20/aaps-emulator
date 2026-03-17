<script lang="ts">
    import { createImportedAnalysisSources, joinImportedAnalysisSources, parseAnalysisImport } from "$lib/analysisImport";
    import { rehydrateParsedLog } from "$lib/readaapslog";
    import { importedLog, initializeAapsState } from "$lib/mainState";
    import MainView from "$lib/mainView.svelte";
    import { onMount } from "svelte";
    import { logDB, type LogMetadata } from "$lib/indexdb";
    import StartupSettings from "$lib/startupSettings.svelte";
    import type { InsulinConfig, ParsedAnalysisLog } from "$lib/types";
    import { insulinConfigDB } from "$lib/indexDB/indexDB";
    let savedLogs: LogMetadata[] = $state([]);
    let insulinConfig = $state<InsulinConfig>({
        dia:9,
        peak:55,
        curve:"ultra-rapid",
        useCustomPeakTime:false,
        insulinPeakTime:55
    });
 
    const refreshLogList = async () => {
        savedLogs = (await logDB.getAllLogNames()).toReversed();
    };

    onMount(async () => {
      
        await logDB.initialize();
        await refreshLogList();
    });

    const handleFileSelect = async (event: Event) => {
        const files = (event.target as HTMLInputElement).files;
        if (files && files.length > 0) {
            try {
                // Convert FileList to array and sort
                const fileArray = Array.from(files);
                let allFiles: File[] = [];
                
                // Process each file, handling zips separately
                for (const file of fileArray) {
                    if (file.name.endsWith('.zip')) {
                        // Handle zip files
                        const zipFiles = await extractZipFiles(file);
                        allFiles.push(...zipFiles);
                    } else {
                        allFiles.push(file);
                    }
                }
                
                const analysisFiles = allFiles.filter((file) => file.name.toLowerCase().includes('analysis'));
                if (analysisFiles.length === 0) {
                    throw new Error('No analysis log files found. Please select `analysis.log` files or exports containing them.');
                }

                const sortedFiles = analysisFiles.sort((a, b) => a.name.localeCompare(b.name));
                const sources = await createImportedAnalysisSources(sortedFiles);
                const logContents = joinImportedAnalysisSources(sources);
                const name = sortedFiles.length > 1 
                    ? `${sortedFiles[0].name} - ${sortedFiles[sortedFiles.length - 1].name}` 
                    : sortedFiles[0].name;
                const parsedData = parseAnalysisImport(sources);
                console.log("parsedData",parsedData);
                await logDB.addParsedLog(name, JSON.stringify(parsedData), sources);
                console.log("added log to db");
                // await refreshLogList();
              
              
                    initializeAapsState(parsedData, $state.snapshot(insulinConfig), logContents);
                } catch(e) {
                    console.error("Error initializing state", e);
                }
            }
        }
    

    // Add this helper function to handle zip extraction
    async function extractZipFiles(zipFile: File): Promise<File[]> {
        const JSZip = (await import('jszip')).default;
        const zip = new JSZip();
        const contents = await zip.loadAsync(zipFile);
        const files: File[] = [];

        for (const [filename, file] of Object.entries(contents.files)) {
            if (!file.dir) {
                const content = await file.async('blob');
                files.push(new File([content], filename));
            }
        }

        return files;
    }

    const loadSavedLog = async (name: string) => {
        try {
            const log = await logDB.getLoadedLog(name);
            const sources = log.sources;
            const parsedData: ParsedAnalysisLog = sources?.length
                ? parseAnalysisImport(sources)
                : rehydrateParsedLog(JSON.parse(log.content) as ParsedAnalysisLog);
            const rawContent = log.rawContent ?? (sources?.length ? joinImportedAnalysisSources(sources) : undefined);
            initializeAapsState(parsedData, $state.snapshot(insulinConfig), rawContent);
        } catch (error) {
            console.error('Error loading log:', error);
            // Handle error appropriately
        }
    };

    const keepLatestLogs = async () => {
        await logDB.keepOnlyLatest(5);
        await refreshLogList();
    };
</script>

<div class="w-full h-full min-h-screen bg-slate-50 flex flex-col items-center">
    {#if $importedLog}
        <div class="w-full h-full flex-grow p-4 md:p-6">
            <MainView />
        </div>
    {:else}
        <div class="max-w-4xl w-full mx-auto px-4 py-12 flex flex-col gap-8">
            <!-- Header section -->
            <div class="text-center">
                <h1 class="text-3xl font-bold text-slate-800 mb-3">AAPS Emulator</h1>
                <p class="text-slate-600 text-lg">Select one or more <code class="bg-slate-200 px-1.5 py-0.5 rounded text-sm text-slate-700">analysis.log</code> files or exported zips to begin.</p>
            </div>

            <!-- Upload Zone -->
            <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 flex flex-col items-center justify-center gap-6">
                <label class="w-full max-w-md flex flex-col items-center px-4 py-8 bg-slate-50 text-blue-500 rounded-xl tracking-wide uppercase border border-blue-500 border-dashed cursor-pointer hover:bg-blue-50 hover:text-blue-600 transition-colors">
                    <svg class="w-8 h-8 mb-2" fill="currentColor" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                        <path d="M16.88 9.1A4 4 0 0 1 16 17H5a5 5 0 0 1-1-9.9V7a3 3 0 0 1 4.52-2.59A4.98 4.98 0 0 1 17 8c0 .38-.04.74-.12 1.1zM11 11h3l-4-4-4 4h3v3h2v-3z" />
                    </svg>
                    <span class="text-base font-semibold leading-normal">Select Files</span>
                    <input type="file" class="hidden" on:change={handleFileSelect} multiple />
                </label>
                
                <div class="w-full max-w-sm">
                    <StartupSettings bind:insulinConfig />
                </div>
            </div>

            {#if savedLogs.length > 0}
                <div class="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 overflow-hidden">
                    <div class="flex justify-between items-center mb-4 pb-4 border-b border-slate-100">
                        <h3 class="text-lg font-semibold text-slate-800">Previously imported logs</h3>
                        <button 
                            class="px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-slate-300"
                            on:click={keepLatestLogs}
                            title="Keep only the 5 most recent logs">
                            Keep Latest 5
                        </button>
                    </div>
                    <ul class="flex flex-col gap-2">
                        {#each savedLogs as log}
                            <li>
                                <button 
                                    class="w-full text-left px-4 py-3 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-100 hover:border-blue-200 text-slate-700 hover:text-blue-700 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500"
                                    on:click={() => loadSavedLog(log.name)}>
                                    <span class="font-medium truncate block">{log.name}</span>
                                </button>
                            </li>
                        {/each}
                    </ul>
                </div>
            {/if}

            <!-- Instructions -->
            <div class="bg-blue-50 rounded-2xl p-6 border border-blue-100 text-blue-900">
                <h2 class="text-xl font-bold mb-4 flex items-center gap-2">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" class="w-5 h-5">
                      <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a.75.75 0 000 1.5h.253a.25.25 0 01.244.304l-.459 2.066A1.75 1.75 0 0010.747 15H11a.75.75 0 000-1.5h-.253a.25.25 0 01-.244-.304l.459-2.066A1.75 1.75 0 009.253 9H9z" clip-rule="evenodd" />
                    </svg>
                    Using the emulator
                </h2>
                <ul class="space-y-3 list-disc list-inside text-blue-800">
                    <li>Select your <code class="bg-blue-100/50 px-1 py-0.5 rounded text-sm">analysis.log</code> files or log export zips.</li>
                    <li>You'll then see a graph of your data.</li>
                    <li>Click any data point to show the calculation and predictions at that point.</li>
                    <li>Drag the pink line to a point; all points after that will be emulated.</li>
                    <li>Adjust the settings in the box to see how your IOB and SMB would have differed with alternate settings.</li>
                </ul>
                <div class="mt-4 p-4 bg-yellow-50 rounded-lg border border-yellow-200 text-yellow-800 text-sm">
                    <strong class="font-semibold text-yellow-900">Note:</strong> The emulation will stop if you have changed the target BG, ISF, or <code class="text-xs font-mono">bg_accel_isf_weight</code> and those values change in the original data. This is because it's not clear what the emulation should do when your overrides conflict with differing baseline values.
                </div>
            </div>
        </div>
    {/if}
</div>
