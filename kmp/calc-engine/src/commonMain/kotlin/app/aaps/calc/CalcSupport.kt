package app.aaps.calc

import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.round

internal fun jsRound(value: Double, digits: Int = 0): Double {
    if (value.isNaN()) return Double.NaN
    val scale = 10.0.pow(digits.toDouble())
    return round(value * scale) / scale
}

// AAPS-EMU CHANGE: shared formatting helpers for vendored compatibility code
internal fun normalizeNegativeZero(value: Double): Double = if (value == -0.0) 0.0 else value

// AAPS-EMU CHANGE: shared formatting helpers for vendored compatibility code
internal fun formatFixed(value: Double, minDecimals: Int = 2, maxDecimals: Int = minDecimals): String {
    val rounded = normalizeNegativeZero(jsRound(value, maxDecimals))
    if (!rounded.isFinite()) return rounded.toString()

    val text = rounded.toString()
    val dotIndex = text.indexOf('.')
    if (dotIndex == -1) {
        return if (minDecimals == 0) text else "$text.${"0".repeat(minDecimals)}"
    }

    val whole = text.substring(0, dotIndex)
    var fraction = text.substring(dotIndex + 1)
    if (maxDecimals > minDecimals) {
        fraction = fraction.trimEnd('0')
    }
    if (fraction.length < minDecimals) {
        fraction = fraction.padEnd(minDecimals, '0')
    }
    return if (fraction.isEmpty()) whole else "$whole.$fraction"
}

// AAPS-EMU CHANGE: shared formatting helpers for vendored compatibility code
internal fun formatWithoutZeros(value: Double, digits: Int = 2): String {
    val rounded = normalizeNegativeZero(jsRound(value, digits))
    if (!rounded.isFinite()) return rounded.toString()
    if (rounded == rounded.toLong().toDouble()) return rounded.toLong().toString()
    return rounded.toString().trimEnd('0').trimEnd('.')
}

internal fun convertBgToUnits(value: Double, outUnits: String): Double =
    if (outUnits == "mmol/L") value / 18.018 else value

internal fun convertBgDisplay(value: Double, profile: DetermineBasalProfileInput): String =
    if (profile.out_units == "mmol/L") {
        jsRound(value / 18.018, 2).toString()
    } else {
        jsRound(value, 0).toInt().toString()
    }

internal fun Double.withoutZeros(): String {
    return formatWithoutZeros(this)
}

internal fun clamp(value: Double, low: Double, high: Double): Double = max(low, min(high, value))

internal fun roundUpToFiveMinutes(timeMs: Double): Double {
    val bucket = 5 * 60 * 1000.0
    return kotlin.math.ceil(timeMs / bucket) * bucket
}

internal fun localMinuteOfDay(timestampMs: Double, timezoneOffsetMinutes: Int): Int {
    val localMs = timestampMs + timezoneOffsetMinutes * 60_000.0
    val dayMs = 24 * 60 * 60 * 1000.0
    val normalized = ((localMs % dayMs) + dayMs) % dayMs
    return floor(normalized / 60_000.0).toInt()
}

internal fun exponentialIob(amount: Double, minutesAgo: Double, diaHours: Double, peakMinutes: Double): Pair<Double, Double> {
    val end = diaHours * 60.0
    if (minutesAgo >= end || amount == 0.0) return 0.0 to 0.0

    val tau = peakMinutes * (1 - peakMinutes / end) / (1 - 2 * peakMinutes / end)
    val a = 2 * tau / end
    val s = 1 / (1 - a + (1 + a) * exp(-end / tau))
    val activity = amount * (s / tau.pow(2.0)) * minutesAgo * (1 - minutesAgo / end) * exp(-minutesAgo / tau)
    val iob = amount * (1 - s * (1 - a) * ((minutesAgo.pow(2.0) / (tau * end * (1 - a)) - minutesAgo / tau - 1) * exp(-minutesAgo / tau) + 1))
    return iob to activity
}
