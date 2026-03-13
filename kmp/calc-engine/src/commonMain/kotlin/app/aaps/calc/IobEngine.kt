package app.aaps.calc

import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.min

object IobEngine {

    private const val DEFAULT_HALF_BASAL_EXERCISE_TARGET = 160.0

    fun calculate(input: IobInput, atTime: Double = input.now): IobResult {
        val insulinConfig = resolveInsulinConfig(input.profile)
        val bolusIob = calculateBolusIob(input, atTime, insulinConfig).round()
        val basalIob = calculateBasalIob(input, atTime, insulinConfig).round()
        val basalIobWithZeroTemp = basalIob.copyWithoutZeroTemp()
        val futureZeroTemp = IobTempBasal(
            timestamp = input.now + 60_000.0,
            duration = zeroTempDurationMs(input.now, atTime),
            rate = 0.0,
            isAbsolute = true,
            type = "NORMAL",
            isValid = true
        )
        val zeroTempBranch = if (input.includeZeroTemp) {
            val zeroTempBasalIob = if (futureZeroTemp.timestamp < atTime) {
                basalIobWithZeroTemp.plus(
                    calculateTempBasalIob(
                        tempBasal = futureZeroTemp,
                        atTime = atTime,
                        profile = input.profile,
                        insulinConfig = insulinConfig,
                        autosens = input.autosens,
                        exerciseMode = input.exerciseMode,
                        halfBasalExerciseTarget = input.halfBasalExerciseTarget,
                        isTempTarget = input.isTempTarget
                    )
                )
            } else {
                basalIobWithZeroTemp
            }
            combine(bolusIob, zeroTempBasalIob).round()
        } else {
            null
        }

        return combine(bolusIob, basalIob.copy(iobWithZeroTemp = zeroTempBranch)).round()
    }

    fun calculateArray(input: IobArrayInput): Array<IobResult> {
        val count = max(1, input.horizonMinutes / input.stepMinutes)
        val baseInput = IobInput(
            now = input.now,
            profile = input.profile,
            boluses = input.boluses,
            tempBasals = input.tempBasals,
            extendedBoluses = input.extendedBoluses,
            autosens = input.autosens,
            exerciseMode = input.exerciseMode,
            halfBasalExerciseTarget = input.halfBasalExerciseTarget,
            isTempTarget = input.isTempTarget,
            pumpFakingTempsByExtendedBoluses = input.pumpFakingTempsByExtendedBoluses,
            bolusSnoozeDivisor = input.bolusSnoozeDivisor,
            includeZeroTemp = input.includeZeroTemp
        )
        return Array(count) { index ->
            val atTime = input.startTime + index * input.stepMinutes * 60_000.0
            calculate(baseInput, atTime)
        }
    }

    private fun calculateBolusIob(input: IobInput, atTime: Double, insulinConfig: ResolvedInsulinConfig): IobResult {
        var total = IobResult(time = atTime)
        input.boluses.forEach { bolus ->
            if (!bolus.isValid || bolus.timestamp >= atTime || bolus.type == "PRIMING") return@forEach
            val contribution = calculateBolusContribution(bolus, atTime, insulinConfig)
            total = total.plus(contribution)
            if (bolus.amount > 0 && bolus.timestamp > total.lastBolusTime) {
                total = total.copy(lastBolusTime = bolus.timestamp)
            }
            if (bolus.type != "SMB") {
                val timeSinceTreatment = atTime - bolus.timestamp
                val snoozeTime = bolus.timestamp + timeSinceTreatment * input.bolusSnoozeDivisor
                val snoozeContribution = calculateBolusContribution(bolus, snoozeTime, insulinConfig)
                total = total.copy(bolussnooze = total.bolussnooze + snoozeContribution.iob)
            }
        }
        if (!input.pumpFakingTempsByExtendedBoluses) {
            total = total.plus(calculateExtendedBolusIob(input, atTime, insulinConfig))
        }
        return total
    }

