@file:OptIn(ExperimentalJsExport::class)

package app.aaps.calc

@JsExport
data class AutoIsfProfileInput(
    val min_bg: Double,
    val max_bg: Double,
    val target_bg: Double,
    val sens: Double,
    val max_iob: Double,
    val temptargetSet: Boolean,
    val out_units: String,
    val enable_autoISF: Boolean,
    val enableSMB_EvenOn_OddOff_always: Boolean,
    val iob_threshold_percent: Int,
    val profile_percentage: Int,
    val high_temptarget_raises_sensitivity: Boolean,
    val low_temptarget_lowers_sensitivity: Boolean,
    val sensitivity_raises_target: Boolean,
    val resistance_lowers_target: Boolean,
    val exercise_mode: Boolean,
    val autosens_max: Double,
    val half_basal_exercise_target: Double,
    val activity_detection: Boolean,
    val recentSteps5Minutes: Int,
    val recentSteps10Minutes: Int,
    val recentSteps15Minutes: Int,
    val recentSteps30Minutes: Int,
    val recentSteps60Minutes: Int,
    val phone_moved: Boolean,
    val time_since_start: Double,
    val activity_scale_factor: Double,
    val inactivity_scale_factor: Double,
    val ignore_inactivity_overnight: Boolean,
    val inactivity_idle_start: Int,
    val inactivity_idle_end: Int,
    val autoISF_version: String,
    val autoISF_max: Double,
    val autoISF_min: Double,
    val bgAccel_ISF_weight: Double,
    val bgBrake_ISF_weight: Double,
    val pp_ISF_weight: Double,
    val lower_ISFrange_weight: Double,
    val higher_ISFrange_weight: Double,
    val dura_ISF_weight: Double,
    val smb_delivery_ratio: Double,
    val smb_delivery_ratio_min: Double,
    val smb_delivery_ratio_max: Double,
    val smb_delivery_ratio_bg_range: Double
)

@JsExport
data class AutoIsfGlucoseStatusInput(
    val glucose: Double,
    val delta: Double,
    val short_avgdelta: Double,
    val long_avgdelta: Double,
    val dura_ISF_minutes: Double,
    val dura_ISF_average: Double,
    val parabola_fit_correlation: Double,
    val parabola_fit_a0: Double,
    val parabola_fit_a1: Double,
    val parabola_fit_a2: Double,
    val bg_acceleration: Double
)

@JsExport
data class AutoIsfMealDataInput(
    val carbs: Double,
    val mealCOB: Double
)

@JsExport
data class AutoIsfOverlayInput(
    val profile: AutoIsfProfileInput,
    val glucose_status: AutoIsfGlucoseStatusInput,
    val meal_data: AutoIsfMealDataInput,
    val autosens_ratio: Double,
    val microBolusAllowed: Boolean,
    val current_iob: Double,
    val now_hour: Int
)

@JsExport
data class AutoIsfOverlayResult(
    val variable_sens: Double,
    val autoISF_msg: String,
    val loop_wanted_smb: String,
    val smb_ratio: Double,
    val sensitivity_ratio: Double,
    val activity_ratio: Double
)
