package app.aaps.calc

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertFalse
import kotlin.test.assertTrue

class IobEngineTest {

    private val profile = IobProfile(
        dia = 9.0,
        basalProfile = arrayOf(BasalProfileEntry(minutes = 0, rate = 1.0)),
        insulinModel = "rapid-acting",
        insulinPeakTime = 0,
        useCustomPeakTime = false,
        timezoneOffsetMinutes = 0,
        targetBg = 100.0,
        outUnits = "mg/dL"
    )

    @Test
    fun tempBasalContributesBasalIob() {
        val now = 1_700_000_000_000.0
        val result = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile,
                tempBasals = arrayOf(
                    IobTempBasal(
                        timestamp = now - 30.0 * 60_000.0,
                        duration = 30.0 * 60_000.0,
                        rate = 2.0,
                        isAbsolute = true
                    )
                )
            )
        )

        assertTrue(result.basaliob > 0.0)
        assertEquals(0.0, result.iob, 0.000001)
    }

    @Test
    fun zeroTempBranchExistsAndDiffersForHighTemp() {
        val now = 1_700_000_000_000.0
        val result = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile,
                tempBasals = arrayOf(
                    IobTempBasal(
                        timestamp = now - 20.0 * 60_000.0,
                        duration = 60.0 * 60_000.0,
                        rate = 2.0,
                        isAbsolute = true
                    )
                )
            ),
            atTime = now + 30.0 * 60_000.0
        )

        assertTrue(result.iobWithZeroTemp != null)
        assertTrue(result.iobWithZeroTemp!!.activity < result.activity)
    }

    @Test
    fun highTempTargetRaisesSensitivityUsesTempTargetRatio() {
        val now = 1_700_000_000_000.0
        val tempBasals = arrayOf(
            IobTempBasal(
                timestamp = now - 30.0 * 60_000.0,
                duration = 30.0 * 60_000.0,
                rate = 0.5,
                isAbsolute = true
            )
        )

        val autosensOnly = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile.copy(targetBg = 120.0),
                tempBasals = tempBasals,
                autosens = IobAutosens(1.1),
                isTempTarget = true
            )
        )
        val tempTargetSensitive = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile.copy(
                    targetBg = 120.0,
                    highTempTargetRaisesSensitivity = true
                ),
                tempBasals = tempBasals,
                autosens = IobAutosens(1.1),
                isTempTarget = true
            )
        )

        assertTrue(tempTargetSensitive.basaliob > autosensOnly.basaliob)
    }

    @Test
    fun lowTempTargetLowersSensitivityRespectsAutosensMax() {
        val now = 1_700_000_000_000.0
        val tempBasals = arrayOf(
            IobTempBasal(
                timestamp = now - 30.0 * 60_000.0,
                duration = 30.0 * 60_000.0,
                rate = 1.3,
                isAbsolute = true
            )
        )

        val autosensOnly = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile.copy(targetBg = 80.0),
                tempBasals = tempBasals,
                autosens = IobAutosens(0.8),
                isTempTarget = true
            )
        )
        val tempTargetResistant = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile.copy(
                    targetBg = 80.0,
                    autosensMax = 1.2,
                    lowTempTargetLowersSensitivity = true
                ),
                tempBasals = tempBasals,
                autosens = IobAutosens(0.8),
                isTempTarget = true
            )
        )

        assertTrue(tempTargetResistant.basaliob < autosensOnly.basaliob)
    }

    @Test
    fun zeroHalfBasalExerciseTargetFallsBackToDefault() {
        val now = 1_700_000_000_000.0
        val tempBasals = arrayOf(
            IobTempBasal(
                timestamp = now - 30.0 * 60_000.0,
                duration = 30.0 * 60_000.0,
                rate = 0.5,
                isAbsolute = true
            )
        )

        val withZeroTarget = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile.copy(targetBg = 120.0),
                tempBasals = tempBasals,
                autosens = IobAutosens(1.1),
                exerciseMode = true,
                halfBasalExerciseTarget = 0.0,
                isTempTarget = true
            )
        )
        val withDefaultTarget = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile.copy(targetBg = 120.0),
                tempBasals = tempBasals,
                autosens = IobAutosens(1.1),
                exerciseMode = true,
                halfBasalExerciseTarget = 160.0,
                isTempTarget = true
            )
        )

        assertEquals(withDefaultTarget.basaliob, withZeroTarget.basaliob, 0.000001)
    }

    @Test
    fun runningExtendedBolusIsTruncatedAtNow() {
        val now = 1_700_000_000_000.0
        val result = IobEngine.calculateArray(
            IobArrayInput(
                now = now,
                startTime = now,
                horizonMinutes = 60,
                profile = profile,
                extendedBoluses = arrayOf(
                    IobExtendedBolus(
                        timestamp = now - 15.0 * 60_000.0,
                        duration = 60.0 * 60_000.0,
                        amount = 2.0
                    )
                )
            )
        )

        assertTrue(result[1].extendedBolusInsulin <= result.last().extendedBolusInsulin + 0.000001)
        assertTrue(result[0].extendedBolusInsulin > 0.0)
    }

    @Test
    fun rapidModelUsesDefaultPeak() {
        val resolved = resolveInsulinConfig(profile)

        assertEquals(ResolvedInsulinType.OREF_RAPID_ACTING, resolved.type)
        assertEquals(75, resolved.peakMinutes)
        assertFalse(resolved.usedCustomPeak)
    }

    @Test
    fun ultraRapidModelUsesPresetPeak() {
        val resolved = resolveInsulinConfig(profile.copy(insulinModel = "ultra-rapid"))

        assertEquals(ResolvedInsulinType.OREF_ULTRA_RAPID_ACTING, resolved.type)
        assertEquals(55, resolved.peakMinutes)
    }

    @Test
    fun lyumjevModelUsesPresetPeak() {
        val resolved = resolveInsulinConfig(profile.copy(insulinModel = "lyumjev"))

        assertEquals(ResolvedInsulinType.OREF_LYUMJEV, resolved.type)
        assertEquals(45, resolved.peakMinutes)
    }

    @Test
    fun freePeakUsesConfiguredCustomPeak() {
        val resolved = resolveInsulinConfig(
            profile.copy(
                insulinModel = "free-peak",
                insulinPeakTime = 90,
                useCustomPeakTime = true
            )
        )

        assertEquals(ResolvedInsulinType.OREF_FREE_PEAK, resolved.type)
        assertEquals(90, resolved.peakMinutes)
        assertTrue(resolved.usedCustomPeak)
    }

    @Test
    fun diaBelowMinimumIsClamped() {
        val resolved = resolveInsulinConfig(profile.copy(dia = 3.0))

        assertEquals(MINIMUM_DIA_HOURS, resolved.diaHours)
        assertTrue(resolved.wasDiaClamped)
    }

    @Test
    fun differentInsulinModelsProduceDifferentCurves() {
        val now = 1_700_000_000_000.0
        val bolus = arrayOf(
            IobBolus(
                timestamp = now - 30.0 * 60_000.0,
                amount = 3.0,
                type = "NORMAL",
                isValid = true
            )
        )

        val rapid = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile.copy(insulinModel = "rapid-acting", dia = 9.0),
                boluses = bolus
            )
        )
        val ultraRapid = IobEngine.calculate(
            IobInput(
                now = now,
                profile = profile.copy(insulinModel = "ultra-rapid", dia = 9.0),
                boluses = bolus
            )
        )

        assertTrue(rapid.iob != ultraRapid.iob)
        assertTrue(rapid.activity != ultraRapid.activity)
    }

    @Test
    fun determineBasalPredictionUsesResolvedPeakDelay() {
        val rapid = predictionPeakDelayMinutes(
            resolveInsulinConfig(
                diaHours = 9.0,
                insulinModel = "rapid-acting",
                insulinPeakTime = 0,
                useCustomPeakTime = false
            )
        )
        val lyumjev = predictionPeakDelayMinutes(
            resolveInsulinConfig(
                diaHours = 9.0,
                insulinModel = "lyumjev",
                insulinPeakTime = 0,
                useCustomPeakTime = false
            )
        )

        assertEquals(105, rapid)
        assertEquals(75, lyumjev)
    }
}
