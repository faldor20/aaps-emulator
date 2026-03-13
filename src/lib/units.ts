import type { AutoISFProfile } from './types';

export const DEFAULT_BG_UNITS = 'mg/dL' as const;
export const MMOL_BG_UNITS = 'mmol/L' as const;

type BgUnits = typeof DEFAULT_BG_UNITS | typeof MMOL_BG_UNITS;

function round(value: number, digits: number): number {
    const scale = 10 ** digits;
    return Math.round(value * scale) / scale;
}

export function normalizeBgUnits(outUnits?: string): BgUnits {
    if (!outUnits) {
        return DEFAULT_BG_UNITS;
    }

    const normalized = outUnits.trim().toLowerCase();
    if (normalized === 'mmol/l' || normalized === 'mmol') {
        return MMOL_BG_UNITS;
    }

    return DEFAULT_BG_UNITS;
}

export function isMmolUnits(outUnits?: string): boolean {
    return normalizeBgUnits(outUnits) === MMOL_BG_UNITS;
}

export function isMmolProfile(profile: Pick<AutoISFProfile, 'out_units'>): boolean {
    return isMmolUnits(profile.out_units);
}

export function convertBgToDisplayUnits(value: number | undefined, outUnits?: string): number | undefined {
    if (value === undefined) {
        return undefined;
    }

    if (isMmolUnits(outUnits)) {
        return round(value / 18.018, 2);
    }

    return Math.round(value);
}
