package app.aaps.calc

import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class AutoIsfEngineTest {

    private val profile = AutoIsfProfileInput(
        min_bg = 90.0,
        max_bg = 90.0,
        target_bg = 90.0,
        sens = 50.0,
        max_iob = 3.0,
        temptargetSet = false,
        out_units = "mg/dL",
        enable_autoISF = true,
        enableSMB_EvenOn_OddOff_always = true,
        iob_threshold_percent = 100,
        profile_percentage = 100,
        high_temptarget_raises_sensitivity = false,
        low_temptarget_lowers_sensitivity = false,
        sensitivity_raises_target = false,
        resistance_lowers_target = false,
        exercise_mode = false,
        autosens_max = 1.2,
        half_basal_exercise_target = 160.0,
        activity_detection = false,
        recentSteps5Minutes = 0,
        recentSteps10Minutes = 0,
        recentSteps15Minutes = 0,
        recentSteps30Minutes = 0,
        recentSteps60Minutes = 0,
        phone_moved = true,
        time_since_start = 120.0,
        activity_scale_factor = 1.0,
        inactivity_scale_factor = 1.0,
        ignore_inactivity_overnight = false,
        inactivity_idle_start = 0,
        inactivity_idle_end = 0,
        autoISF_version = "3.0.1",
        autoISF_max = 1.2,
        autoISF_min = 0.7,
        bgAccel_ISF_weight = 0.0,
        bgBrake_ISF_weight = 0.0,
        pp_ISF_weight = 0.0,
        lower_ISFrange_weight = 1.0,
        higher_ISFrange_weight = 1.0,
        dura_ISF_weight = 0.0,
        smb_delivery_ratio = 0.5,
        smb_delivery_ratio_min = 0.4,
        smb_delivery_ratio_max = 0.6,
        smb_delivery_ratio_bg_range = 90.0
    )

    @Test
    fun determineVarSmbRatioMatchesAndroidExamples() {
        assertEquals(0.55, AutoIsfEngine.determineVarSmbRatio(profile, 100.0, 90.0, "fullLoop"))
        assertEquals(0.6, AutoIsfEngine.determineVarSmbRatio(profile, 180.0, 90.0, "fullLoop"))
        assertEquals(0.5, AutoIsfEngine.determineVarSmbRatio(profile, 100.0, 90.0, "enforced"))
        assertEquals(0.4, AutoIsfEngine.determineVarSmbRatio(profile, 80.0, 90.0, "enforced"))
        assertEquals(0.6, AutoIsfEngine.determineVarSmbRatio(profile, 180.0, 90.0, "enforced"))
    }

    @Test
    fun disabledAutoIsfKeepsSensitivity() {
        val result = AutoIsfEngine.computeAutoIsfOverlay(
            AutoIsfOverlayInput(
                profile = profile.copy(enable_autoISF = false),
                glucose_status = AutoIsfGlucoseStatusInput(
                    glucose = 110.0,
                    delta = 3.0,
                    short_avgdelta = 2.0,
                    long_avgdelta = 1.0,
                    dura_ISF_minutes = 0.0,
                    dura_ISF_average = 0.0,
                    parabola_fit_correlation = 0.0,
                    parabola_fit_a0 = 0.0,
                    parabola_fit_a1 = 0.0,
                    parabola_fit_a2 = 0.0,
                    bg_acceleration = 0.0
                ),
                meal_data = AutoIsfMealDataInput(carbs = 0.0, mealCOB = 0.0),
                autosens_ratio = 1.0,
                microBolusAllowed = true,
                current_iob = 0.0,
                now_hour = 12
            )
        )

        assertEquals(50.0, result.variable_sens)
        assertTrue(result.autoISF_msg.contains("autoISF disabled"))
    }
}
