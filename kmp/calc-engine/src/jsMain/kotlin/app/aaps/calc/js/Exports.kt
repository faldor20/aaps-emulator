@file:OptIn(ExperimentalJsExport::class)

package app.aaps.calc.js

import app.aaps.calc.AutoIsfEngine
import app.aaps.calc.AutoIsfOverlayInput
import app.aaps.calc.AutoIsfOverlayResult
import app.aaps.calc.DetermineBasalInput
import app.aaps.calc.DetermineBasalResult
import app.aaps.calc.IobEngine
import app.aaps.calc.IobArrayInput
import app.aaps.calc.IobInput
import app.aaps.calc.IobResult
import app.aaps.calc.computeDetermineBasalAutoIsf
import kotlin.js.ExperimentalJsExport
import kotlin.js.JsExport
import kotlin.js.JsName

@JsExport
@JsName("computeAutoIsfOverlay")
fun computeAutoIsfOverlay(input: AutoIsfOverlayInput): AutoIsfOverlayResult =
    AutoIsfEngine.computeAutoIsfOverlay(input)

@JsExport
@JsName("computeDetermineBasal")
fun computeDetermineBasal(input: DetermineBasalInput): DetermineBasalResult =
    computeDetermineBasalAutoIsf(input)

@JsExport
@JsName("calculateIob")
fun calculateIob(input: IobInput): IobResult =
    IobEngine.calculate(input)

@JsExport
@JsName("calculateIobArray")
fun calculateIobArray(input: IobArrayInput): Array<IobResult> =
    IobEngine.calculateArray(input)
