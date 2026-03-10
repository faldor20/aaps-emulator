@file:OptIn(ExperimentalJsExport::class)

package app.aaps.calc.js

import app.aaps.calc.AutoIsfEngine
import app.aaps.calc.AutoIsfOverlayInput
import app.aaps.calc.AutoIsfOverlayResult
import kotlin.js.ExperimentalJsExport
import kotlin.js.JsExport
import kotlin.js.JsName

@JsExport
@JsName("computeAutoIsfOverlay")
fun computeAutoIsfOverlay(input: AutoIsfOverlayInput): AutoIsfOverlayResult =
    AutoIsfEngine.computeAutoIsfOverlay(input)