    private fun calculateBasalIob(input: IobInput, atTime: Double, insulinConfig: ResolvedInsulinConfig): IobResult {
        var total = IobResult(time = atTime)
        input.tempBasals.forEach { tempBasal ->
            total = total.plus(
                calculateTempBasalIob(
                    tempBasal = truncateTempBasalToNow(tempBasal, input.now),
                    atTime = atTime,
                    profile = input.profile,
                    insulinConfig = insulinConfig,
                    autosens = input.autosens,
                    exerciseMode = input.exerciseMode,
                    halfBasalExerciseTarget = input.halfBasalExerciseTarget,
                    isTempTarget = input.isTempTarget
                )
            )
        }
        if (input.pumpFakingTempsByExtendedBoluses) {
            total = total.plus(calculateExtendedBolusAsBasalIob(input, atTime, insulinConfig))
        }
        return total
    }

    private fun calculateExtendedBolusIob(input: IobInput, atTime: Double, insulinConfig: ResolvedInsulinConfig): IobResult {
        var total = IobResult(time = atTime)
        input.extendedBoluses.forEach { extendedBolus ->
            total = total.plus(
                calculateExtendedBolusContribution(
                    truncateExtendedBolusToNow(extendedBolus, input.now),
                    atTime,
                    input.profile,
                    insulinConfig,
                    input.autosens,
                    input.exerciseMode,
                    input.halfBasalExerciseTarget,
                    input.isTempTarget
                )
            )
        }
        return total
    }

    private fun calculateExtendedBolusAsBasalIob(input: IobInput, atTime: Double, insulinConfig: ResolvedInsulinConfig): IobResult {
        var total = IobResult(time = atTime)
        input.extendedBoluses.forEach { extendedBolus ->
            val contribution = calculateExtendedBolusContribution(
                truncateExtendedBolusToNow(extendedBolus, input.now),
                atTime,
                input.profile,
                insulinConfig,
                input.autosens,
                input.exerciseMode,
                input.halfBasalExerciseTarget,
                input.isTempTarget
            )
            total = total.plus(
                contribution.copy(
                    iob = 0.0,
                    basaliob = contribution.iob,
                    netbasalinsulin = contribution.extendedBolusInsulin,
                    hightempinsulin = contribution.extendedBolusInsulin
                )
            )
        }
        return total
    }

    private fun calculateBolusContribution(bolus: IobBolus, atTime: Double, insulinConfig: ResolvedInsulinConfig): IobResult {
        val minutesAgo = (atTime - bolus.timestamp) / 60_000.0
        val (iob, activity) = exponentialIob(
            amount = bolus.amount,
            minutesAgo = minutesAgo,
            diaHours = insulinConfig.diaHours,
            peakMinutes = insulinConfig.peakMinutes.toDouble()
        )
        return IobResult(
            time = atTime,
            iob = iob,
            activity = activity
        )
    }

    private fun calculateTempBasalIob(
        tempBasal: IobTempBasal,
        atTime: Double,
        profile: IobProfile,
        insulinConfig: ResolvedInsulinConfig,
        autosens: IobAutosens?,
        exerciseMode: Boolean,
        halfBasalExerciseTarget: Double,
        isTempTarget: Boolean
    ): IobResult {
        if (!tempBasal.isValid) return IobResult(time = atTime)
        val realDuration = getPassedDurationToTimeInMinutes(tempBasal.timestamp, tempBasal.timestamp + tempBasal.duration, atTime)
        var netBasalAmount = 0.0
        val result = IobResult(time = atTime)
        if (realDuration <= 0) return result

        val sensitivityRatio = autosensAdjustedRatio(profile, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget)
        val diaAgo = atTime - insulinConfig.insulinEndTimeMs
        val aboutFiveMinIntervals = ceil(realDuration / 5.0).toInt()
        val tempBolusSpacing = realDuration / aboutFiveMinIntervals.toDouble()
        var total = result
        for (j in 0 until aboutFiveMinIntervals) {
            val calcDate = tempBasal.timestamp + j * tempBolusSpacing * 60_000.0 + 0.5 * tempBolusSpacing * 60_000.0
            var basalRate = basalRateAt(profile, calcDate)
            basalRate *= sensitivityRatio
            val netBasalRate = if (tempBasal.isAbsolute) {
                tempBasal.rate - basalRate
            } else {
                val abs = tempBasal.rate / 100.0 * basalRateAt(profile, calcDate)
                abs - basalRate
            }
            if (calcDate > diaAgo && calcDate <= atTime) {
                val tempBolusSize = netBasalRate * tempBolusSpacing / 60.0
                netBasalAmount += tempBolusSize
                val tempBolusPart = IobBolus(
                    timestamp = calcDate,
                    amount = tempBolusSize,
                    type = "NORMAL",
                    isValid = true
                )
                val contribution = calculateBolusContribution(tempBolusPart, atTime, insulinConfig)
                total = total.copy(
                    basaliob = total.basaliob + contribution.iob,
                    activity = total.activity + contribution.activity,
                    netbasalinsulin = total.netbasalinsulin + tempBolusPart.amount,
                    hightempinsulin = total.hightempinsulin + max(0.0, tempBolusPart.amount)
                )
            }
        }
        return total.copy(netInsulin = netBasalAmount)
    }

