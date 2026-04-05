package app.aaps.core.interfaces.profile

import app.aaps.calc.convertBgToUnits
import app.aaps.calc.formatFixed
import app.aaps.calc.jsRound
import app.aaps.core.data.model.GlucoseUnit

// AAPS-EMU CHANGE: compatibility implementation added for calc-engine
class ProfileUtil(
    private val outUnits: String
) {
    fun fromMgdlToStringInUnits(value: Double): String =
        if (outUnits == "mmol/L") {
            formatFixed(value / GlucoseUnit.MMOLL_TO_MGDL, 1, 2)
        } else {
            jsRound(value, 0).toInt().toString()
        }

    fun fromMgdlToUnits(value: Double): Double = convertBgToUnits(value, outUnits)
}
