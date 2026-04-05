import { calculateCanonicalReplayIob, calculateIobArray } from '../../kmp/calcEngine';


type Inputs = {
    clock: Date | string;
    history?: any[];
    history24?: any[];
    profile: any;
    autosens?: any;
}

/**
 * History must be in reverse chronological order or it will not work
 */
export function generate(inputs:Inputs, currentIOBOnly:boolean, treatments:any=null){
    // Use != null (loose equality) to guard against both null and undefined,
    // so that a null treatments arg correctly falls through to the history path below.
    if (treatments != null && treatments.length===0){
        throw new Error("treatments is empty, that would cause the calculation to always just return 0");
    }
    if (!treatments) {
        if (inputs.history) {
            return calculateCanonicalReplayIob(inputs.clock, inputs.profile, inputs.history, inputs.autosens, currentIOBOnly);
        }
        throw new Error('generate() requires canonical history or explicit treatments; legacy JS fallback has been removed from the runtime path');
    }
    return calculateIobArray(inputs.clock, inputs.profile, treatments, currentIOBOnly);
}
