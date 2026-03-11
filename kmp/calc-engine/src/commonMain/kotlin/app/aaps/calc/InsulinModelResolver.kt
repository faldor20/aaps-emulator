package app.aaps.calc

internal enum class ResolvedInsulinType {
    UNKNOWN,
    OREF_RAPID_ACTING,
    OREF_ULTRA_RAPID_ACTING,
    OREF_FREE_PEAK,
    OREF_LYUMJEV
}

internal data class ResolvedInsulinConfig(
    val type: ResolvedInsulinType,
    val label: String,
    val diaHours: Double,
    val peakMinutes: Int,
    val insulinEndTimeMs: Long,
    val sourceModelString: String,
    val usedCustomPeak: Boolean,
    val wasDiaClamped: Boolean
)

internal const val MINIMUM_DIA_HOURS = 5.0
private const val RAPID_PEAK_MINUTES = 75
private const val ULTRA_RAPID_PEAK_MINUTES = 55
private const val LYUMJEV_PEAK_MINUTES = 45
private const val FREE_PEAK_DEFAULT_MINUTES = RAPID_PEAK_MINUTES
private const val FREE_PEAK_MINIMUM_MINUTES = 35
private const val FREE_PEAK_MAXIMUM_MINUTES = 120
internal const val INSULIN_DELIVERY_BUFFER_MINUTES = 30

internal fun resolveInsulinConfig(profile: IobProfile): ResolvedInsulinConfig =
    resolveInsulinConfig(
        diaHours = profile.dia,
        insulinModel = profile.insulinModel,
        insulinPeakTime = profile.insulinPeakTime,
        useCustomPeakTime = profile.useCustomPeakTime
    )

internal fun resolveInsulinConfig(profile: DetermineBasalProfileInput): ResolvedInsulinConfig =
    resolveInsulinConfig(
        diaHours = profile.dia,
        insulinModel = profile.insulinModel,
        insulinPeakTime = profile.insulinPeakTime,
        useCustomPeakTime = profile.useCustomPeakTime
    )

internal fun resolveInsulinConfig(
    diaHours: Double,
    insulinModel: String,
    insulinPeakTime: Int,
    useCustomPeakTime: Boolean
): ResolvedInsulinConfig {
    val normalizedModel = insulinModel.trim().lowercase()
    val resolvedType = when {
        normalizedModel in LYUMJEV_MODEL_NAMES -> ResolvedInsulinType.OREF_LYUMJEV
        normalizedModel in FREE_PEAK_MODEL_NAMES -> ResolvedInsulinType.OREF_FREE_PEAK
        useCustomPeakTime -> ResolvedInsulinType.OREF_FREE_PEAK
        normalizedModel in ULTRA_RAPID_MODEL_NAMES -> ResolvedInsulinType.OREF_ULTRA_RAPID_ACTING
        normalizedModel in RAPID_MODEL_NAMES -> ResolvedInsulinType.OREF_RAPID_ACTING
        else -> ResolvedInsulinType.UNKNOWN
    }

    val clampedDia = diaHours.coerceAtLeast(MINIMUM_DIA_HOURS)
    val peakMinutes = when (resolvedType) {
        ResolvedInsulinType.OREF_RAPID_ACTING, ResolvedInsulinType.UNKNOWN -> RAPID_PEAK_MINUTES
        ResolvedInsulinType.OREF_ULTRA_RAPID_ACTING -> ULTRA_RAPID_PEAK_MINUTES
        ResolvedInsulinType.OREF_LYUMJEV -> LYUMJEV_PEAK_MINUTES
        ResolvedInsulinType.OREF_FREE_PEAK -> clampFreePeak(insulinPeakTime)
    }

    return ResolvedInsulinConfig(
        type = resolvedType,
        label = when (resolvedType) {
            ResolvedInsulinType.UNKNOWN -> "Unknown"
            ResolvedInsulinType.OREF_RAPID_ACTING -> "Rapid-Acting"
            ResolvedInsulinType.OREF_ULTRA_RAPID_ACTING -> "Ultra-Rapid"
            ResolvedInsulinType.OREF_FREE_PEAK -> "Free-Peak"
            ResolvedInsulinType.OREF_LYUMJEV -> "Lyumjev"
        },
        diaHours = clampedDia,
        peakMinutes = peakMinutes,
        insulinEndTimeMs = (clampedDia * 60.0 * 60_000.0).toLong(),
        sourceModelString = insulinModel,
        usedCustomPeak = resolvedType == ResolvedInsulinType.OREF_FREE_PEAK,
        wasDiaClamped = clampedDia != diaHours
    )
}

internal fun predictionPeakDelayMinutes(insulinConfig: ResolvedInsulinConfig): Int =
    insulinConfig.peakMinutes + INSULIN_DELIVERY_BUFFER_MINUTES

private fun clampFreePeak(insulinPeakTime: Int): Int {
    val requestedPeak = if (insulinPeakTime > 0) insulinPeakTime else FREE_PEAK_DEFAULT_MINUTES
    return requestedPeak.coerceIn(FREE_PEAK_MINIMUM_MINUTES, FREE_PEAK_MAXIMUM_MINUTES)
}

private val RAPID_MODEL_NAMES = setOf(
    "",
    "rapid",
    "rapid-acting",
    "rapid_acting",
    "rapid/novolog/humalog",
    "novolog",
    "novorapid",
    "humalog",
    "apidra",
    "oref_rapid_acting",
    "oref-rapid-acting"
)

private val ULTRA_RAPID_MODEL_NAMES = setOf(
    "ultra-rapid",
    "ultra_rapid",
    "ultra rapid",
    "ultra-rapid/fiasp",
    "fiasp",
    "oref_ultra_rapid_acting",
    "oref-ultra-rapid-acting"
)

private val FREE_PEAK_MODEL_NAMES = setOf(
    "free-peak",
    "free_peak",
    "free peak",
    "custom",
    "oref_free_peak",
    "oref-free-peak"
)

private val LYUMJEV_MODEL_NAMES = setOf(
    "lyumjev",
    "oref_lyumjev",
    "oref-lyumjev"
)
