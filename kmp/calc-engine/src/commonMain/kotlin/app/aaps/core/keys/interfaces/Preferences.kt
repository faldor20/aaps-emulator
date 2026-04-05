package app.aaps.core.keys.interfaces

import app.aaps.core.keys.BooleanKey
import app.aaps.core.keys.DoubleKey

// AAPS-EMU CHANGE: vendored AndroidAPS compatibility type
interface Preferences {
    fun get(key: BooleanKey): Boolean
    fun get(key: DoubleKey): Double
}

// AAPS-EMU CHANGE: vendored preferences backed by calc-engine input
class CalcEnginePreferences(
    private val activityMonitorRatio: Double,
    private val stepActivityDetected: Boolean,
    private val stepInactivityDetected: Boolean
) : Preferences {
    override fun get(key: BooleanKey): Boolean = when (key) {
        BooleanKey.ActivityMonitorStepsActive -> stepActivityDetected
        BooleanKey.ActivityMonitorStepsInactive -> stepInactivityDetected
    }

    override fun get(key: DoubleKey): Double = when (key) {
        DoubleKey.ActivityMonitorRatio -> activityMonitorRatio
    }
}
