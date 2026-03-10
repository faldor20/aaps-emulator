import type {
    AutoISFProfile,
    BolusData,
    DetermineBasalData,
    DetermineBasalResult,
    EmulationResult,
    InsulinConfig,
    IobData,
    OverrideProfile,
    OverrideProfileConfig,
} from "./types";
import { determineBasalUseProfileUnits } from "./aaps/determineBasal";
import { atom, computed, type ReadableAtom } from "nanostores";
import { generate } from "./aaps/iob";
import { applyIobDelta, buildIobDelta, calculateBgi, mirrorIobToZeroTemp } from "./iobOverride";
import { buildReplayHistory, resolveBasalProfile, type ReplayHistoryItem } from "./replayHistory";

export const importedLog = atom<boolean>(false);
export const profileOverrideConfig = atom<OverrideProfile | undefined>(undefined);
export const overriddenStep = atom<DetermineBasalData | undefined>(undefined);
export const steps = atom<DetermineBasalData[]>([]);
export const bolusData = atom<BolusData[]>([]);
export const is_mg_dl = atom(true);
export const insulinConfig = atom<InsulinConfig>({
    dia:9,
    peak:55,
    curve:"ultra-rapid",
    useCustomPeakTime:false,
    insulinPeakTime:55
});


function generateIOB(history: ReplayHistoryItem[], currentTime: Date, profile: Record<string, unknown>, autosens: { ratio: number } | undefined) {
    const inputs = {
        clock: currentTime,
        profile,
        history,
        history24: [],
        autosens,
    };
    console.log("inputs", inputs);
    console.log("history", history);
    return generate(inputs, false, null);
}

function calculateEmulatedIOB(step: DetermineBasalData, insulinConfig: InsulinConfig, currentTime: Date, replayHistory: ReplayHistoryItem[]): IobData {
    const iobProfile = {
        ...step.profile,
        ...insulinConfig,
        basalprofile: resolveBasalProfile(step.profile),
    };

    return generateIOB(replayHistory, currentTime, iobProfile, step.autosensData);
}


export const results: ReadableAtom<EmulationResult[]> = computed([steps, overriddenStep, profileOverrideConfig], (steps, overriddenStep, profileOverrideConfig) => {
    console.log("recalculating overridden steps");
    const emulatedTreatments: ReplayHistoryItem[] = [];
    const originalTreatments: ReplayHistoryItem[] = [];

    if (overriddenStep !== undefined && profileOverrideConfig !== undefined) {
        let lastStep: DetermineBasalData | null = null;
        let shouldOverride = true;
        let firstStep=true;

        return steps.map((step) => {
            let inOverrideRange= step.currentTime >= overriddenStep.currentTime;
            if (inOverrideRange && !firstStep) {
                if (lastStep==null){ throw new Error("lastStep is null");}
                //stop overriding if any of these values change
                for (const key in profileOverrideConfig) {
                    if (profileOverrideConfig[key as keyof OverrideProfileConfig] !== undefined && lastStep?.profile[key as keyof AutoISFProfile] !== step.profile[key as keyof AutoISFProfile]) {
                        shouldOverride = false;
                        break;
                    }
                }
            }
            lastStep = step;
            if (inOverrideRange && shouldOverride) {
                firstStep=false;
               console.log("overriding step", step, "profileOverrideConfig", profileOverrideConfig);
                //We don't want to override the target bg because it's not a constant.

                const newProfile = { ...step.profile, ...profileOverrideConfig };
                // const newProfile = step.profile;
                const newStep = JSON.parse(JSON.stringify({ ...step, profile: newProfile }));
                
                if (emulatedTreatments.length > 0 || originalTreatments.length > 0) {
                    console.log("calculating emulated iob");
                    const stepTime = new Date(step.iobData[0].time);
                    const newIob = calculateEmulatedIOB(step, insulinConfig.get(), stepTime, emulatedTreatments);
                    const ogIob = calculateEmulatedIOB(step, insulinConfig.get(), stepTime, originalTreatments);
                   
                    if(ogIob[0]!= step.iobData[0]){
                        //This should keep happpening until we add basal changes into the emulation. 
                        console.log("stepIob", step.iobData[0].iob);
                        console.log("newIob", newIob[0].iob);
                        console.log("ogIob", ogIob[0].iob);
                        console.log("stepIob-10", step.iobData[10].iob);
                        console.log("newIob-10", newIob[10].iob);
                        console.log("ogIob-10", ogIob[10].iob);
                    }
                    
                    // Keep the emulator override path aligned with determine-basal by deriving
                    // both the main and zero-temp activity deltas from the recalculated IOB arrays.
                    const differenceIob = buildIobDelta(newIob, ogIob);
                    newStep.iobData = applyIobDelta(newStep.iobData, differenceIob);
                    console.log("finalIob:", newStep.iobData[0].iob, "originalIob:", step.iobData[0].iob);
                }

                const result = determineBasalUseProfileUnits(newStep);
                const og_result = determineBasalUseProfileUnits(step);

                console.log("result units", result.units ?? undefined);
                console.log("og_result units", og_result.units ?? undefined);

                // Replay the insulin decisions through the same history-based IOB pipeline used by AAPS.
                console.log("adding treatments");
                emulatedTreatments.push(...buildReplayHistory(result, new Date(step.currentTime)));
                originalTreatments.push(...buildReplayHistory(og_result, new Date(step.currentTime)));


                console.log("newStep.iobData[0].iob", newStep.iobData[0].iob);
                console.log("step.iobData[0].iob", step.iobData[0].iob);
                return {
                    og:
                        { ...og_result, currentTime: new Date(step.glucoseStatus.date), is_mg_dl: step.profile.out_units !== "mmol/L" }
                    ,
                    emulated:{
                    ...result,
                    activity: newStep.iobData[0].activity,
                    bgi: calculateBgi(newStep.iobData[0].activity, result.variable_sens),

                    currentTime: new Date(newStep.glucoseStatus.date),
                    is_mg_dl: newStep.profile.out_units !== "mmol/L"
                }};
            }
            const result = determineBasalUseProfileUnits(step);
            return {og:{ ...result, currentTime: new Date(step.glucoseStatus.date), is_mg_dl: step.profile.out_units !== "mmol/L" },
                emulated:undefined};



            ;
        });
    } else {
        return steps.map((step) => {
            
            const result = determineBasalUseProfileUnits(step);
            return {og:{ ...result, currentTime: new Date(step.glucoseStatus.date), is_mg_dl: step.profile.out_units !== "mmol/L" },
                emulated:undefined};
        });
    }
});




export function initializeAapsState({steps:logSteps,bolusData:logBolusData}:{steps:DetermineBasalData[],bolusData:BolusData[]}, insulinConf:InsulinConfig) {

    importedLog.set(true);
    steps.set(logSteps);
    bolusData.set(logBolusData);
    is_mg_dl.set(logSteps[0]?.profile.out_units !== "mmol/L");
    insulinConfig.set(insulinConf);
}