    private fun calculateExtendedBolusContribution(
        extendedBolus: IobExtendedBolus,
        atTime: Double,
        profile: IobProfile,
        insulinConfig: ResolvedInsulinConfig,
        autosens: IobAutosens?,
        exerciseMode: Boolean,
        halfBasalExerciseTarget: Double,
        isTempTarget: Boolean
    ): IobResult {
        if (!extendedBolus.isValid || extendedBolus.timestamp >= atTime) return IobResult(time = atTime)
        val realDuration = getPassedDurationToTimeInMinutes(extendedBolus.timestamp, extendedBolus.timestamp + extendedBolus.duration, atTime)
        if (realDuration <= 0) return IobResult(time = atTime)

        val sensitivityRatio = autosensAdjustedRatio(profile, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget)
        val diaAgo = atTime - insulinConfig.insulinEndTimeMs
        val aboutFiveMinIntervals = ceil(realDuration / 5.0).toInt()
        val spacing = realDuration / aboutFiveMinIntervals.toDouble()
        var total = IobResult(time = atTime)
        for (j in 0 until aboutFiveMinIntervals) {
            val calcDate = extendedBolus.timestamp + j * spacing * 60_000.0 + 0.5 * spacing * 60_000.0
            if (calcDate > diaAgo && calcDate <= atTime) {
                val basalRate = basalRateAt(profile, calcDate)
                val basalRateCorrection = basalRate * (sensitivityRatio - 1.0)
                val rate = extendedBolus.amount * (60.0 * 60_000.0) / extendedBolus.duration
                val netBasalRate = if (autosens == null) rate else rate - basalRateCorrection
                val tempBolusSize = netBasalRate * spacing / 60.0
                val tempBolusPart = IobBolus(
                    timestamp = calcDate,
                    amount = tempBolusSize,
                    type = "NORMAL",
                    isValid = true
                )
                val contribution = calculateBolusContribution(tempBolusPart, atTime, insulinConfig)
                total = total.copy(
                    iob = total.iob + contribution.iob,
                    activity = total.activity + contribution.activity,
                    extendedBolusInsulin = total.extendedBolusInsulin + tempBolusPart.amount
                )
            }
        }
        return total
    }

    private fun truncateTempBasalToNow(tempBasal: IobTempBasal, now: Double): IobTempBasal {
        val end = tempBasal.timestamp + tempBasal.duration
        if (end <= now) return tempBasal
        val newDuration = now - tempBasal.timestamp
        return if (newDuration <= 0.0) tempBasal.copy(duration = 0.0) else tempBasal.copy(duration = newDuration)
    }

    private fun truncateExtendedBolusToNow(extendedBolus: IobExtendedBolus, now: Double): IobExtendedBolus {
        val end = extendedBolus.timestamp + extendedBolus.duration
        if (end <= now) return extendedBolus
        val newDuration = now - extendedBolus.timestamp
        if (newDuration <= 0.0) return extendedBolus.copy(duration = 0.0, amount = 0.0)
        val newAmount = extendedBolus.amount * (newDuration / extendedBolus.duration)
        return extendedBolus.copy(duration = newDuration, amount = newAmount)
    }

