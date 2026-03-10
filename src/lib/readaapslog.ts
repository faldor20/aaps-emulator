import type { AutoISFProfile, AutoSensData, BasalRate, BolusData, CurrentTemp, DetermineBasalData, GlucoseStatus, IobData, IobDataValue, MealData } from "./types";

type AnalysisDetermineBasalRecord = {
    schemaVersion: number;
    event: "aps.determine_basal";
    algorithm: string;
    timestamp: number;
    inputs: DetermineBasalData;
    result: Record<string, unknown>;
};

type AnalysisBolusRecord = {
    schemaVersion: number;
    event: "treatment.bolus";
    timestamp: number;
    bolus: BolusData;
};

type AnalysisRecord = AnalysisDetermineBasalRecord | AnalysisBolusRecord;

const ANALYSIS_SCHEMA_VERSION = 1;

export function parseLog(log: string) {
    const steps: DetermineBasalData[] = [];
    const bolusData: BolusData[] = [];

    for (const rawLine of log.split("\n")) {
        const line = rawLine.trim();
        if (line.length === 0) continue;

        const record = JSON.parse(line) as AnalysisRecord;
        if (record.schemaVersion !== ANALYSIS_SCHEMA_VERSION) {
            throw new Error(`Unsupported analysis log schema version: ${record.schemaVersion}`);
        }

        if (record.event === "aps.determine_basal") {
            steps.push(normalizeDetermineBasalData(record.inputs));
            continue;
        }

        if (record.event === "treatment.bolus") {
            bolusData.push(normalizeBolusData(record.bolus));
        }
    }

    return { steps, bolusData };
}

function normalizeDetermineBasalData(data: DetermineBasalData): DetermineBasalData {
    const currentTime = data.currentTime ?? data.glucoseStatus.date;
    return {
        glucoseStatus: normalizeGlucoseStatus(data.glucoseStatus),
        iobData: normalizeIobData(data.iobData),
        currentTemp: normalizeCurrentTemp(data.currentTemp),
        profile: normalizeProfile(data.profile),
        mealData: normalizeMealData(data.mealData),
        autosensData: normalizeAutosensData(data.autosensData),
        reservoirData: data.reservoirData,
        microBolusAllowed: data.microBolusAllowed,
        smbAlwaysAllowed: data.smbAlwaysAllowed,
        currentTime,
        flatBGsDetected: data.flatBGsDetected,
    };
}

function normalizeGlucoseStatus(glucoseStatus: GlucoseStatus): GlucoseStatus {
    return {
        glucose: glucoseStatus.glucose,
        noise: glucoseStatus.noise,
        delta: glucoseStatus.delta,
        short_avgdelta: glucoseStatus.short_avgdelta,
        long_avgdelta: glucoseStatus.long_avgdelta,
        date: glucoseStatus.date,
        dura_ISF_minutes: glucoseStatus.dura_ISF_minutes ?? 0,
        dura_ISF_average: glucoseStatus.dura_ISF_average ?? 0,
        useFSL1minuteRaw: glucoseStatus.useFSL1minuteRaw ?? false,
        parabola_fit_correlation: glucoseStatus.parabola_fit_correlation ?? 0,
        parabola_fit_minutes: glucoseStatus.parabola_fit_minutes ?? 0,
        parabola_fit_last_delta: glucoseStatus.parabola_fit_last_delta ?? 0,
        parabola_fit_next_delta: glucoseStatus.parabola_fit_next_delta ?? 0,
        parabola_fit_a0: glucoseStatus.parabola_fit_a0 ?? 0,
        parabola_fit_a1: glucoseStatus.parabola_fit_a1 ?? 0,
        parabola_fit_a2: glucoseStatus.parabola_fit_a2 ?? 0,
        bg_acceleration: glucoseStatus.bg_acceleration ?? 0,
    };
}

function normalizeIobData(iobData: IobData): IobData {
    const normalized = iobData.map(normalizeIobEntry);
    const head = normalized[0];
    return Object.assign(normalized, {
        iob: head?.iob,
        activity: head?.activity,
        lastBolusTime: head?.lastBolusTime,
        lastTemp: head?.lastTemp,
    }) as IobData;
}

function normalizeIobEntry(iobEntry: IobDataValue): IobDataValue {
    return {
        iob: iobEntry.iob,
        basaliob: iobEntry.basaliob,
        bolussnooze: iobEntry.bolussnooze,
        activity: iobEntry.activity,
        lastBolusTime: iobEntry.lastBolusTime,
        time: typeof iobEntry.time === "number" ? iobEntry.time : new Date(iobEntry.time).getTime(),
        lastTemp: iobEntry.lastTemp,
        iobWithZeroTemp: iobEntry.iobWithZeroTemp ? normalizeIobEntry(iobEntry.iobWithZeroTemp) : undefined,
    };
}

function normalizeCurrentTemp(currentTemp: CurrentTemp): CurrentTemp {
    return {
        temp: currentTemp.temp ?? "absolute",
        duration: currentTemp.duration,
        rate: currentTemp.rate,
        minutesrunning: currentTemp.minutesrunning ?? 0,
    };
}

function normalizeProfile(profile: AutoISFProfile): AutoISFProfile {
    return {
        ...profile,
        type: profile.type ?? "current",
        full_basal_exercise_target: profile.full_basal_exercise_target,
        remainingCarbsFraction: profile.remainingCarbsFraction ?? 1,
        noisyCGMTargetMultiplier: profile.noisyCGMTargetMultiplier ?? 1.1,
        maxRaw: profile.maxRaw ?? 250,
        basalprofile: profile.basalprofile?.map(normalizeBasalRate),
    };
}

function normalizeBasalRate(basalRate: BasalRate): BasalRate {
    return {
        minutes: basalRate.minutes,
        rate: basalRate.rate,
    };
}

function normalizeMealData(mealData: MealData): MealData {
    return {
        carbs: mealData.carbs,
        mealCOB: mealData.mealCOB,
        slopeFromMaxDeviation: mealData.slopeFromMaxDeviation,
        slopeFromMinDeviation: mealData.slopeFromMinDeviation,
        lastBolusTime: mealData.lastBolusTime,
        lastCarbTime: mealData.lastCarbTime,
        bwFound: mealData.bwFound ?? false,
        bwCarbs: mealData.bwCarbs ?? false,
    };
}

function normalizeAutosensData(autosensData: AutoSensData): AutoSensData {
    return { ratio: autosensData.ratio };
}

function normalizeBolusData(bolus: BolusData): BolusData {
    return {
        id: bolus.id,
        timestamp: bolus.timestamp,
        amount: bolus.amount,
        type: bolus.type,
        isBasalInsulin: bolus.isBasalInsulin,
    };
}
