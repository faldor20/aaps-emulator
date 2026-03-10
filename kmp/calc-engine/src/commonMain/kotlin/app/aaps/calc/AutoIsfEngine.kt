package app.aaps.calc

import kotlin.math.abs
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min
import kotlin.math.pow

object AutoIsfEngine {

    fun computeAutoIsfOverlay(input: AutoIsfOverlayInput): AutoIsfOverlayResult {
        val profile = input.profile
        val glucoseStatus = input.glucose_status
        val mealData = input.meal_data

        var targetBg = (profile.min_bg + profile.max_bg) / 2.0
        val activityRatio = activityMonitor(profile, glucoseStatus.glucose, targetBg, input.now_hour)
        val stepActivityDetected = activityRatio < 1.0
        val stepInactivityDetected = activityRatio > 1.0
        val highTemptargetRaisesSensitivity = profile.exercise_mode || profile.high_temptarget_raises_sensitivity
        val normalTarget = 100.0
        val halfBasalTarget = if (profile.half_basal_exercise_target != 0.0) profile.half_basal_exercise_target else 160.0

        var sensitivityRatio = 1.0
        var originSens = ""
        var exerciseRatio = 1.0

        if ((highTemptargetRaisesSensitivity && profile.temptargetSet && targetBg > normalTarget) ||
            (profile.low_temptarget_lowers_sensitivity && profile.temptargetSet && targetBg < normalTarget) ||
            stepActivityDetected ||
            stepInactivityDetected
        ) {
            if ((highTemptargetRaisesSensitivity && profile.temptargetSet && targetBg > normalTarget) ||
                (profile.low_temptarget_lowers_sensitivity && profile.temptargetSet && targetBg < normalTarget)
            ) {
                val c = halfBasalTarget - normalTarget
                sensitivityRatio = if (c * (c + targetBg - normalTarget) <= 0.0) {
                    profile.autosens_max
                } else {
                    c / (c + targetBg - normalTarget)
                }
                sensitivityRatio = min(sensitivityRatio, profile.autosens_max)
                sensitivityRatio = jsRound(sensitivityRatio, 2)
                exerciseRatio = sensitivityRatio
                originSens = "from TT modifier"
            } else if (stepActivityDetected) {
                sensitivityRatio = activityRatio
                originSens = "from activity detection"
            } else if (stepInactivityDetected) {
                sensitivityRatio = activityRatio
                originSens = "from inactivity detection"
            }
        } else {
            sensitivityRatio = input.autosens_ratio
            originSens = "from Autosens"
        }

        if (!profile.temptargetSet && ((profile.sensitivity_raises_target && input.autosens_ratio < 1.0) ||
                (profile.resistance_lowers_target && input.autosens_ratio > 1.0))
        ) {
            val newTargetBg = max(80.0, jsRound((targetBg - 60.0) / input.autosens_ratio, 0) + 60.0)
            targetBg = newTargetBg
        }

        val useIobTh = profile.iob_threshold_percent != 100
        var iobThReductionRatio = 1.0
        if (useIobTh) {
            iobThReductionRatio = profile.profile_percentage / 100.0 * exerciseRatio * activityRatio
        }

        val iobThTolerance = 130.0
        val iobThVirtual = profile.iob_threshold_percent * iobThTolerance / 10000.0 * profile.max_iob * iobThReductionRatio
        val iobThEffective = iobThVirtual / iobThTolerance * 100.0
        val loopWantedSmb = loopSmb(input.microBolusAllowed, profile, input.current_iob, useIobTh, iobThEffective)

        var sens = profile.sens / sensitivityRatio
        sens = jsRound(sens, 1)

        val autoIsfResult = autoIsf(
            sens = sens,
            originSens = originSens,
            targetBg = targetBg,
            profile = profile,
            glucoseStatus = glucoseStatus,
            mealData = mealData,
            sensitivityRatio = sensitivityRatio,
            highTemptargetRaisesSensitivity = highTemptargetRaisesSensitivity,
            normalTarget = normalTarget,
            stepActivityDetected = stepActivityDetected,
            stepInactivityDetected = stepInactivityDetected
        )

        return AutoIsfOverlayResult(
            variable_sens = autoIsfResult.sens,
            autoISF_msg = autoIsfResult.msg,
            loop_wanted_smb = loopWantedSmb,
            smb_ratio = determineVarSmbRatio(profile, glucoseStatus.glucose, targetBg, loopWantedSmb),
            sensitivity_ratio = sensitivityRatio,
            activity_ratio = activityRatio
        )
    }

