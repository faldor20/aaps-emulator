<script lang="ts">
import { parseLog} from "$lib/readaapslog";
    import { importedLog, initializeAapsState } from "$lib/mainState";
    import MainView from "$lib/mainView.svelte";
    import { onMount } from "svelte";
    import { logDB, type LogMetadata } from "$lib/indexdb";
    import StartupSettings from "$lib/startupSettings.svelte";
    import type { InsulinConfig } from "$lib/types";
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

                // Sort all files by name
                const sortedFiles = analysisFiles.sort((a, b) => a.name.localeCompare(b.name));
                
                const logs = await Promise.all(
                    sortedFiles.map(async (file) => {
                        const text = await file.text();
                        return text;
                    })
                );

                const logContents = logs.join('\n');
                const name = sortedFiles.length > 1 
                    ? `${sortedFiles[0].name} - ${sortedFiles[sortedFiles.length - 1].name}` 
                    : sortedFiles[0].name;
                const parsedData = parseLog(logContents);
                console.log("parsedData",parsedData);
                await logDB.addLog({ name, content: JSON.stringify(parsedData) });
                console.log("added log to db");
                // await refreshLogList();
              
              
                    initializeAapsState(parsedData, $state.snapshot(insulinConfig));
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
            const content = await logDB.getLogContent(name);
            initializeAapsState(JSON.parse(content), $state.snapshot(insulinConfig));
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

<div class="app">
    {#if $importedLog}
        <MainView />
    {:else}
        <div>
            <p>Please select one or more `analysis.log` files or exported zips:</p>
            <input type="file" on:change={handleFileSelect} multiple />
            <StartupSettings bind:insulinConfig />
            {#if savedLogs.length > 0}
                <div class="saved-logs">
                    <div class="saved-logs-header">
                        <h3>Previously imported logs:</h3>
                        <button 
                            class="cleanup-button" 
                            on:click={keepLatestLogs}
                            title="Keep only the 5 most recent logs">
                            Keep Latest 5
                        </button>
                    </div>
                    <ul>
                        {#each savedLogs as log}
                            <li>
                                <button on:click={() => loadSavedLog(log.name)}>
                                    {log.name}
                                </button>
                            </li>
                        {/each}
                    </ul>
                </div>
            {/if}

            <h2>Using the emulator:</h2>
            <p>1. select your `analysis.log` files or log export zips</p>
            <p> Now you're looking at the graph of your data</p>
            <br> Click any data point to show the calculation and preditions at ithat point<br>
            Drag the pink line to a point. all points after that will be emulated.<br>
            Adjust the settings in the box to see how your iob and smb would have been different if you had been using a different settings.
            <br>
            <b>Note:</b> The Emulation will stop if you have changed the target bg, isf or bg_accel_isf_weight and those values change in the original data. 
            This is becasue it's not clear what the emulation should do given you have overidden these settings when they now have different values.
        
        </div>
    {/if}
</div>

<style>
    .app {
        width: 98vw;
        height: 98vh;
    }
    :global(*) {
        box-sizing: border-box;
    }
    .saved-logs {
        margin-top: 20px;
    }
    .saved-logs ul {
        list-style: none;
        padding: 0;
    }
    .saved-logs li {
        margin: 10px 0;
    }
    .saved-logs button {
        padding: 5px 10px;
        cursor: pointer;
    }
    .saved-logs-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    .cleanup-button {
        padding: 5px 10px;
        background-color: #f0f0f0;
        border: 1px solid #ccc;
        border-radius: 4px;
        cursor: pointer;
    }

    .cleanup-button:hover {
        background-color: #e0e0e0;
    }
    StartupSettings{
        margin-top: 1em;
        max-width: 10em;
    }
</style>
