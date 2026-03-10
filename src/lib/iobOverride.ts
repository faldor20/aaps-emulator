import type { IobData, IobDataValue } from './types';

export type IobDeltaValue = Pick<IobDataValue, 'iob' | 'basaliob' | 'activity'> & {
    iobWithZeroTemp?: IobDeltaValue;
};

function round(value: number, digits: number): number {
    const scale = Math.pow(10, digits);
    return Math.round(value * scale) / scale;
}

function createZeroTempSnapshot(iobEntry: IobDataValue): IobDataValue {
    return {
        iob: iobEntry.iob,
        basaliob: iobEntry.basaliob,
        bolussnooze: iobEntry.bolussnooze,
        activity: iobEntry.activity,
        lastBolusTime: iobEntry.lastBolusTime,
        time: iobEntry.time,
        lastTemp: iobEntry.lastTemp ? { ...iobEntry.lastTemp } : undefined,
    };
}

function createDeltaEntry(current?: IobDataValue, baseline?: IobDataValue): IobDeltaValue {
    const hasZeroTempBranch = current?.iobWithZeroTemp || baseline?.iobWithZeroTemp;

    return {
        iob: (current?.iob ?? 0) - (baseline?.iob ?? 0),
        basaliob: (current?.basaliob ?? 0) - (baseline?.basaliob ?? 0),
        activity: (current?.activity ?? 0) - (baseline?.activity ?? 0),
        iobWithZeroTemp: hasZeroTempBranch
            ? createDeltaEntry(current?.iobWithZeroTemp, baseline?.iobWithZeroTemp)
            : undefined,
    };
}

function applyDeltaEntry(base: IobDataValue, delta?: IobDeltaValue): IobDataValue {
    const zeroTempDelta = delta?.iobWithZeroTemp;

    return {
        ...base,
        iob: base.iob + (delta?.iob ?? 0),
        basaliob: base.basaliob + (delta?.basaliob ?? 0),
        activity: base.activity + (delta?.activity ?? 0),
        iobWithZeroTemp: base.iobWithZeroTemp
            ? applyDeltaEntry(base.iobWithZeroTemp, zeroTempDelta)
            : undefined,
    };
}

// The override path recomputes IOB from bolus-only synthetic treatments.
// For those treatments, the zero-temp branch should move in lockstep with the main IOB values.
export function mirrorIobToZeroTemp(iobData: IobData): IobData {
    return iobData.map((iobEntry) => ({
        ...iobEntry,
        iobWithZeroTemp: createZeroTempSnapshot(iobEntry),
    }));
}

export function buildIobDelta(current: IobData, baseline: IobData): IobDeltaValue[] {
    return current.map((iobEntry, index) => createDeltaEntry(iobEntry, baseline[index]));
}

export function applyIobDelta(base: IobData, delta: readonly IobDeltaValue[]): IobData {
    return base.map((iobEntry, index) => applyDeltaEntry(iobEntry, delta[index]));
}

export function calculateBgi(activity: number, sensitivity: number): number {
    return round(-activity * sensitivity * 5, 2);
}