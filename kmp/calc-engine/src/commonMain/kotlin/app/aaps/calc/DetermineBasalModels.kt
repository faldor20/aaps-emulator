@file:OptIn(ExperimentalJsExport::class)

package app.aaps.calc

import kotlin.js.ExperimentalJsExport
import kotlin.js.JsExport

@JsExport
data class DetermineBasalProfileInput(
    val max_iob: Double,
    val max_daily_basal: Double,
    val max_basal: Double,
    val min_bg: Double,
    val max_bg: Double,
    val target_bg: Double,
    val carb_ratio: Double,
    val sens: Double,
    val max_daily_safety_multiplier: Double,
    val current_basal_safety_multiplier: Double,
    val high_temptarget_raises_sensitivity: Boolean,
    val low_temptarget_lowers_sensitivity: Boolean,
    val sensitivity_raises_target: Boolean,
    val resistance_lowers_target: Boolean,
    val adv_target_adjustments: Boolean,
    val exercise_mode: Boolean,
    val half_basal_exercise_target: Double,
    val maxCOB: Int,
    val skip_neutral_temps: Boolean,
    val remainingCarbsCap: Int,
    val enableUAM: Boolean,
    val A52_risk_enable: Boolean,
    val SMBInterval: Int,
    val enableSMB_with_COB: Boolean,
    val enableSMB_with_temptarget: Boolean,
    val allowSMB_with_high_temptarget: Boolean,
    val enableSMB_always: Boolean,
    val enableSMB_after_carbs: Boolean,
    val maxSMBBasalMinutes: Int,
    val maxUAMSMBBasalMinutes: Int,
    val bolus_increment: Double,
    val carbsReqThreshold: Int,
    val current_basal: Double,
    val temptargetSet: Boolean,
    val autosens_max: Double,
    val out_units: String,
    val variable_sens: Double,
    val autoISF_version: String,
    val enable_autoISF: Boolean,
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
    val smb_delivery_ratio_bg_range: Double,
    val smb_max_range_extension: Double,
    val enableSMB_EvenOn_OddOff_always: Boolean,
    val iob_threshold_percent: Int,
    val profile_percentage: Int,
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
    val dia: Double = 9.0,
    val insulinModel: String = "rapid-acting",
    val insulinPeakTime: Int = 0,
    val useCustomPeakTime: Boolean = false
)

@JsExport
data class DetermineBasalGlucoseStatusInput(
    val glucose: Double,
    val noise: Double,
    val delta: Double,
    val short_avgdelta: Double,
    val long_avgdelta: Double,
    val date: Double,
    val dura_ISF_minutes: Double,
    val dura_ISF_average: Double,
    val parabola_fit_correlation: Double,
    val parabola_fit_a0: Double,
    val parabola_fit_a1: Double,
    val parabola_fit_a2: Double,
    val bg_acceleration: Double
)

@JsExport
data class DetermineBasalCurrentTempInput(
    val duration: Int,
    val rate: Double,
    val minutesrunning: Int,
    val temp: String = "absolute"
)

@JsExport
data class DetermineBasalIobZeroTempInput(
    val iob: Double,
    val basaliob: Double,
    val bolussnooze: Double,
    val activity: Double,
    val lastBolusTime: Double,
    val time: Double
)

@JsExport
data class DetermineBasalIobValueInput(
    val iob: Double,
    val basaliob: Double,
    val bolussnooze: Double,
    val activity: Double,
    val lastBolusTime: Double,
    val time: Double,
    val iobWithZeroTemp: DetermineBasalIobZeroTempInput? = null
)

@JsExport
data class DetermineBasalMealDataInput(
    val carbs: Double,
    val mealCOB: Double,
    val slopeFromMaxDeviation: Double,
    val slopeFromMinDeviation: Double,
    val lastBolusTime: Double,
    val lastCarbTime: Double,
    val bwFound: Boolean,
    val bwCarbs: Boolean,
    val usedMinCarbsImpact: Double = 0.0
)

@JsExport
data class DetermineBasalAutosensInput(
    val ratio: Double
)

@JsExport
data class DetermineBasalPredictions(
    var IOB: Array<Int>? = null,
    var ZT: Array<Int>? = null,
    var COB: Array<Int>? = null,
    var UAM: Array<Int>? = null
)

@JsExport
data class DetermineBasalResult(
    var algorithm: String = "AUTO_ISF",
    var temp: String = "absolute",
    var bg: Double? = null,
    var tick: String? = null,
    var eventualBG: Double? = null,
    var targetBG: Double? = null,
    var insulinReq: Double? = null,
    var carbsReq: Int? = null,
    var carbsReqWithin: Int? = null,
    var units: Double? = null,
    var deliverAt: Double? = null,
    var sensitivityRatio: Double? = null,
    var duration: Int? = null,
    var rate: Double? = null,
    var predBGs: DetermineBasalPredictions? = null,
    var COB: Double? = null,
    var IOB: Double? = null,
    var variable_sens: Double? = null,
    var reason: String = "",
    var autoISF_msg: String = "",
    var consoleLog: Array<String> = emptyArray(),
    var consoleError: Array<String> = emptyArray()
)

@JsExport
data class DetermineBasalInput(
    val profile: DetermineBasalProfileInput,
    val glucose_status: DetermineBasalGlucoseStatusInput,
    val currenttemp: DetermineBasalCurrentTempInput,
    val iob_data_array: Array<DetermineBasalIobValueInput>,
    val meal_data: DetermineBasalMealDataInput,
    val autosens_data: DetermineBasalAutosensInput,
    val microBolusAllowed: Boolean,
    val currentTime: Double,
    val currentHour: Int,
    val currentMinute: Int,
    val flatBGsDetected: Boolean
)