    private fun activityMonitor(profile: AutoIsfProfileInput, bg: Double, targetBg: Double, nowHour: Int): Double {
        val now = if (nowHour < 1) 1 else nowHour
        var activityRatio = 1.0

        if (!profile.activity_detection) {
            return activityRatio
        }
        if (profile.temptargetSet) {
            return activityRatio
        }
        if (!profile.phone_moved) {
            return activityRatio
        }

        if (profile.time_since_start < 60.0 && profile.recentSteps60Minutes <= 200) {
            return activityRatio
        }

        if ((profile.inactivity_idle_start > profile.inactivity_idle_end && (now >= profile.inactivity_idle_start || now < profile.inactivity_idle_end)) ||
            (now >= profile.inactivity_idle_start && now < profile.inactivity_idle_end) &&
            profile.recentSteps60Minutes <= 200 &&
            profile.ignore_inactivity_overnight
        ) {
            return activityRatio
        }

        if (profile.recentSteps5Minutes > 300 || profile.recentSteps10Minutes > 300 || profile.recentSteps15Minutes > 300 ||
            profile.recentSteps30Minutes > 1500 || profile.recentSteps60Minutes > 2500
        ) {
            activityRatio = 1.0 - 0.3 * profile.activity_scale_factor
        } else if (profile.recentSteps5Minutes > 200 || profile.recentSteps10Minutes > 200 || profile.recentSteps15Minutes > 200 ||
            profile.recentSteps30Minutes > 500 || profile.recentSteps60Minutes > 800
        ) {
            activityRatio = 1.0 - 0.15 * profile.activity_scale_factor
        } else if (bg < targetBg && profile.recentSteps60Minutes <= 200) {
            activityRatio = 1.0
        } else if (profile.recentSteps60Minutes < 50) {
            activityRatio = 1.0 + 0.2 * profile.inactivity_scale_factor
        } else if (profile.recentSteps60Minutes <= 200) {
            activityRatio = 1.0 + 0.1 * profile.inactivity_scale_factor
        }

        return activityRatio
    }

    private fun loopSmb(
        microBolusAllowed: Boolean,
        profile: AutoIsfProfileInput,
        currentIob: Double,
        useIobTh: Boolean,
        iobThEffective: Double
    ): String {
        if (!microBolusAllowed) {
            return "AAPS"
        }

        if (!profile.enableSMB_EvenOn_OddOff_always) {
            return "AAPS"
        }

        val evenTarget = if (profile.out_units == "mmol/L") {
            jsRound(convertBgToUnits(profile.target_bg, profile) * 10.0, 0).toInt() % 2 == 0
        } else {
            jsRound(convertBgToUnits(profile.target_bg, profile), 0).toInt() % 2 == 0
        }

        if (!evenTarget) {
            return "blocked"
        }
        if (profile.max_iob == 0.0) {
            return "blocked"
        }
        if (useIobTh && iobThEffective < currentIob) {
            return "iobTH"
        }

        return if (profile.target_bg < 100.0) "fullLoop" else "enforced"
    }

