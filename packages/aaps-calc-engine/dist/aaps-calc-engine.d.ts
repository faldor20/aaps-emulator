type Nullable<T> = T | null | undefined
export declare class AutoIsfProfileInput {
    constructor(min_bg: number, max_bg: number, target_bg: number, sens: number, max_iob: number, temptargetSet: boolean, out_units: string, enable_autoISF: boolean, enableSMB_EvenOn_OddOff_always: boolean, iob_threshold_percent: number, profile_percentage: number, high_temptarget_raises_sensitivity: boolean, low_temptarget_lowers_sensitivity: boolean, sensitivity_raises_target: boolean, resistance_lowers_target: boolean, exercise_mode: boolean, autosens_max: number, half_basal_exercise_target: number, activity_detection: boolean, recentSteps5Minutes: number, recentSteps10Minutes: number, recentSteps15Minutes: number, recentSteps30Minutes: number, recentSteps60Minutes: number, phone_moved: boolean, time_since_start: number, activity_scale_factor: number, inactivity_scale_factor: number, ignore_inactivity_overnight: boolean, inactivity_idle_start: number, inactivity_idle_end: number, autoISF_version: string, autoISF_max: number, autoISF_min: number, bgAccel_ISF_weight: number, bgBrake_ISF_weight: number, pp_ISF_weight: number, lower_ISFrange_weight: number, higher_ISFrange_weight: number, dura_ISF_weight: number, smb_delivery_ratio: number, smb_delivery_ratio_min: number, smb_delivery_ratio_max: number, smb_delivery_ratio_bg_range: number);
    get min_bg(): number;
    get max_bg(): number;
    get target_bg(): number;
    get sens(): number;
    get max_iob(): number;
    get temptargetSet(): boolean;
    get out_units(): string;
    get enable_autoISF(): boolean;
    get enableSMB_EvenOn_OddOff_always(): boolean;
    get iob_threshold_percent(): number;
    get profile_percentage(): number;
    get high_temptarget_raises_sensitivity(): boolean;
    get low_temptarget_lowers_sensitivity(): boolean;
    get sensitivity_raises_target(): boolean;
    get resistance_lowers_target(): boolean;
    get exercise_mode(): boolean;
    get autosens_max(): number;
    get half_basal_exercise_target(): number;
    get activity_detection(): boolean;
    get recentSteps5Minutes(): number;
    get recentSteps10Minutes(): number;
    get recentSteps15Minutes(): number;
    get recentSteps30Minutes(): number;
    get recentSteps60Minutes(): number;
    get phone_moved(): boolean;
    get time_since_start(): number;
    get activity_scale_factor(): number;
    get inactivity_scale_factor(): number;
    get ignore_inactivity_overnight(): boolean;
    get inactivity_idle_start(): number;
    get inactivity_idle_end(): number;
    get autoISF_version(): string;
    get autoISF_max(): number;
    get autoISF_min(): number;
    get bgAccel_ISF_weight(): number;
    get bgBrake_ISF_weight(): number;
    get pp_ISF_weight(): number;
    get lower_ISFrange_weight(): number;
    get higher_ISFrange_weight(): number;
    get dura_ISF_weight(): number;
    get smb_delivery_ratio(): number;
    get smb_delivery_ratio_min(): number;
    get smb_delivery_ratio_max(): number;
    get smb_delivery_ratio_bg_range(): number;
    copy(min_bg?: number, max_bg?: number, target_bg?: number, sens?: number, max_iob?: number, temptargetSet?: boolean, out_units?: string, enable_autoISF?: boolean, enableSMB_EvenOn_OddOff_always?: boolean, iob_threshold_percent?: number, profile_percentage?: number, high_temptarget_raises_sensitivity?: boolean, low_temptarget_lowers_sensitivity?: boolean, sensitivity_raises_target?: boolean, resistance_lowers_target?: boolean, exercise_mode?: boolean, autosens_max?: number, half_basal_exercise_target?: number, activity_detection?: boolean, recentSteps5Minutes?: number, recentSteps10Minutes?: number, recentSteps15Minutes?: number, recentSteps30Minutes?: number, recentSteps60Minutes?: number, phone_moved?: boolean, time_since_start?: number, activity_scale_factor?: number, inactivity_scale_factor?: number, ignore_inactivity_overnight?: boolean, inactivity_idle_start?: number, inactivity_idle_end?: number, autoISF_version?: string, autoISF_max?: number, autoISF_min?: number, bgAccel_ISF_weight?: number, bgBrake_ISF_weight?: number, pp_ISF_weight?: number, lower_ISFrange_weight?: number, higher_ISFrange_weight?: number, dura_ISF_weight?: number, smb_delivery_ratio?: number, smb_delivery_ratio_min?: number, smb_delivery_ratio_max?: number, smb_delivery_ratio_bg_range?: number): AutoIsfProfileInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class AutoIsfGlucoseStatusInput {
    constructor(glucose: number, delta: number, short_avgdelta: number, long_avgdelta: number, dura_ISF_minutes: number, dura_ISF_average: number, parabola_fit_correlation: number, parabola_fit_a0: number, parabola_fit_a1: number, parabola_fit_a2: number, bg_acceleration: number);
    get glucose(): number;
    get delta(): number;
    get short_avgdelta(): number;
    get long_avgdelta(): number;
    get dura_ISF_minutes(): number;
    get dura_ISF_average(): number;
    get parabola_fit_correlation(): number;
    get parabola_fit_a0(): number;
    get parabola_fit_a1(): number;
    get parabola_fit_a2(): number;
    get bg_acceleration(): number;
    copy(glucose?: number, delta?: number, short_avgdelta?: number, long_avgdelta?: number, dura_ISF_minutes?: number, dura_ISF_average?: number, parabola_fit_correlation?: number, parabola_fit_a0?: number, parabola_fit_a1?: number, parabola_fit_a2?: number, bg_acceleration?: number): AutoIsfGlucoseStatusInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class AutoIsfMealDataInput {
    constructor(carbs: number, mealCOB: number);
    get carbs(): number;
    get mealCOB(): number;
    copy(carbs?: number, mealCOB?: number): AutoIsfMealDataInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class AutoIsfOverlayInput {
    constructor(profile: AutoIsfProfileInput, glucose_status: AutoIsfGlucoseStatusInput, meal_data: AutoIsfMealDataInput, autosens_ratio: number, microBolusAllowed: boolean, current_iob: number, now_hour: number);
    get profile(): AutoIsfProfileInput;
    get glucose_status(): AutoIsfGlucoseStatusInput;
    get meal_data(): AutoIsfMealDataInput;
    get autosens_ratio(): number;
    get microBolusAllowed(): boolean;
    get current_iob(): number;
    get now_hour(): number;
    copy(profile?: AutoIsfProfileInput, glucose_status?: AutoIsfGlucoseStatusInput, meal_data?: AutoIsfMealDataInput, autosens_ratio?: number, microBolusAllowed?: boolean, current_iob?: number, now_hour?: number): AutoIsfOverlayInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class AutoIsfOverlayResult {
    constructor(variable_sens: number, autoISF_msg: string, loop_wanted_smb: string, smb_ratio: number, sensitivity_ratio: number, activity_ratio: number);
    get variable_sens(): number;
    get autoISF_msg(): string;
    get loop_wanted_smb(): string;
    get smb_ratio(): number;
    get sensitivity_ratio(): number;
    get activity_ratio(): number;
    copy(variable_sens?: number, autoISF_msg?: string, loop_wanted_smb?: string, smb_ratio?: number, sensitivity_ratio?: number, activity_ratio?: number): AutoIsfOverlayResult;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare function computeAutoIsfOverlay(input: AutoIsfOverlayInput): AutoIsfOverlayResult;