    private fun combine(bolusIob: IobResult, basalIob: IobResult): IobResult = IobResult(
        time = bolusIob.time,
        iob = bolusIob.iob + basalIob.basaliob,
        activity = bolusIob.activity + basalIob.activity,
        bolussnooze = bolusIob.bolussnooze,
        basaliob = bolusIob.basaliob + basalIob.basaliob,
        netbasalinsulin = bolusIob.netbasalinsulin + basalIob.netbasalinsulin,
        hightempinsulin = basalIob.hightempinsulin + bolusIob.hightempinsulin,
        lastBolusTime = bolusIob.lastBolusTime,
        iobWithZeroTemp = basalIob.iobWithZeroTemp,
        netInsulin = basalIob.netInsulin + bolusIob.netInsulin,
        extendedBolusInsulin = basalIob.extendedBolusInsulin + bolusIob.extendedBolusInsulin
    )

    private fun IobResult.plus(other: IobResult): IobResult = copy(
        iob = iob + other.iob,
        activity = activity + other.activity,
        bolussnooze = bolussnooze + other.bolussnooze,
        basaliob = basaliob + other.basaliob,
        netbasalinsulin = netbasalinsulin + other.netbasalinsulin,
        hightempinsulin = hightempinsulin + other.hightempinsulin,
        lastBolusTime = max(lastBolusTime, other.lastBolusTime),
        netInsulin = netInsulin + other.netInsulin,
        extendedBolusInsulin = extendedBolusInsulin + other.extendedBolusInsulin
    )

    private fun IobResult.round(): IobResult = copy(
        iob = jsRound(iob, 3),
        activity = jsRound(activity, 4),
        bolussnooze = jsRound(bolussnooze, 4),
        basaliob = jsRound(basaliob, 3),
        netbasalinsulin = jsRound(netbasalinsulin, 3),
        hightempinsulin = jsRound(hightempinsulin, 3),
        netInsulin = jsRound(netInsulin, 3),
        extendedBolusInsulin = jsRound(extendedBolusInsulin, 3),
        iobWithZeroTemp = iobWithZeroTemp?.round()
    )

    private fun IobResult.copyWithoutZeroTemp(): IobResult = copy(iobWithZeroTemp = null)

    private fun basalRateAt(profile: IobProfile, timestamp: Double): Double {
        val minuteOfDay = localMinuteOfDay(timestamp, profile.timezoneOffsetMinutes)
        var selected = profile.basalProfile.firstOrNull()?.rate ?: 0.0
        profile.basalProfile.forEach { entry ->
            if (entry.minutes <= minuteOfDay) selected = entry.rate
        }
        return selected
    }

    private fun autosensAdjustedRatio(
        profile: IobProfile,
        autosens: IobAutosens?,
        exerciseMode: Boolean,
        halfBasalExerciseTarget: Double,
        isTempTarget: Boolean
    ): Double {
        val normalTarget = 100.0
        val targetBg = profile.targetBg
        val exerciseModeActive = (exerciseMode || profile.highTempTargetRaisesSensitivity) && isTempTarget && targetBg > normalTarget
        val resistanceModeActive = profile.lowTempTargetLowersSensitivity && isTempTarget && targetBg < normalTarget
        if (exerciseModeActive || resistanceModeActive) {
            val normalizedHalfBasalTarget = normalizeHalfBasalExerciseTarget(halfBasalExerciseTarget)
            val mgdlHalfBasalTarget = normalizedHalfBasalTarget * if (profile.outUnits == "mmol/L") 18.0 else 1.0
            val resistanceMax = min(1.5, profile.autosensMax)
            val c = mgdlHalfBasalTarget - normalTarget
            if (c * (c + targetBg - normalTarget) <= 0.0) {
                return resistanceMax
            }

            return jsRound(min(c / (c + targetBg - normalTarget), resistanceMax), 2)
        }

        return autosens?.ratio ?: 1.0
    }

    private fun normalizeHalfBasalExerciseTarget(value: Double): Double {
        return if (value > 0.0) value else DEFAULT_HALF_BASAL_EXERCISE_TARGET
    }

    private fun zeroTempDurationMs(now: Double, atTime: Double): Double {
        val remainingMinutes = ((atTime - now) / 60_000.0) + 5.0
        return max(5.0, remainingMinutes) * 60_000.0
    }

    private fun getPassedDurationToTimeInMinutes(start: Double, end: Double, time: Double): Int {
        return kotlin.math.round((min(time, end) - start) / 60.0 / 1000.0).toInt()
    }
}