    private fun autoIsf(
        sens: Double,
        originSens: String,
        targetBg: Double,
        profile: AutoIsfProfileInput,
        glucoseStatus: AutoIsfGlucoseStatusInput,
        mealData: AutoIsfMealDataInput,
        sensitivityRatio: Double,
        highTemptargetRaisesSensitivity: Boolean,
        normalTarget: Double,
        stepActivityDetected: Boolean,
        stepInactivityDetected: Boolean
    ): AutoIsfComputation {
        val msg = StringBuilder()

        if (!profile.enable_autoISF) {
            appendMessage(msg, "autoISF disabled in Preferences")
            return AutoIsfComputation(sens = sens, msg = msg.toString())
        }

        val dura05 = glucoseStatus.dura_ISF_minutes
        val avg05 = glucoseStatus.dura_ISF_average
        val maxIsfReduction = profile.autoISF_max
        var sensModified = false
        var ppIsf = 1.0
        var acceIsf = 1.0
        var acceWeight = 1.0
        val bgOff = targetBg + 10.0 - glucoseStatus.glucose

        val fitCorr = glucoseStatus.parabola_fit_correlation
        val bgAcce = glucoseStatus.bg_acceleration

        if (glucoseStatus.parabola_fit_a2 != 0.0 && fitCorr >= 0.9) {
            var minmaxDelta = -glucoseStatus.parabola_fit_a1 / 2.0 / glucoseStatus.parabola_fit_a2 * 5.0
            val minmaxValue = jsRound(
                glucoseStatus.parabola_fit_a0 - minmaxDelta * minmaxDelta / 25.0 * glucoseStatus.parabola_fit_a2,
                1
            )
            minmaxDelta = jsRound(minmaxDelta, 1)
            if (minmaxDelta > 0.0 && bgAcce < 0.0) {
                appendMessage(msg, "Parabolic fit extrapolates a maximum of", convertBgDisplay(minmaxValue, profile), "in about", minmaxDelta, "minutes")
            } else if (minmaxDelta > 0.0 && bgAcce > 0.0) {
                appendMessage(msg, "Parabolic fit extrapolates a minimum of", convertBgDisplay(minmaxValue, profile), "in about", minmaxDelta, "minutes")
                if (minmaxDelta <= 30.0 && minmaxValue < targetBg) {
                    acceWeight = -profile.bgBrake_ISF_weight
                    appendMessage(msg, "extrapolation below target soon: use bgBrake_ISF_weight instead")
                }
            }
        }

        if (fitCorr < 0.9) {
            appendMessage(msg, "acce_ISF adaptation by-passed as correlation", jsRound(fitCorr, 3), "is too low")
        } else {
            val fitShare = 10.0 * (fitCorr - 0.9)
            var capWeight = 1.0
            val mealAddon = 0.0
            if (acceWeight == 1.0 && glucoseStatus.glucose < profile.target_bg) {
                if (bgAcce > 0.0) {
                    if (bgAcce > 1.0) {
                        capWeight = 0.5
                    }
                    acceWeight = profile.bgBrake_ISF_weight
                } else if (bgAcce < 0.0) {
                    acceWeight = profile.bgAccel_ISF_weight + mealAddon
                }
            } else if (acceWeight == 1.0) {
                if (bgAcce < 0.0) {
                    acceWeight = profile.bgBrake_ISF_weight
                } else if (bgAcce > 0.0) {
                    acceWeight = profile.bgAccel_ISF_weight + mealAddon
                }
            }
            acceIsf = 1.0 + bgAcce * capWeight * acceWeight * fitShare
            appendMessage(msg, "acce_ISF adaptation is", jsRound(acceIsf, 2))
            if (acceIsf != 1.0) {
                sensModified = true
            }
        }

        val bgIsf = 1.0 + interpolate(100.0 - bgOff, profile)
        appendMessage(msg, "bg_ISF adaptation is", jsRound(bgIsf, 2))

        if (bgIsf < 1.0) {
            var liftIsf = min(bgIsf, acceIsf)
            if (acceIsf > 1.0) {
                liftIsf = bgIsf * acceIsf
                appendMessage(msg, "bg_ISF adaptation lifted to", jsRound(liftIsf, 2), "as bg accelerates already")
            }
            val finalIsf = withinIsfLimits(
                liftIsf = liftIsf,
                minIsfReduction = profile.autoISF_min,
                maxIsfReduction = maxIsfReduction,
                sensitivityRatio = sensitivityRatio,
                originSens = originSens,
                profile = profile,
                highTemptargetRaisesSensitivity = highTemptargetRaisesSensitivity,
                targetBg = targetBg,
                normalTarget = normalTarget,
                stepActivityDetected = stepActivityDetected,
                stepInactivityDetected = stepInactivityDetected,
                message = msg
            )
            return AutoIsfComputation(sens = min(720.0, jsRound(profile.sens / finalIsf, 1)), msg = msg.toString())
        } else if (bgIsf > 1.0) {
            sensModified = true
        }

        if (bgOff > 0.0) {
            appendMessage(msg, "pp_ISF adaptation by-passed as average glucose < ${formatNumber(targetBg)}+10")
        } else if (glucoseStatus.short_avgdelta < 0.0) {
            appendMessage(msg, "pp_ISF adaptation by-passed as no rise or too short lived")
        } else {
            ppIsf = 1.0 + max(0.0, glucoseStatus.delta * profile.pp_ISF_weight)
            appendMessage(msg, "pp_ISF adaptation is", jsRound(ppIsf, 2))
            if (ppIsf != 1.0) {
                sensModified = true
            }
        }

        var duraIsf = 1.0
        if (dura05 < 10.0) {
            appendMessage(msg, "dura_ISF by-passed; bg is only ${formatNumber(dura05)}m at level ${formatNumber(avg05)}")
        } else if (avg05 <= targetBg) {
            appendMessage(msg, "dura_ISF by-passed; avg. glucose", avg05, "below target", targetBg)
        } else {
            val dura05Weight = dura05 / 60.0
            val avg05Weight = profile.dura_ISF_weight / targetBg
            duraIsf += dura05Weight * avg05Weight * (avg05 - targetBg)
            sensModified = true
            appendMessage(msg, "dura_ISF adaptation is", jsRound(duraIsf, 2), "because ISF", jsRound(sens, 1), "did not do it for", jsRound(dura05, 1), "m")
        }

        if (sensModified) {
            var liftIsf = max(max(duraIsf, bgIsf), max(acceIsf, ppIsf))
            if (acceIsf < 1.0) {
                appendMessage(msg, "strongest autoISF factor", jsRound(liftIsf, 2), "weakened to", jsRound(liftIsf * acceIsf, 2), "as bg decelerates already")
                liftIsf *= acceIsf
            }
            val finalIsf = withinIsfLimits(
                liftIsf = liftIsf,
                minIsfReduction = profile.autoISF_min,
                maxIsfReduction = maxIsfReduction,
                sensitivityRatio = sensitivityRatio,
                originSens = originSens,
                profile = profile,
                highTemptargetRaisesSensitivity = highTemptargetRaisesSensitivity,
                targetBg = targetBg,
                normalTarget = normalTarget,
                stepActivityDetected = stepActivityDetected,
                stepInactivityDetected = stepInactivityDetected,
                message = msg
            )
            return AutoIsfComputation(sens = jsRound(profile.sens / finalIsf, 1), msg = msg.toString())
        }

        return AutoIsfComputation(sens = sens, msg = msg.toString())
    }

