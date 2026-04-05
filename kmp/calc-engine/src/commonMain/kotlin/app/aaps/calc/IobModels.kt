@file:OptIn(ExperimentalJsExport::class)

package app.aaps.calc

import kotlin.js.ExperimentalJsExport
import kotlin.js.JsExport

@JsExport
data class BasalProfileEntry(
    val minutes: Int,
    val rate: Double
)

@JsExport
data class IobProfile(
    val dia: Double,
    val basalProfile: Array<BasalProfileEntry>,
    val insulinModel: String = "rapid-acting",
    val insulinPeakTime: Int = 0,
    val useCustomPeakTime: Boolean = false,
    val timezoneOffsetMinutes: Int = 0,
    val targetBg: Double = 100.0,
    val outUnits: String = "mg/dL",
    val autosensMax: Double = 1.2,
    val highTempTargetRaisesSensitivity: Boolean = false,
    val lowTempTargetLowersSensitivity: Boolean = false
)

@JsExport
data class IobBolus(
    val timestamp: Double,
    val amount: Double,
    val type: String = "NORMAL",
    val isValid: Boolean = true,
    val isBasalInsulin: Boolean = false
)

@JsExport
data class IobTempBasal(
    val timestamp: Double,
    val duration: Double,
    val rate: Double,
    val isAbsolute: Boolean,
    val type: String = "NORMAL",
    val isValid: Boolean = true
)

@JsExport
data class IobExtendedBolus(
    val timestamp: Double,
    val duration: Double,
    val amount: Double,
    val isValid: Boolean = true,
    val isEmulatingTempBasal: Boolean = false
)

@JsExport
data class IobAutosens(
    val ratio: Double = 1.0
)

@JsExport
data class IobResult(
    val time: Double,
    val iob: Double = 0.0,
    val activity: Double = 0.0,
    val bolussnooze: Double = 0.0,
    val basaliob: Double = 0.0,
    val netbasalinsulin: Double = 0.0,
    val hightempinsulin: Double = 0.0,
    val lastBolusTime: Double = 0.0,
    val iobWithZeroTemp: IobResult? = null,
    val netInsulin: Double = 0.0,
    val extendedBolusInsulin: Double = 0.0
)

@JsExport
data class IobInput(
    val now: Double,
    val profile: IobProfile,
    val boluses: Array<IobBolus> = emptyArray(),
    val tempBasals: Array<IobTempBasal> = emptyArray(),
    val extendedBoluses: Array<IobExtendedBolus> = emptyArray(),
    val autosens: IobAutosens? = null,
    val exerciseMode: Boolean = false,
    val halfBasalExerciseTarget: Double = 160.0,
    val isTempTarget: Boolean = false,
    val pumpFakingTempsByExtendedBoluses: Boolean = false,
    val bolusSnoozeDivisor: Double = 2.0,
    val includeZeroTemp: Boolean = true
)

@JsExport
data class IobArrayInput(
    val now: Double,
    val profile: IobProfile,
    val boluses: Array<IobBolus> = emptyArray(),
    val tempBasals: Array<IobTempBasal> = emptyArray(),
    val extendedBoluses: Array<IobExtendedBolus> = emptyArray(),
    val autosens: IobAutosens? = null,
    val exerciseMode: Boolean = false,
    val halfBasalExerciseTarget: Double = 160.0,
    val isTempTarget: Boolean = false,
    val pumpFakingTempsByExtendedBoluses: Boolean = false,
    val bolusSnoozeDivisor: Double = 2.0,
    val includeZeroTemp: Boolean = true,
    val startTime: Double = now,
    val horizonMinutes: Int = 240,
    val stepMinutes: Int = 5
)
