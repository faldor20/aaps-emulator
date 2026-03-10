export interface AutoIsfProfileInput {
  min_bg: number;
  max_bg: number;
  target_bg: number;
  sens: number;
  max_iob: number;
  temptargetSet: boolean;
  out_units: string;
  enable_autoISF: boolean;
  enableSMB_EvenOn_OddOff_always: boolean;
  iob_threshold_percent: number;
  profile_percentage: number;
  high_temptarget_raises_sensitivity: boolean;
  low_temptarget_lowers_sensitivity: boolean;
  sensitivity_raises_target: boolean;
  resistance_lowers_target: boolean;
  exercise_mode: boolean;
  autosens_max: number;
  half_basal_exercise_target: number;
  activity_detection: boolean;
  recentSteps5Minutes: number;
  recentSteps10Minutes: number;
  recentSteps15Minutes: number;
  recentSteps30Minutes: number;
  recentSteps60Minutes: number;
  phone_moved: boolean;
  time_since_start: number;
  activity_scale_factor: number;
  inactivity_scale_factor: number;
  ignore_inactivity_overnight: boolean;
  inactivity_idle_start: number;
  inactivity_idle_end: number;
  autoISF_version: string;
  autoISF_max: number;
  autoISF_min: number;
  bgAccel_ISF_weight: number;
  bgBrake_ISF_weight: number;
  pp_ISF_weight: number;
  lower_ISFrange_weight: number;
  higher_ISFrange_weight: number;
  dura_ISF_weight: number;
  smb_delivery_ratio: number;
  smb_delivery_ratio_min: number;
  smb_delivery_ratio_max: number;
  smb_delivery_ratio_bg_range: number;
}

export interface AutoIsfGlucoseStatusInput {
  glucose: number;
  delta: number;
  short_avgdelta: number;
  long_avgdelta: number;
  dura_ISF_minutes: number;
  dura_ISF_average: number;
  parabola_fit_correlation: number;
  parabola_fit_a0: number;
  parabola_fit_a1: number;
  parabola_fit_a2: number;
  bg_acceleration: number;
}

export interface AutoIsfMealDataInput {
  carbs: number;
  mealCOB: number;
}

export interface AutoIsfOverlayInput {
  profile: AutoIsfProfileInput;
  glucose_status: AutoIsfGlucoseStatusInput;
  meal_data: AutoIsfMealDataInput;
  autosens_ratio: number;
  microBolusAllowed: boolean;
  current_iob: number;
  now_hour: number;
}

export interface AutoIsfOverlayResult {
  variable_sens: number;
  autoISF_msg: string;
  loop_wanted_smb: string;
  smb_ratio: number;
  sensitivity_ratio: number;
  activity_ratio: number;
}

export declare function computeAutoIsfOverlay(input: AutoIsfOverlayInput): AutoIsfOverlayResult;
