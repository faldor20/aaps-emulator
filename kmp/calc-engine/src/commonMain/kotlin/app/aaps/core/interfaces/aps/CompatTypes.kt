package app.aaps.core.interfaces.aps

import app.aaps.calc.DetermineBasalAutosensInput
import app.aaps.calc.DetermineBasalCurrentTempInput
import app.aaps.calc.DetermineBasalMealDataInput
import app.aaps.calc.DetermineBasalProfileInput

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
object APSResult {
    enum class Algorithm {
        AUTO_ISF
    }
}

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
typealias AutosensResult = DetermineBasalAutosensInput

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
typealias CurrentTemp = DetermineBasalCurrentTempInput

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
typealias MealData = DetermineBasalMealDataInput

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
typealias OapsProfileAutoIsf = DetermineBasalProfileInput

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
data class GlucoseStatus(
    val glucose: Double,
    val noise: Double,
    val delta: Double,
    val shortAvgDelta: Double,
    val longAvgDelta: Double,
    val date: Long
)

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
data class IobTotal(
    val iob: Double,
    val activity: Double,
    val iobWithZeroTemp: IobTotal? = null,
    val lastBolusTime: Long
)

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
data class Predictions(
    var IOB: List<Int>? = null,
    var ZT: List<Int>? = null,
    var COB: List<Int>? = null,
    var UAM: List<Int>? = null
)

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
data class RT(
    val algorithm: APSResult.Algorithm,
    val runningAutoIsf: Boolean = false,
    val timestamp: Long,
    var temp: String = "absolute",
    var bg: Double? = null,
    var tick: String? = null,
    var eventualBG: Double? = null,
    var targetBG: Double? = null,
    var insulinReq: Double? = null,
    var carbsReq: Int? = null,
    var carbsReqWithin: Int? = null,
    var units: Double? = null,
    var deliverAt: Long? = null,
    var sensitivityRatio: Double? = null,
    var duration: Int? = null,
    var rate: Double? = null,
    var predBGs: Predictions? = null,
    var COB: Double? = null,
    var IOB: Double? = null,
    var variable_sens: Double? = null,
    var consoleLog: MutableList<String> = mutableListOf(),
    var consoleError: MutableList<String> = mutableListOf(),
    val reason: StringBuilder = StringBuilder()
)