    private fun withinIsfLimits(
        liftIsf: Double,
        minIsfReduction: Double,
        maxIsfReduction: Double,
        sensitivityRatio: Double,
        originSens: String,
        profile: AutoIsfProfileInput,
        highTemptargetRaisesSensitivity: Boolean,
        targetBg: Double,
        normalTarget: Double,
        stepActivityDetected: Boolean,
        stepInactivityDetected: Boolean,
        message: StringBuilder
    ): Double {
        var limitedIsf = liftIsf
        var nextOriginSens = originSens

        if (limitedIsf < minIsfReduction) {
            appendMessage(message, "weakest autoISF factor", jsRound(limitedIsf, 2), "limited by autoISF_min", minIsfReduction)
            limitedIsf = minIsfReduction
        } else if (limitedIsf > maxIsfReduction) {
            appendMessage(message, "strongest autoISF factor", jsRound(limitedIsf, 2), "limited by autoISF_max", maxIsfReduction)
            limitedIsf = maxIsfReduction
        }

        val finalIsf = when {
            highTemptargetRaisesSensitivity && profile.temptargetSet && targetBg > normalTarget -> {
                nextOriginSens = "including exercise mode impact"
                limitedIsf * sensitivityRatio
            }

            stepActivityDetected || stepInactivityDetected -> {
                nextOriginSens = "including (in-)activity detection impact"
                limitedIsf * sensitivityRatio
            }

            limitedIsf >= 1.0 -> {
                if (limitedIsf < sensitivityRatio) {
                    nextOriginSens = "from low TT modifier"
                } else {
                    nextOriginSens = ""
                }
                max(limitedIsf, sensitivityRatio)
            }

            else -> {
                if (limitedIsf <= sensitivityRatio) {
                    nextOriginSens = ""
                }
                min(limitedIsf, sensitivityRatio)
            }
        }

        appendMessage(message, "final ISF factor is", jsRound(finalIsf, 2), nextOriginSens)
        return finalIsf
    }

    fun determineVarSmbRatio(profile: AutoIsfProfileInput, bg: Double, targetBg: Double, loopWantedSmb: String): Double {
        var bgRange = profile.smb_delivery_ratio_bg_range
        if (bgRange < 10.0) {
            bgRange *= 18.0
        }

        val fixedSmb = profile.smb_delivery_ratio
        val lowerSmb = min(profile.smb_delivery_ratio_min, profile.smb_delivery_ratio_max)
        val higherSmb = max(profile.smb_delivery_ratio_min, profile.smb_delivery_ratio_max)
        val higherBg = targetBg + bgRange

        var newSmb = fixedSmb
        if (bgRange > 0.0) {
            newSmb = lowerSmb + (higherSmb - lowerSmb) * (bg - targetBg) / bgRange
            newSmb = max(lowerSmb, min(higherSmb, newSmb))
        }

        if (loopWantedSmb == "fullLoop") {
            return max(fixedSmb, newSmb)
        }
        if (profile.smb_delivery_ratio_bg_range == 0.0) {
            return fixedSmb
        }
        if (bg <= targetBg) {
            return lowerSmb
        }
        if (bg >= higherBg) {
            return higherSmb
        }
        return newSmb
    }

