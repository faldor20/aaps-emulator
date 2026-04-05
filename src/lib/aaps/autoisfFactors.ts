import type { AutoISFFactors } from '../types';

/**
 * Parses the autoISF_msg string produced by the AAPS algorithm and extracts
 * the individual factor values for charting.
 *
 * The message lines look like:
 *   "acce_ISF adaptation is 1.23"
 *   "bg_ISF adaptation is 1.05"
 *   "pp_ISF adaptation is 1.10"
 *   "dura_ISF adaptation is 1.15"
 *   "final ISF factor is 1.20"
 *
 * When a factor is bypassed the message line is omitted; in that case we
 * default to 1 (no effect).
 */
export function parseAutoISFFactors(msg: string): AutoISFFactors {
    const acce = extractFactor(msg, /acce_ISF adaptation is ([\d.]+)/);
    const bg = extractFactor(msg, /bg_ISF adaptation is ([\d.]+)/);
    const pp = extractFactor(msg, /pp_ISF adaptation is ([\d.]+)/);
    const dura = extractFactor(msg, /dura_ISF adaptation is ([\d.]+)/);
    const final_ = extractFactor(msg, /final ISF factor is ([\d.]+)/);

    return {
        acce_ISF: acce,
        bg_ISF: bg,
        pp_ISF: pp,
        dura_ISF: dura,
        final_ISF: final_,
    };
}

function extractFactor(msg: string, pattern: RegExp): number {
    const match = pattern.exec(msg);
    if (!match) return 1;
    const value = Number.parseFloat(match[1]);
    return Number.isFinite(value) ? value : 1;
}
