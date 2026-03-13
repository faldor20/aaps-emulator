type Nullable<T> = T | null | undefined
export declare class DetermineBasalProfileInput {
    constructor(max_iob: number, max_daily_basal: number, max_basal: number, min_bg: number, max_bg: number, target_bg: number, carb_ratio: number, sens: number, max_daily_safety_multiplier: number, current_basal_safety_multiplier: number, high_temptarget_raises_sensitivity: boolean, low_temptarget_lowers_sensitivity: boolean, sensitivity_raises_target: boolean, resistance_lowers_target: boolean, adv_target_adjustments: boolean, exercise_mode: boolean, half_basal_exercise_target: number, maxCOB: number, skip_neutral_temps: boolean, remainingCarbsCap: number, enableUAM: boolean, A52_risk_enable: boolean, SMBInterval: number, enableSMB_with_COB: boolean, enableSMB_with_temptarget: boolean, allowSMB_with_high_temptarget: boolean, enableSMB_always: boolean, enableSMB_after_carbs: boolean, maxSMBBasalMinutes: number, maxUAMSMBBasalMinutes: number, bolus_increment: number, carbsReqThreshold: number, current_basal: number, temptargetSet: boolean, autosens_max: number, out_units: string, variable_sens: number, autoISF_version: string, enable_autoISF: boolean, autoISF_max: number, autoISF_min: number, bgAccel_ISF_weight: number, bgBrake_ISF_weight: number, pp_ISF_weight: number, lower_ISFrange_weight: number, higher_ISFrange_weight: number, dura_ISF_weight: number, smb_delivery_ratio: number, smb_delivery_ratio_min: number, smb_delivery_ratio_max: number, smb_delivery_ratio_bg_range: number, smb_max_range_extension: number, enableSMB_EvenOn_OddOff_always: boolean, iob_threshold_percent: number, profile_percentage: number, activity_detection: boolean, recentSteps5Minutes: number, recentSteps10Minutes: number, recentSteps15Minutes: number, recentSteps30Minutes: number, recentSteps60Minutes: number, phone_moved: boolean, time_since_start: number, activity_scale_factor: number, inactivity_scale_factor: number, ignore_inactivity_overnight: boolean, inactivity_idle_start: number, inactivity_idle_end: number, dia?: number, insulinModel?: string, insulinPeakTime?: number, useCustomPeakTime?: boolean);
    get max_iob(): number;
    get max_daily_basal(): number;
    get max_basal(): number;
    get min_bg(): number;
    get max_bg(): number;
    get target_bg(): number;
    get carb_ratio(): number;
    get sens(): number;
    get max_daily_safety_multiplier(): number;
    get current_basal_safety_multiplier(): number;
    get high_temptarget_raises_sensitivity(): boolean;
    get low_temptarget_lowers_sensitivity(): boolean;
    get sensitivity_raises_target(): boolean;
    get resistance_lowers_target(): boolean;
    get adv_target_adjustments(): boolean;
    get exercise_mode(): boolean;
    get half_basal_exercise_target(): number;
    get maxCOB(): number;
    get skip_neutral_temps(): boolean;
    get remainingCarbsCap(): number;
    get enableUAM(): boolean;
    get A52_risk_enable(): boolean;
    get SMBInterval(): number;
    get enableSMB_with_COB(): boolean;
    get enableSMB_with_temptarget(): boolean;
    get allowSMB_with_high_temptarget(): boolean;
    get enableSMB_always(): boolean;
    get enableSMB_after_carbs(): boolean;
    get maxSMBBasalMinutes(): number;
    get maxUAMSMBBasalMinutes(): number;
    get bolus_increment(): number;
    get carbsReqThreshold(): number;
    get current_basal(): number;
    get temptargetSet(): boolean;
    get autosens_max(): number;
    get out_units(): string;
    get variable_sens(): number;
    get autoISF_version(): string;
    get enable_autoISF(): boolean;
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
    get smb_max_range_extension(): number;
    get enableSMB_EvenOn_OddOff_always(): boolean;
    get iob_threshold_percent(): number;
    get profile_percentage(): number;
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
    get dia(): number;
    get insulinModel(): string;
    get insulinPeakTime(): number;
    get useCustomPeakTime(): boolean;
    copy(max_iob?: number, max_daily_basal?: number, max_basal?: number, min_bg?: number, max_bg?: number, target_bg?: number, carb_ratio?: number, sens?: number, max_daily_safety_multiplier?: number, current_basal_safety_multiplier?: number, high_temptarget_raises_sensitivity?: boolean, low_temptarget_lowers_sensitivity?: boolean, sensitivity_raises_target?: boolean, resistance_lowers_target?: boolean, adv_target_adjustments?: boolean, exercise_mode?: boolean, half_basal_exercise_target?: number, maxCOB?: number, skip_neutral_temps?: boolean, remainingCarbsCap?: number, enableUAM?: boolean, A52_risk_enable?: boolean, SMBInterval?: number, enableSMB_with_COB?: boolean, enableSMB_with_temptarget?: boolean, allowSMB_with_high_temptarget?: boolean, enableSMB_always?: boolean, enableSMB_after_carbs?: boolean, maxSMBBasalMinutes?: number, maxUAMSMBBasalMinutes?: number, bolus_increment?: number, carbsReqThreshold?: number, current_basal?: number, temptargetSet?: boolean, autosens_max?: number, out_units?: string, variable_sens?: number, autoISF_version?: string, enable_autoISF?: boolean, autoISF_max?: number, autoISF_min?: number, bgAccel_ISF_weight?: number, bgBrake_ISF_weight?: number, pp_ISF_weight?: number, lower_ISFrange_weight?: number, higher_ISFrange_weight?: number, dura_ISF_weight?: number, smb_delivery_ratio?: number, smb_delivery_ratio_min?: number, smb_delivery_ratio_max?: number, smb_delivery_ratio_bg_range?: number, smb_max_range_extension?: number, enableSMB_EvenOn_OddOff_always?: boolean, iob_threshold_percent?: number, profile_percentage?: number, activity_detection?: boolean, recentSteps5Minutes?: number, recentSteps10Minutes?: number, recentSteps15Minutes?: number, recentSteps30Minutes?: number, recentSteps60Minutes?: number, phone_moved?: boolean, time_since_start?: number, activity_scale_factor?: number, inactivity_scale_factor?: number, ignore_inactivity_overnight?: boolean, inactivity_idle_start?: number, inactivity_idle_end?: number, dia?: number, insulinModel?: string, insulinPeakTime?: number, useCustomPeakTime?: boolean): DetermineBasalProfileInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalGlucoseStatusInput {
    constructor(glucose: number, noise: number, delta: number, short_avgdelta: number, long_avgdelta: number, date: number, dura_ISF_minutes: number, dura_ISF_average: number, parabola_fit_correlation: number, parabola_fit_a0: number, parabola_fit_a1: number, parabola_fit_a2: number, bg_acceleration: number);
    get glucose(): number;
    get noise(): number;
    get delta(): number;
    get short_avgdelta(): number;
    get long_avgdelta(): number;
    get date(): number;
    get dura_ISF_minutes(): number;
    get dura_ISF_average(): number;
    get parabola_fit_correlation(): number;
    get parabola_fit_a0(): number;
    get parabola_fit_a1(): number;
    get parabola_fit_a2(): number;
    get bg_acceleration(): number;
    copy(glucose?: number, noise?: number, delta?: number, short_avgdelta?: number, long_avgdelta?: number, date?: number, dura_ISF_minutes?: number, dura_ISF_average?: number, parabola_fit_correlation?: number, parabola_fit_a0?: number, parabola_fit_a1?: number, parabola_fit_a2?: number, bg_acceleration?: number): DetermineBasalGlucoseStatusInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalCurrentTempInput {
    constructor(duration: number, rate: number, minutesrunning: number, temp?: string);
    get duration(): number;
    get rate(): number;
    get minutesrunning(): number;
    get temp(): string;
    copy(duration?: number, rate?: number, minutesrunning?: number, temp?: string): DetermineBasalCurrentTempInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalIobZeroTempInput {
    constructor(iob: number, basaliob: number, bolussnooze: number, activity: number, lastBolusTime: number, time: number);
    get iob(): number;
    get basaliob(): number;
    get bolussnooze(): number;
    get activity(): number;
    get lastBolusTime(): number;
    get time(): number;
    copy(iob?: number, basaliob?: number, bolussnooze?: number, activity?: number, lastBolusTime?: number, time?: number): DetermineBasalIobZeroTempInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalIobValueInput {
    constructor(iob: number, basaliob: number, bolussnooze: number, activity: number, lastBolusTime: number, time: number, iobWithZeroTemp?: Nullable<DetermineBasalIobZeroTempInput>);
    get iob(): number;
    get basaliob(): number;
    get bolussnooze(): number;
    get activity(): number;
    get lastBolusTime(): number;
    get time(): number;
    get iobWithZeroTemp(): Nullable<DetermineBasalIobZeroTempInput>;
    copy(iob?: number, basaliob?: number, bolussnooze?: number, activity?: number, lastBolusTime?: number, time?: number, iobWithZeroTemp?: Nullable<DetermineBasalIobZeroTempInput>): DetermineBasalIobValueInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalMealDataInput {
    constructor(carbs: number, mealCOB: number, slopeFromMaxDeviation: number, slopeFromMinDeviation: number, lastBolusTime: number, lastCarbTime: number, bwFound: boolean, bwCarbs: boolean, usedMinCarbsImpact?: number);
    get carbs(): number;
    get mealCOB(): number;
    get slopeFromMaxDeviation(): number;
    get slopeFromMinDeviation(): number;
    get lastBolusTime(): number;
    get lastCarbTime(): number;
    get bwFound(): boolean;
    get bwCarbs(): boolean;
    get usedMinCarbsImpact(): number;
    copy(carbs?: number, mealCOB?: number, slopeFromMaxDeviation?: number, slopeFromMinDeviation?: number, lastBolusTime?: number, lastCarbTime?: number, bwFound?: boolean, bwCarbs?: boolean, usedMinCarbsImpact?: number): DetermineBasalMealDataInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalAutosensInput {
    constructor(ratio: number);
    get ratio(): number;
    copy(ratio?: number): DetermineBasalAutosensInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalPredictions {
    constructor(IOB?: Nullable<Array<number>>, ZT?: Nullable<Array<number>>, COB?: Nullable<Array<number>>, UAM?: Nullable<Array<number>>);
    get IOB(): Nullable<Array<number>>;
    set IOB(value: Nullable<Array<number>>);
    get ZT(): Nullable<Array<number>>;
    set ZT(value: Nullable<Array<number>>);
    get COB(): Nullable<Array<number>>;
    set COB(value: Nullable<Array<number>>);
    get UAM(): Nullable<Array<number>>;
    set UAM(value: Nullable<Array<number>>);
    copy(IOB?: Nullable<Array<number>>, ZT?: Nullable<Array<number>>, COB?: Nullable<Array<number>>, UAM?: Nullable<Array<number>>): DetermineBasalPredictions;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalResult {
    constructor(algorithm?: string, temp?: string, bg?: Nullable<number>, tick?: Nullable<string>, eventualBG?: Nullable<number>, targetBG?: Nullable<number>, insulinReq?: Nullable<number>, carbsReq?: Nullable<number>, carbsReqWithin?: Nullable<number>, units?: Nullable<number>, deliverAt?: Nullable<number>, sensitivityRatio?: Nullable<number>, duration?: Nullable<number>, rate?: Nullable<number>, predBGs?: Nullable<DetermineBasalPredictions>, COB?: Nullable<number>, IOB?: Nullable<number>, variable_sens?: Nullable<number>, reason?: string, autoISF_msg?: string, consoleLog?: Array<string>, consoleError?: Array<string>);
    get algorithm(): string;
    set algorithm(value: string);
    get temp(): string;
    set temp(value: string);
    get bg(): Nullable<number>;
    set bg(value: Nullable<number>);
    get tick(): Nullable<string>;
    set tick(value: Nullable<string>);
    get eventualBG(): Nullable<number>;
    set eventualBG(value: Nullable<number>);
    get targetBG(): Nullable<number>;
    set targetBG(value: Nullable<number>);
    get insulinReq(): Nullable<number>;
    set insulinReq(value: Nullable<number>);
    get carbsReq(): Nullable<number>;
    set carbsReq(value: Nullable<number>);
    get carbsReqWithin(): Nullable<number>;
    set carbsReqWithin(value: Nullable<number>);
    get units(): Nullable<number>;
    set units(value: Nullable<number>);
    get deliverAt(): Nullable<number>;
    set deliverAt(value: Nullable<number>);
    get sensitivityRatio(): Nullable<number>;
    set sensitivityRatio(value: Nullable<number>);
    get duration(): Nullable<number>;
    set duration(value: Nullable<number>);
    get rate(): Nullable<number>;
    set rate(value: Nullable<number>);
    get predBGs(): Nullable<DetermineBasalPredictions>;
    set predBGs(value: Nullable<DetermineBasalPredictions>);
    get COB(): Nullable<number>;
    set COB(value: Nullable<number>);
    get IOB(): Nullable<number>;
    set IOB(value: Nullable<number>);
    get variable_sens(): Nullable<number>;
    set variable_sens(value: Nullable<number>);
    get reason(): string;
    set reason(value: string);
    get autoISF_msg(): string;
    set autoISF_msg(value: string);
    get consoleLog(): Array<string>;
    set consoleLog(value: Array<string>);
    get consoleError(): Array<string>;
    set consoleError(value: Array<string>);
    copy(algorithm?: string, temp?: string, bg?: Nullable<number>, tick?: Nullable<string>, eventualBG?: Nullable<number>, targetBG?: Nullable<number>, insulinReq?: Nullable<number>, carbsReq?: Nullable<number>, carbsReqWithin?: Nullable<number>, units?: Nullable<number>, deliverAt?: Nullable<number>, sensitivityRatio?: Nullable<number>, duration?: Nullable<number>, rate?: Nullable<number>, predBGs?: Nullable<DetermineBasalPredictions>, COB?: Nullable<number>, IOB?: Nullable<number>, variable_sens?: Nullable<number>, reason?: string, autoISF_msg?: string, consoleLog?: Array<string>, consoleError?: Array<string>): DetermineBasalResult;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class DetermineBasalInput {
    constructor(profile: DetermineBasalProfileInput, glucose_status: DetermineBasalGlucoseStatusInput, currenttemp: DetermineBasalCurrentTempInput, iob_data_array: Array<DetermineBasalIobValueInput>, meal_data: DetermineBasalMealDataInput, autosens_data: DetermineBasalAutosensInput, microBolusAllowed: boolean, currentTime: number, currentHour: number, currentMinute: number, flatBGsDetected: boolean);
    get profile(): DetermineBasalProfileInput;
    get glucose_status(): DetermineBasalGlucoseStatusInput;
    get currenttemp(): DetermineBasalCurrentTempInput;
    get iob_data_array(): Array<DetermineBasalIobValueInput>;
    get meal_data(): DetermineBasalMealDataInput;
    get autosens_data(): DetermineBasalAutosensInput;
    get microBolusAllowed(): boolean;
    get currentTime(): number;
    get currentHour(): number;
    get currentMinute(): number;
    get flatBGsDetected(): boolean;
    copy(profile?: DetermineBasalProfileInput, glucose_status?: DetermineBasalGlucoseStatusInput, currenttemp?: DetermineBasalCurrentTempInput, iob_data_array?: Array<DetermineBasalIobValueInput>, meal_data?: DetermineBasalMealDataInput, autosens_data?: DetermineBasalAutosensInput, microBolusAllowed?: boolean, currentTime?: number, currentHour?: number, currentMinute?: number, flatBGsDetected?: boolean): DetermineBasalInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class BasalProfileEntry {
    constructor(minutes: number, rate: number);
    get minutes(): number;
    get rate(): number;
    copy(minutes?: number, rate?: number): BasalProfileEntry;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class IobProfile {
    constructor(dia: number, basalProfile: Array<BasalProfileEntry>, insulinModel?: string, insulinPeakTime?: number, useCustomPeakTime?: boolean, timezoneOffsetMinutes?: number, targetBg?: number, outUnits?: string, autosensMax?: number, highTempTargetRaisesSensitivity?: boolean, lowTempTargetLowersSensitivity?: boolean);
    get dia(): number;
    get basalProfile(): Array<BasalProfileEntry>;
    get insulinModel(): string;
    get insulinPeakTime(): number;
    get useCustomPeakTime(): boolean;
    get timezoneOffsetMinutes(): number;
    get targetBg(): number;
    get outUnits(): string;
    get autosensMax(): number;
    get highTempTargetRaisesSensitivity(): boolean;
    get lowTempTargetLowersSensitivity(): boolean;
    copy(dia?: number, basalProfile?: Array<BasalProfileEntry>, insulinModel?: string, insulinPeakTime?: number, useCustomPeakTime?: boolean, timezoneOffsetMinutes?: number, targetBg?: number, outUnits?: string, autosensMax?: number, highTempTargetRaisesSensitivity?: boolean, lowTempTargetLowersSensitivity?: boolean): IobProfile;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class IobBolus {
    constructor(timestamp: number, amount: number, type?: string, isValid?: boolean, isBasalInsulin?: boolean);
    get timestamp(): number;
    get amount(): number;
    get type(): string;
    get isValid(): boolean;
    get isBasalInsulin(): boolean;
    copy(timestamp?: number, amount?: number, type?: string, isValid?: boolean, isBasalInsulin?: boolean): IobBolus;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class IobTempBasal {
    constructor(timestamp: number, duration: number, rate: number, isAbsolute: boolean, type?: string, isValid?: boolean);
    get timestamp(): number;
    get duration(): number;
    get rate(): number;
    get isAbsolute(): boolean;
    get type(): string;
    get isValid(): boolean;
    copy(timestamp?: number, duration?: number, rate?: number, isAbsolute?: boolean, type?: string, isValid?: boolean): IobTempBasal;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class IobExtendedBolus {
    constructor(timestamp: number, duration: number, amount: number, isValid?: boolean, isEmulatingTempBasal?: boolean);
    get timestamp(): number;
    get duration(): number;
    get amount(): number;
    get isValid(): boolean;
    get isEmulatingTempBasal(): boolean;
    copy(timestamp?: number, duration?: number, amount?: number, isValid?: boolean, isEmulatingTempBasal?: boolean): IobExtendedBolus;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class IobAutosens {
    constructor(ratio?: number);
    get ratio(): number;
    copy(ratio?: number): IobAutosens;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class IobResult {
    constructor(time: number, iob?: number, activity?: number, bolussnooze?: number, basaliob?: number, netbasalinsulin?: number, hightempinsulin?: number, lastBolusTime?: number, iobWithZeroTemp?: Nullable<IobResult>, netInsulin?: number, extendedBolusInsulin?: number);
    get time(): number;
    get iob(): number;
    get activity(): number;
    get bolussnooze(): number;
    get basaliob(): number;
    get netbasalinsulin(): number;
    get hightempinsulin(): number;
    get lastBolusTime(): number;
    get iobWithZeroTemp(): Nullable<IobResult>;
    get netInsulin(): number;
    get extendedBolusInsulin(): number;
    copy(time?: number, iob?: number, activity?: number, bolussnooze?: number, basaliob?: number, netbasalinsulin?: number, hightempinsulin?: number, lastBolusTime?: number, iobWithZeroTemp?: Nullable<IobResult>, netInsulin?: number, extendedBolusInsulin?: number): IobResult;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class IobInput {
    constructor(now: number, profile: IobProfile, boluses?: Array<IobBolus>, tempBasals?: Array<IobTempBasal>, extendedBoluses?: Array<IobExtendedBolus>, autosens?: Nullable<IobAutosens>, exerciseMode?: boolean, halfBasalExerciseTarget?: number, isTempTarget?: boolean, pumpFakingTempsByExtendedBoluses?: boolean, bolusSnoozeDivisor?: number, includeZeroTemp?: boolean);
    get now(): number;
    get profile(): IobProfile;
    get boluses(): Array<IobBolus>;
    get tempBasals(): Array<IobTempBasal>;
    get extendedBoluses(): Array<IobExtendedBolus>;
    get autosens(): Nullable<IobAutosens>;
    get exerciseMode(): boolean;
    get halfBasalExerciseTarget(): number;
    get isTempTarget(): boolean;
    get pumpFakingTempsByExtendedBoluses(): boolean;
    get bolusSnoozeDivisor(): number;
    get includeZeroTemp(): boolean;
    copy(now?: number, profile?: IobProfile, boluses?: Array<IobBolus>, tempBasals?: Array<IobTempBasal>, extendedBoluses?: Array<IobExtendedBolus>, autosens?: Nullable<IobAutosens>, exerciseMode?: boolean, halfBasalExerciseTarget?: number, isTempTarget?: boolean, pumpFakingTempsByExtendedBoluses?: boolean, bolusSnoozeDivisor?: number, includeZeroTemp?: boolean): IobInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
export declare class IobArrayInput {
    constructor(now: number, profile: IobProfile, boluses?: Array<IobBolus>, tempBasals?: Array<IobTempBasal>, extendedBoluses?: Array<IobExtendedBolus>, autosens?: Nullable<IobAutosens>, exerciseMode?: boolean, halfBasalExerciseTarget?: number, isTempTarget?: boolean, pumpFakingTempsByExtendedBoluses?: boolean, bolusSnoozeDivisor?: number, includeZeroTemp?: boolean, startTime?: number, horizonMinutes?: number, stepMinutes?: number);
    get now(): number;
    get profile(): IobProfile;
    get boluses(): Array<IobBolus>;
    get tempBasals(): Array<IobTempBasal>;
    get extendedBoluses(): Array<IobExtendedBolus>;
    get autosens(): Nullable<IobAutosens>;
    get exerciseMode(): boolean;
    get halfBasalExerciseTarget(): number;
    get isTempTarget(): boolean;
    get pumpFakingTempsByExtendedBoluses(): boolean;
    get bolusSnoozeDivisor(): number;
    get includeZeroTemp(): boolean;
    get startTime(): number;
    get horizonMinutes(): number;
    get stepMinutes(): number;
    copy(now?: number, profile?: IobProfile, boluses?: Array<IobBolus>, tempBasals?: Array<IobTempBasal>, extendedBoluses?: Array<IobExtendedBolus>, autosens?: Nullable<IobAutosens>, exerciseMode?: boolean, halfBasalExerciseTarget?: number, isTempTarget?: boolean, pumpFakingTempsByExtendedBoluses?: boolean, bolusSnoozeDivisor?: number, includeZeroTemp?: boolean, startTime?: number, horizonMinutes?: number, stepMinutes?: number): IobArrayInput;
    toString(): string;
    hashCode(): number;
    equals(other: Nullable<any>): boolean;
}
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
export declare function computeDetermineBasal(input: DetermineBasalInput): DetermineBasalResult;
export declare function calculateIob(input: IobInput): IobResult;
export declare function calculateIobArray(input: IobArrayInput): Array<IobResult>;