    private fun interpolate(xdata: Double, profile: AutoIsfProfileInput): Double {
        val polyX = doubleArrayOf(50.0, 60.0, 80.0, 90.0, 100.0, 110.0, 150.0, 180.0, 200.0)
        val polyY = doubleArrayOf(-0.5, -0.5, -0.3, -0.2, 0.0, 0.0, 0.5, 0.7, 0.7)

        val polymax = polyX.lastIndex
        var step = polyX[0]
        var sVal = polyY[0]
        var stepT = polyX[polymax]
        var sValOld = polyY[polymax]

        var newVal = 1.0
        var lowVal = 1.0
        var lowX = 1.0
        var topX = 1.0
        var myX = 1.0
        var lowLabel = step

        if (step > xdata) {
            stepT = polyX[1]
            sValOld = polyY[1]
            lowVal = sVal
            lowX = step
            topX = stepT
            myX = xdata
            newVal = lowVal + (sValOld - lowVal) / (topX - lowX) * (myX - lowX)
        } else if (stepT < xdata) {
            step = polyX[polymax - 1]
            sVal = polyY[polymax - 1]
            lowVal = sVal
            lowX = step
            topX = stepT
            myX = xdata
            newVal = lowVal + (sValOld - lowVal) / (topX - lowX) * (myX - lowX)
        } else {
            for (i in 0..polymax) {
                step = polyX[i]
                sVal = polyY[i]
                if (step == xdata) {
                    newVal = sVal
                    break
                }
                if (step > xdata) {
                    val topVal = sVal
                    lowX = lowLabel
                    myX = xdata
                    topX = step
                    newVal = lowVal + (topVal - lowVal) / (topX - lowX) * (myX - lowX)
                    break
                }
                lowVal = sVal
                lowLabel = step
            }
        }

        return if (xdata > 100.0) {
            newVal * profile.higher_ISFrange_weight
        } else {
            newVal * profile.lower_ISFrange_weight
        }
    }

    private fun convertBgToUnits(value: Double, profile: AutoIsfProfileInput): Double {
        return if (profile.out_units == "mmol/L") {
            jsRound(value / 18.0, 1)
        } else {
            jsRound(value, 0)
        }
    }

    private fun convertBgDisplay(value: Double, profile: AutoIsfProfileInput): String {
        return if (profile.out_units == "mmol/L") {
            formatFixed(jsRound(value / 18.0, 1), 1)
        } else {
            jsRound(value, 0).toInt().toString()
        }
    }

    private fun appendMessage(builder: StringBuilder, vararg parts: Any) {
        builder.append(parts.joinToString(" ") { formatPart(it) }).append('\n')
    }

    private fun formatPart(value: Any): String {
        return when (value) {
            is Double -> formatNumber(value)
            is Float -> formatNumber(value.toDouble())
            else -> value.toString()
        }
    }

    private fun formatNumber(value: Double): String {
        val rounded = if (value == jsRound(value, 0)) {
            jsRound(value, 0)
        } else {
            jsRound(value, 3)
        }
        var text = rounded.toString()
        if (text.endsWith(".0")) {
            text = text.dropLast(2)
        }
        if (text == "-0") {
            return "0"
        }
        return text
    }

    private fun formatFixed(value: Double, digits: Int): String {
        val factor = 10.0.pow(digits.toDouble())
        val normalized = if (value == -0.0) 0.0 else value
        val scaled = jsRound(abs(normalized) * factor, 0).toLong()
        val whole = scaled / factor.toLong()
        val fractional = (scaled % factor.toLong()).toString().padStart(digits, '0')
        return buildString {
            if (normalized < 0) {
                append('-')
            }
            append(whole)
            if (digits > 0) {
                append('.')
                append(fractional)
            }
        }
    }

    private fun jsRound(value: Double, digits: Int): Double {
        if (value.isNaN()) {
            return value
        }
        val scale = 10.0.pow(digits.toDouble())
        return floor(value * scale + 0.5) / scale
    }

    private data class AutoIsfComputation(
        val sens: Double,
        val msg: String
    )
}
