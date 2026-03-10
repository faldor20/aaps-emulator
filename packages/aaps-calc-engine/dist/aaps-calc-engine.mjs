import {
  numberToInt1ygmcfwhs2fkq as numberToInt,
  StringBuilder_init_$Create$zzhi687lupah as StringBuilder_init_$Create$,
  Unit_instanceat14thlj150z as Unit_instance,
  get_lastIndex327lnwnipm748 as get_lastIndex,
  VOID7hggqo3abtya as VOID,
  joinToStringxqcavsxcmh4q as joinToString,
  _Char___init__impl__6a9atx367vrx0avsvbg as _Char___init__impl__6a9atx,
  toString1pkumu07cwy4m as toString,
  dropLastlqc2oyv04br0 as dropLast,
  endsWith3cq61xxngobwh as endsWith,
  numberToLong1a4cndvg6c52s as numberToLong,
  padStart36w1507hs626a as padStart,
  isNaNymqb93xtq8w8 as isNaN_0,
  protoOf180f3jzyo7rfj as protoOf,
  THROW_CCE2g6jy02ryeudk as THROW_CCE,
  equals2au1ep9vhcato as equals,
  initMetadataForClassbxx6q50dy2s7 as initMetadataForClass,
  initMetadataForObject1cxne3s9w65el as initMetadataForObject,
  getNumberHashCode2l4nbdcihl25f as getNumberHashCode,
  getBooleanHashCode1bbj3u6b3v0a7 as getBooleanHashCode,
  getStringHashCode26igk1bx568vk as getStringHashCode,
} from './kotlin-kotlin-stdlib.mjs';
//region block: imports
var imul = Math.imul;
//endregion
//region block: pre-declaration
initMetadataForClass(AutoIsfComputation, 'AutoIsfComputation');
initMetadataForObject(AutoIsfEngine, 'AutoIsfEngine');
initMetadataForClass(AutoIsfProfileInput, 'AutoIsfProfileInput');
initMetadataForClass(AutoIsfGlucoseStatusInput, 'AutoIsfGlucoseStatusInput');
initMetadataForClass(AutoIsfMealDataInput, 'AutoIsfMealDataInput');
initMetadataForClass(AutoIsfOverlayInput, 'AutoIsfOverlayInput');
initMetadataForClass(AutoIsfOverlayResult, 'AutoIsfOverlayResult');
//endregion
function activityMonitor($this, profile, bg, targetBg, nowHour) {
  var now = nowHour < 1 ? 1 : nowHour;
  var activityRatio = 1.0;
  if (!profile.activity_detection) {
    return activityRatio;
  }
  if (profile.temptargetSet) {
    return activityRatio;
  }
  if (!profile.phone_moved) {
    return activityRatio;
  }
  if (profile.time_since_start < 60.0 && profile.recentSteps60Minutes <= 200) {
    return activityRatio;
  }
  if (profile.inactivity_idle_start > profile.inactivity_idle_end && (now >= profile.inactivity_idle_start || now < profile.inactivity_idle_end) || (now >= profile.inactivity_idle_start && now < profile.inactivity_idle_end && profile.recentSteps60Minutes <= 200 && profile.ignore_inactivity_overnight)) {
    return activityRatio;
  }
  if (profile.recentSteps5Minutes > 300 || profile.recentSteps10Minutes > 300 || profile.recentSteps15Minutes > 300 || profile.recentSteps30Minutes > 1500 || profile.recentSteps60Minutes > 2500) {
    activityRatio = 1.0 - 0.3 * profile.activity_scale_factor;
  } else if (profile.recentSteps5Minutes > 200 || profile.recentSteps10Minutes > 200 || profile.recentSteps15Minutes > 200 || profile.recentSteps30Minutes > 500 || profile.recentSteps60Minutes > 800) {
    activityRatio = 1.0 - 0.15 * profile.activity_scale_factor;
  } else if (bg < targetBg && profile.recentSteps60Minutes <= 200) {
    activityRatio = 1.0;
  } else if (profile.recentSteps60Minutes < 50) {
    activityRatio = 1.0 + 0.2 * profile.inactivity_scale_factor;
  } else if (profile.recentSteps60Minutes <= 200) {
    activityRatio = 1.0 + 0.1 * profile.inactivity_scale_factor;
  }
  return activityRatio;
}
function loopSmb($this, microBolusAllowed, profile, currentIob, useIobTh, iobThEffective) {
  if (!microBolusAllowed) {
    return 'AAPS';
  }
  if (!profile.enableSMB_EvenOn_OddOff_always) {
    return 'AAPS';
  }
  var tmp;
  if (profile.out_units === 'mmol/L') {
    tmp = (numberToInt(jsRound($this, convertBgToUnits($this, profile.target_bg, profile) * 10.0, 0)) % 2 | 0) === 0;
  } else {
    tmp = (numberToInt(jsRound($this, convertBgToUnits($this, profile.target_bg, profile), 0)) % 2 | 0) === 0;
  }
  var evenTarget = tmp;
  if (!evenTarget) {
    return 'blocked';
  }
  if (profile.max_iob === 0.0) {
    return 'blocked';
  }
  if (useIobTh && iobThEffective < currentIob) {
    return 'iobTH';
  }
  return profile.target_bg < 100.0 ? 'fullLoop' : 'enforced';
}
function autoIsf($this, sens, originSens, targetBg, profile, glucoseStatus, mealData, sensitivityRatio, highTemptargetRaisesSensitivity, normalTarget, stepActivityDetected, stepInactivityDetected) {
  var msg = StringBuilder_init_$Create$();
  if (!profile.enable_autoISF) {
    appendMessage($this, msg, ['autoISF disabled in Preferences']);
    return new AutoIsfComputation(sens, msg.toString());
  }
  var dura05 = glucoseStatus.dura_ISF_minutes;
  var avg05 = glucoseStatus.dura_ISF_average;
  var maxIsfReduction = profile.autoISF_max;
  var sensModified = false;
  var ppIsf = 1.0;
  var acceIsf = 1.0;
  var acceWeight = 1.0;
  var bgOff = targetBg + 10.0 - glucoseStatus.glucose;
  var fitCorr = glucoseStatus.parabola_fit_correlation;
  var bgAcce = glucoseStatus.bg_acceleration;
  if (!(glucoseStatus.parabola_fit_a2 === 0.0) && fitCorr >= 0.9) {
    var minmaxDelta = -glucoseStatus.parabola_fit_a1 / 2.0 / glucoseStatus.parabola_fit_a2 * 5.0;
    var minmaxValue = jsRound($this, glucoseStatus.parabola_fit_a0 - minmaxDelta * minmaxDelta / 25.0 * glucoseStatus.parabola_fit_a2, 1);
    minmaxDelta = jsRound($this, minmaxDelta, 1);
    if (minmaxDelta > 0.0 && bgAcce < 0.0) {
      appendMessage($this, msg, ['Parabolic fit extrapolates a maximum of', convertBgDisplay($this, minmaxValue, profile), 'in about', minmaxDelta, 'minutes']);
    } else if (minmaxDelta > 0.0 && bgAcce > 0.0) {
      appendMessage($this, msg, ['Parabolic fit extrapolates a minimum of', convertBgDisplay($this, minmaxValue, profile), 'in about', minmaxDelta, 'minutes']);
      if (minmaxDelta <= 30.0 && minmaxValue < targetBg) {
        acceWeight = -profile.bgBrake_ISF_weight;
        appendMessage($this, msg, ['extrapolation below target soon: use bgBrake_ISF_weight instead']);
      }
    }
  }
  if (fitCorr < 0.9) {
    appendMessage($this, msg, ['acce_ISF adaptation by-passed as correlation', jsRound($this, fitCorr, 3), 'is too low']);
  } else {
    var fitShare = 10.0 * (fitCorr - 0.9);
    var capWeight = 1.0;
    var mealAddon = 0.0;
    if (acceWeight === 1.0 && glucoseStatus.glucose < profile.target_bg) {
      if (bgAcce > 0.0) {
        if (bgAcce > 1.0) {
          capWeight = 0.5;
        }
        acceWeight = profile.bgBrake_ISF_weight;
      } else if (bgAcce < 0.0) {
        acceWeight = profile.bgAccel_ISF_weight + mealAddon;
      }
    } else if (acceWeight === 1.0) {
      if (bgAcce < 0.0) {
        acceWeight = profile.bgBrake_ISF_weight;
      } else if (bgAcce > 0.0) {
        acceWeight = profile.bgAccel_ISF_weight + mealAddon;
      }
    }
    acceIsf = 1.0 + bgAcce * capWeight * acceWeight * fitShare;
    appendMessage($this, msg, ['acce_ISF adaptation is', jsRound($this, acceIsf, 2)]);
    if (!(acceIsf === 1.0)) {
      sensModified = true;
    }
  }
  var bgIsf = 1.0 + interpolate($this, 100.0 - bgOff, profile);
  appendMessage($this, msg, ['bg_ISF adaptation is', jsRound($this, bgIsf, 2)]);
  if (bgIsf < 1.0) {
    // Inline function 'kotlin.math.min' call
    var b = acceIsf;
    var liftIsf = Math.min(bgIsf, b);
    if (acceIsf > 1.0) {
      liftIsf = bgIsf * acceIsf;
      appendMessage($this, msg, ['bg_ISF adaptation lifted to', jsRound($this, liftIsf, 2), 'as bg accelerates already']);
    }
    var finalIsf = withinIsfLimits($this, liftIsf, profile.autoISF_min, maxIsfReduction, sensitivityRatio, originSens, profile, highTemptargetRaisesSensitivity, targetBg, normalTarget, stepActivityDetected, stepInactivityDetected, msg);
    // Inline function 'kotlin.math.min' call
    var b_0 = jsRound($this, profile.sens / finalIsf, 1);
    var tmp$ret$1 = Math.min(720.0, b_0);
    return new AutoIsfComputation(tmp$ret$1, msg.toString());
  } else if (bgIsf > 1.0) {
    sensModified = true;
  }
  if (bgOff > 0.0) {
    appendMessage($this, msg, ['pp_ISF adaptation by-passed as average glucose < ' + formatNumber($this, targetBg) + '+10']);
  } else if (glucoseStatus.short_avgdelta < 0.0) {
    appendMessage($this, msg, ['pp_ISF adaptation by-passed as no rise or too short lived']);
  } else {
    // Inline function 'kotlin.math.max' call
    var b_1 = glucoseStatus.delta * profile.pp_ISF_weight;
    ppIsf = 1.0 + Math.max(0.0, b_1);
    appendMessage($this, msg, ['pp_ISF adaptation is', jsRound($this, ppIsf, 2)]);
    if (!(ppIsf === 1.0)) {
      sensModified = true;
    }
  }
  var duraIsf = 1.0;
  if (dura05 < 10.0) {
    appendMessage($this, msg, ['dura_ISF by-passed; bg is only ' + formatNumber($this, dura05) + 'm at level ' + formatNumber($this, avg05)]);
  } else if (avg05 <= targetBg) {
    appendMessage($this, msg, ['dura_ISF by-passed; avg. glucose', avg05, 'below target', targetBg]);
  } else {
    var dura05Weight = dura05 / 60.0;
    var avg05Weight = profile.dura_ISF_weight / targetBg;
    duraIsf = duraIsf + dura05Weight * avg05Weight * (avg05 - targetBg);
    sensModified = true;
    appendMessage($this, msg, ['dura_ISF adaptation is', jsRound($this, duraIsf, 2), 'because ISF', jsRound($this, sens, 1), 'did not do it for', jsRound($this, dura05, 1), 'm']);
  }
  if (sensModified) {
    // Inline function 'kotlin.math.max' call
    // Inline function 'kotlin.math.max' call
    var a = duraIsf;
    var a_0 = Math.max(a, bgIsf);
    // Inline function 'kotlin.math.max' call
    var a_1 = acceIsf;
    var b_2 = ppIsf;
    var b_3 = Math.max(a_1, b_2);
    var liftIsf_0 = Math.max(a_0, b_3);
    if (acceIsf < 1.0) {
      appendMessage($this, msg, ['strongest autoISF factor', jsRound($this, liftIsf_0, 2), 'weakened to', jsRound($this, liftIsf_0 * acceIsf, 2), 'as bg decelerates already']);
      liftIsf_0 = liftIsf_0 * acceIsf;
    }
    var finalIsf_0 = withinIsfLimits($this, liftIsf_0, profile.autoISF_min, maxIsfReduction, sensitivityRatio, originSens, profile, highTemptargetRaisesSensitivity, targetBg, normalTarget, stepActivityDetected, stepInactivityDetected, msg);
    return new AutoIsfComputation(jsRound($this, profile.sens / finalIsf_0, 1), msg.toString());
  }
  return new AutoIsfComputation(sens, msg.toString());
}
function withinIsfLimits($this, liftIsf, minIsfReduction, maxIsfReduction, sensitivityRatio, originSens, profile, highTemptargetRaisesSensitivity, targetBg, normalTarget, stepActivityDetected, stepInactivityDetected, message) {
  var limitedIsf = liftIsf;
  var nextOriginSens = originSens;
  if (limitedIsf < minIsfReduction) {
    appendMessage($this, message, ['weakest autoISF factor', jsRound($this, limitedIsf, 2), 'limited by autoISF_min', minIsfReduction]);
    limitedIsf = minIsfReduction;
  } else if (limitedIsf > maxIsfReduction) {
    appendMessage($this, message, ['strongest autoISF factor', jsRound($this, limitedIsf, 2), 'limited by autoISF_max', maxIsfReduction]);
    limitedIsf = maxIsfReduction;
  }
  var tmp;
  if (highTemptargetRaisesSensitivity && profile.temptargetSet && targetBg > normalTarget) {
    nextOriginSens = 'including exercise mode impact';
    tmp = limitedIsf * sensitivityRatio;
  } else if (stepActivityDetected || stepInactivityDetected) {
    nextOriginSens = 'including (in-)activity detection impact';
    tmp = limitedIsf * sensitivityRatio;
  } else if (limitedIsf >= 1.0) {
    if (limitedIsf < sensitivityRatio) {
      nextOriginSens = 'from low TT modifier';
    } else {
      nextOriginSens = '';
    }
    // Inline function 'kotlin.math.max' call
    var a = limitedIsf;
    tmp = Math.max(a, sensitivityRatio);
  } else {
    if (limitedIsf <= sensitivityRatio) {
      nextOriginSens = '';
    }
    // Inline function 'kotlin.math.min' call
    var a_0 = limitedIsf;
    tmp = Math.min(a_0, sensitivityRatio);
  }
  var finalIsf = tmp;
  appendMessage($this, message, ['final ISF factor is', jsRound($this, finalIsf, 2), nextOriginSens]);
  return finalIsf;
}
function interpolate($this, xdata, profile) {
  // Inline function 'kotlin.doubleArrayOf' call
  var polyX = new Float64Array([50.0, 60.0, 80.0, 90.0, 100.0, 110.0, 150.0, 180.0, 200.0]);
  // Inline function 'kotlin.doubleArrayOf' call
  var polyY = new Float64Array([-0.5, -0.5, -0.3, -0.2, 0.0, 0.0, 0.5, 0.7, 0.7]);
  var polymax = get_lastIndex(polyX);
  var step = polyX[0];
  var sVal = polyY[0];
  var stepT = polyX[polymax];
  var sValOld = polyY[polymax];
  var newVal = 1.0;
  var lowVal = 1.0;
  var lowX = 1.0;
  var topX = 1.0;
  var myX = 1.0;
  var lowLabel = step;
  if (step > xdata) {
    stepT = polyX[1];
    sValOld = polyY[1];
    lowVal = sVal;
    lowX = step;
    topX = stepT;
    myX = xdata;
    newVal = lowVal + (sValOld - lowVal) / (topX - lowX) * (myX - lowX);
  } else if (stepT < xdata) {
    step = polyX[polymax - 1 | 0];
    sVal = polyY[polymax - 1 | 0];
    lowVal = sVal;
    lowX = step;
    topX = stepT;
    myX = xdata;
    newVal = lowVal + (sValOld - lowVal) / (topX - lowX) * (myX - lowX);
  } else {
    var inductionVariable = 0;
    if (inductionVariable <= polymax)
      $l$loop_0: do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        step = polyX[i];
        sVal = polyY[i];
        if (step === xdata) {
          newVal = sVal;
          break $l$loop_0;
        }
        if (step > xdata) {
          var topVal = sVal;
          lowX = lowLabel;
          myX = xdata;
          topX = step;
          newVal = lowVal + (topVal - lowVal) / (topX - lowX) * (myX - lowX);
          break $l$loop_0;
        }
        lowVal = sVal;
        lowLabel = step;
      }
       while (!(i === polymax));
  }
  var tmp;
  if (xdata > 100.0) {
    tmp = newVal * profile.higher_ISFrange_weight;
  } else {
    tmp = newVal * profile.lower_ISFrange_weight;
  }
  return tmp;
}
function convertBgToUnits($this, value, profile) {
  var tmp;
  if (profile.out_units === 'mmol/L') {
    tmp = jsRound($this, value / 18.0, 1);
  } else {
    tmp = jsRound($this, value, 0);
  }
  return tmp;
}
function convertBgDisplay($this, value, profile) {
  var tmp;
  if (profile.out_units === 'mmol/L') {
    tmp = formatFixed($this, jsRound($this, value / 18.0, 1), 1);
  } else {
    tmp = numberToInt(jsRound($this, value, 0)).toString();
  }
  return tmp;
}
function appendMessage($this, builder, parts) {
  builder.w(joinToString(parts, ' ', VOID, VOID, VOID, VOID, AutoIsfEngine$appendMessage$lambda)).u(_Char___init__impl__6a9atx(10));
}
function formatPart($this, value) {
  var tmp;
  if (typeof value === 'number') {
    tmp = formatNumber($this, value);
  } else {
    if (typeof value === 'number') {
      tmp = formatNumber($this, value);
    } else {
      tmp = toString(value);
    }
  }
  return tmp;
}
function formatNumber($this, value) {
  var tmp;
  if (value === jsRound($this, value, 0)) {
    tmp = jsRound($this, value, 0);
  } else {
    tmp = jsRound($this, value, 3);
  }
  var rounded = tmp;
  var text = rounded.toString();
  if (endsWith(text, '.0')) {
    text = dropLast(text, 2);
  }
  if (text === '-0') {
    return '0';
  }
  return text;
}
function formatFixed($this, value, digits) {
  // Inline function 'kotlin.math.pow' call
  var factor = Math.pow(10.0, digits);
  var normalized = value === -0.0 ? 0.0 : value;
  // Inline function 'kotlin.math.abs' call
  var tmp$ret$1 = Math.abs(normalized);
  var scaled = numberToLong(jsRound($this, tmp$ret$1 * factor, 0));
  var whole = scaled.l(numberToLong(factor));
  var fractional = padStart(scaled.m(numberToLong(factor)).toString(), digits, _Char___init__impl__6a9atx(48));
  // Inline function 'kotlin.text.buildString' call
  // Inline function 'kotlin.contracts.contract' call
  // Inline function 'kotlin.apply' call
  var this_0 = StringBuilder_init_$Create$();
  // Inline function 'kotlin.contracts.contract' call
  // Inline function 'app.aaps.calc.AutoIsfEngine.formatFixed.<anonymous>' call
  if (normalized < 0) {
    this_0.u(_Char___init__impl__6a9atx(45));
  }
  this_0.v(whole);
  if (digits > 0) {
    this_0.u(_Char___init__impl__6a9atx(46));
    this_0.w(fractional);
  }
  return this_0.toString();
}
function jsRound($this, value, digits) {
  if (isNaN_0(value)) {
    return value;
  }
  // Inline function 'kotlin.math.pow' call
  var scale = Math.pow(10.0, digits);
  // Inline function 'kotlin.math.floor' call
  var x = value * scale + 0.5;
  return Math.floor(x) / scale;
}
function AutoIsfComputation(sens, msg) {
  this.y_1 = sens;
  this.z_1 = msg;
}
protoOf(AutoIsfComputation).toString = function () {
  return 'AutoIsfComputation(sens=' + this.y_1 + ', msg=' + this.z_1 + ')';
};
protoOf(AutoIsfComputation).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof AutoIsfComputation))
    return false;
  var tmp0_other_with_cast = other instanceof AutoIsfComputation ? other : THROW_CCE();
  if (!equals(this.y_1, tmp0_other_with_cast.y_1))
    return false;
  if (!(this.z_1 === tmp0_other_with_cast.z_1))
    return false;
  return true;
};
function AutoIsfEngine$appendMessage$lambda(it) {
  return formatPart(AutoIsfEngine_instance, it);
}
function AutoIsfEngine() {
}
protoOf(AutoIsfEngine).a1 = function (input) {
  var profile = input.profile;
  var glucoseStatus = input.glucose_status;
  var mealData = input.meal_data;
  var targetBg = (profile.min_bg + profile.max_bg) / 2.0;
  var activityRatio = activityMonitor(this, profile, glucoseStatus.glucose, targetBg, input.now_hour);
  var stepActivityDetected = activityRatio < 1.0;
  var stepInactivityDetected = activityRatio > 1.0;
  var highTemptargetRaisesSensitivity = profile.exercise_mode || profile.high_temptarget_raises_sensitivity;
  var normalTarget = 100.0;
  var halfBasalTarget = !(profile.half_basal_exercise_target === 0.0) ? profile.half_basal_exercise_target : 160.0;
  var sensitivityRatio = 1.0;
  var originSens = '';
  var exerciseRatio = 1.0;
  if (highTemptargetRaisesSensitivity && profile.temptargetSet && targetBg > normalTarget || (profile.low_temptarget_lowers_sensitivity && profile.temptargetSet && targetBg < normalTarget) || stepActivityDetected || stepInactivityDetected) {
    if (highTemptargetRaisesSensitivity && profile.temptargetSet && targetBg > normalTarget || (profile.low_temptarget_lowers_sensitivity && profile.temptargetSet && targetBg < normalTarget)) {
      var c = halfBasalTarget - normalTarget;
      var tmp;
      if (c * (c + targetBg - normalTarget) <= 0.0) {
        tmp = profile.autosens_max;
      } else {
        tmp = c / (c + targetBg - normalTarget);
      }
      sensitivityRatio = tmp;
      // Inline function 'kotlin.math.min' call
      var a = sensitivityRatio;
      var b = profile.autosens_max;
      sensitivityRatio = Math.min(a, b);
      sensitivityRatio = jsRound(this, sensitivityRatio, 2);
      exerciseRatio = sensitivityRatio;
      originSens = 'from TT modifier';
    } else if (stepActivityDetected) {
      sensitivityRatio = activityRatio;
      originSens = 'from activity detection';
    } else if (stepInactivityDetected) {
      sensitivityRatio = activityRatio;
      originSens = 'from inactivity detection';
    }
  } else {
    sensitivityRatio = input.autosens_ratio;
    originSens = 'from Autosens';
  }
  if (!profile.temptargetSet && (profile.sensitivity_raises_target && input.autosens_ratio < 1.0 || (profile.resistance_lowers_target && input.autosens_ratio > 1.0))) {
    // Inline function 'kotlin.math.max' call
    var b_0 = jsRound(this, (targetBg - 60.0) / input.autosens_ratio, 0) + 60.0;
    var newTargetBg = Math.max(80.0, b_0);
    targetBg = newTargetBg;
  }
  var useIobTh = !(profile.iob_threshold_percent === 100);
  var iobThReductionRatio = 1.0;
  if (useIobTh) {
    iobThReductionRatio = profile.profile_percentage / 100.0 * exerciseRatio * activityRatio;
  }
  var iobThTolerance = 130.0;
  var iobThVirtual = profile.iob_threshold_percent * iobThTolerance / 10000.0 * profile.max_iob * iobThReductionRatio;
  var iobThEffective = iobThVirtual / iobThTolerance * 100.0;
  var loopWantedSmb = loopSmb(this, input.microBolusAllowed, profile, input.current_iob, useIobTh, iobThEffective);
  var sens = profile.sens / sensitivityRatio;
  sens = jsRound(this, sens, 1);
  var autoIsfResult = autoIsf(this, sens, originSens, targetBg, profile, glucoseStatus, mealData, sensitivityRatio, highTemptargetRaisesSensitivity, normalTarget, stepActivityDetected, stepInactivityDetected);
  return new AutoIsfOverlayResult(autoIsfResult.y_1, autoIsfResult.z_1, loopWantedSmb, this.b1(profile, glucoseStatus.glucose, targetBg, loopWantedSmb), sensitivityRatio, activityRatio);
};
protoOf(AutoIsfEngine).b1 = function (profile, bg, targetBg, loopWantedSmb) {
  var bgRange = profile.smb_delivery_ratio_bg_range;
  if (bgRange < 10.0) {
    bgRange = bgRange * 18.0;
  }
  var fixedSmb = profile.smb_delivery_ratio;
  // Inline function 'kotlin.math.min' call
  var a = profile.smb_delivery_ratio_min;
  var b = profile.smb_delivery_ratio_max;
  var lowerSmb = Math.min(a, b);
  // Inline function 'kotlin.math.max' call
  var a_0 = profile.smb_delivery_ratio_min;
  var b_0 = profile.smb_delivery_ratio_max;
  var higherSmb = Math.max(a_0, b_0);
  var higherBg = targetBg + bgRange;
  var newSmb = fixedSmb;
  if (bgRange > 0.0) {
    newSmb = lowerSmb + (higherSmb - lowerSmb) * (bg - targetBg) / bgRange;
    // Inline function 'kotlin.math.max' call
    // Inline function 'kotlin.math.min' call
    var b_1 = newSmb;
    var b_2 = Math.min(higherSmb, b_1);
    newSmb = Math.max(lowerSmb, b_2);
  }
  if (loopWantedSmb === 'fullLoop') {
    // Inline function 'kotlin.math.max' call
    var b_3 = newSmb;
    return Math.max(fixedSmb, b_3);
  }
  if (profile.smb_delivery_ratio_bg_range === 0.0) {
    return fixedSmb;
  }
  if (bg <= targetBg) {
    return lowerSmb;
  }
  if (bg >= higherBg) {
    return higherSmb;
  }
  return newSmb;
};
var AutoIsfEngine_instance;
function AutoIsfEngine_getInstance() {
  return AutoIsfEngine_instance;
}
function AutoIsfProfileInput(min_bg, max_bg, target_bg, sens, max_iob, temptargetSet, out_units, enable_autoISF, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, exercise_mode, autosens_max, half_basal_exercise_target, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, autoISF_version, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range) {
  this.min_bg = min_bg;
  this.max_bg = max_bg;
  this.target_bg = target_bg;
  this.sens = sens;
  this.max_iob = max_iob;
  this.temptargetSet = temptargetSet;
  this.out_units = out_units;
  this.enable_autoISF = enable_autoISF;
  this.enableSMB_EvenOn_OddOff_always = enableSMB_EvenOn_OddOff_always;
  this.iob_threshold_percent = iob_threshold_percent;
  this.profile_percentage = profile_percentage;
  this.high_temptarget_raises_sensitivity = high_temptarget_raises_sensitivity;
  this.low_temptarget_lowers_sensitivity = low_temptarget_lowers_sensitivity;
  this.sensitivity_raises_target = sensitivity_raises_target;
  this.resistance_lowers_target = resistance_lowers_target;
  this.exercise_mode = exercise_mode;
  this.autosens_max = autosens_max;
  this.half_basal_exercise_target = half_basal_exercise_target;
  this.activity_detection = activity_detection;
  this.recentSteps5Minutes = recentSteps5Minutes;
  this.recentSteps10Minutes = recentSteps10Minutes;
  this.recentSteps15Minutes = recentSteps15Minutes;
  this.recentSteps30Minutes = recentSteps30Minutes;
  this.recentSteps60Minutes = recentSteps60Minutes;
  this.phone_moved = phone_moved;
  this.time_since_start = time_since_start;
  this.activity_scale_factor = activity_scale_factor;
  this.inactivity_scale_factor = inactivity_scale_factor;
  this.ignore_inactivity_overnight = ignore_inactivity_overnight;
  this.inactivity_idle_start = inactivity_idle_start;
  this.inactivity_idle_end = inactivity_idle_end;
  this.autoISF_version = autoISF_version;
  this.autoISF_max = autoISF_max;
  this.autoISF_min = autoISF_min;
  this.bgAccel_ISF_weight = bgAccel_ISF_weight;
  this.bgBrake_ISF_weight = bgBrake_ISF_weight;
  this.pp_ISF_weight = pp_ISF_weight;
  this.lower_ISFrange_weight = lower_ISFrange_weight;
  this.higher_ISFrange_weight = higher_ISFrange_weight;
  this.dura_ISF_weight = dura_ISF_weight;
  this.smb_delivery_ratio = smb_delivery_ratio;
  this.smb_delivery_ratio_min = smb_delivery_ratio_min;
  this.smb_delivery_ratio_max = smb_delivery_ratio_max;
  this.smb_delivery_ratio_bg_range = smb_delivery_ratio_bg_range;
}
protoOf(AutoIsfProfileInput).c1 = function () {
  return this.min_bg;
};
protoOf(AutoIsfProfileInput).d1 = function () {
  return this.max_bg;
};
protoOf(AutoIsfProfileInput).e1 = function () {
  return this.target_bg;
};
protoOf(AutoIsfProfileInput).f1 = function () {
  return this.sens;
};
protoOf(AutoIsfProfileInput).g1 = function () {
  return this.max_iob;
};
protoOf(AutoIsfProfileInput).h1 = function () {
  return this.temptargetSet;
};
protoOf(AutoIsfProfileInput).i1 = function () {
  return this.out_units;
};
protoOf(AutoIsfProfileInput).j1 = function () {
  return this.enable_autoISF;
};
protoOf(AutoIsfProfileInput).k1 = function () {
  return this.enableSMB_EvenOn_OddOff_always;
};
protoOf(AutoIsfProfileInput).l1 = function () {
  return this.iob_threshold_percent;
};
protoOf(AutoIsfProfileInput).m1 = function () {
  return this.profile_percentage;
};
protoOf(AutoIsfProfileInput).n1 = function () {
  return this.high_temptarget_raises_sensitivity;
};
protoOf(AutoIsfProfileInput).o1 = function () {
  return this.low_temptarget_lowers_sensitivity;
};
protoOf(AutoIsfProfileInput).p1 = function () {
  return this.sensitivity_raises_target;
};
protoOf(AutoIsfProfileInput).q1 = function () {
  return this.resistance_lowers_target;
};
protoOf(AutoIsfProfileInput).r1 = function () {
  return this.exercise_mode;
};
protoOf(AutoIsfProfileInput).s1 = function () {
  return this.autosens_max;
};
protoOf(AutoIsfProfileInput).t1 = function () {
  return this.half_basal_exercise_target;
};
protoOf(AutoIsfProfileInput).u1 = function () {
  return this.activity_detection;
};
protoOf(AutoIsfProfileInput).v1 = function () {
  return this.recentSteps5Minutes;
};
protoOf(AutoIsfProfileInput).w1 = function () {
  return this.recentSteps10Minutes;
};
protoOf(AutoIsfProfileInput).x1 = function () {
  return this.recentSteps15Minutes;
};
protoOf(AutoIsfProfileInput).y1 = function () {
  return this.recentSteps30Minutes;
};
protoOf(AutoIsfProfileInput).z1 = function () {
  return this.recentSteps60Minutes;
};
protoOf(AutoIsfProfileInput).a2 = function () {
  return this.phone_moved;
};
protoOf(AutoIsfProfileInput).b2 = function () {
  return this.time_since_start;
};
protoOf(AutoIsfProfileInput).c2 = function () {
  return this.activity_scale_factor;
};
protoOf(AutoIsfProfileInput).d2 = function () {
  return this.inactivity_scale_factor;
};
protoOf(AutoIsfProfileInput).e2 = function () {
  return this.ignore_inactivity_overnight;
};
protoOf(AutoIsfProfileInput).f2 = function () {
  return this.inactivity_idle_start;
};
protoOf(AutoIsfProfileInput).g2 = function () {
  return this.inactivity_idle_end;
};
protoOf(AutoIsfProfileInput).h2 = function () {
  return this.autoISF_version;
};
protoOf(AutoIsfProfileInput).i2 = function () {
  return this.autoISF_max;
};
protoOf(AutoIsfProfileInput).j2 = function () {
  return this.autoISF_min;
};
protoOf(AutoIsfProfileInput).k2 = function () {
  return this.bgAccel_ISF_weight;
};
protoOf(AutoIsfProfileInput).l2 = function () {
  return this.bgBrake_ISF_weight;
};
protoOf(AutoIsfProfileInput).m2 = function () {
  return this.pp_ISF_weight;
};
protoOf(AutoIsfProfileInput).n2 = function () {
  return this.lower_ISFrange_weight;
};
protoOf(AutoIsfProfileInput).o2 = function () {
  return this.higher_ISFrange_weight;
};
protoOf(AutoIsfProfileInput).p2 = function () {
  return this.dura_ISF_weight;
};
protoOf(AutoIsfProfileInput).q2 = function () {
  return this.smb_delivery_ratio;
};
protoOf(AutoIsfProfileInput).r2 = function () {
  return this.smb_delivery_ratio_min;
};
protoOf(AutoIsfProfileInput).s2 = function () {
  return this.smb_delivery_ratio_max;
};
protoOf(AutoIsfProfileInput).t2 = function () {
  return this.smb_delivery_ratio_bg_range;
};
protoOf(AutoIsfProfileInput).u2 = function () {
  return this.min_bg;
};
protoOf(AutoIsfProfileInput).v2 = function () {
  return this.max_bg;
};
protoOf(AutoIsfProfileInput).w2 = function () {
  return this.target_bg;
};
protoOf(AutoIsfProfileInput).x2 = function () {
  return this.sens;
};
protoOf(AutoIsfProfileInput).y2 = function () {
  return this.max_iob;
};
protoOf(AutoIsfProfileInput).z2 = function () {
  return this.temptargetSet;
};
protoOf(AutoIsfProfileInput).a3 = function () {
  return this.out_units;
};
protoOf(AutoIsfProfileInput).b3 = function () {
  return this.enable_autoISF;
};
protoOf(AutoIsfProfileInput).c3 = function () {
  return this.enableSMB_EvenOn_OddOff_always;
};
protoOf(AutoIsfProfileInput).d3 = function () {
  return this.iob_threshold_percent;
};
protoOf(AutoIsfProfileInput).e3 = function () {
  return this.profile_percentage;
};
protoOf(AutoIsfProfileInput).f3 = function () {
  return this.high_temptarget_raises_sensitivity;
};
protoOf(AutoIsfProfileInput).g3 = function () {
  return this.low_temptarget_lowers_sensitivity;
};
protoOf(AutoIsfProfileInput).h3 = function () {
  return this.sensitivity_raises_target;
};
protoOf(AutoIsfProfileInput).i3 = function () {
  return this.resistance_lowers_target;
};
protoOf(AutoIsfProfileInput).j3 = function () {
  return this.exercise_mode;
};
protoOf(AutoIsfProfileInput).k3 = function () {
  return this.autosens_max;
};
protoOf(AutoIsfProfileInput).l3 = function () {
  return this.half_basal_exercise_target;
};
protoOf(AutoIsfProfileInput).m3 = function () {
  return this.activity_detection;
};
protoOf(AutoIsfProfileInput).n3 = function () {
  return this.recentSteps5Minutes;
};
protoOf(AutoIsfProfileInput).o3 = function () {
  return this.recentSteps10Minutes;
};
protoOf(AutoIsfProfileInput).p3 = function () {
  return this.recentSteps15Minutes;
};
protoOf(AutoIsfProfileInput).q3 = function () {
  return this.recentSteps30Minutes;
};
protoOf(AutoIsfProfileInput).r3 = function () {
  return this.recentSteps60Minutes;
};
protoOf(AutoIsfProfileInput).s3 = function () {
  return this.phone_moved;
};
protoOf(AutoIsfProfileInput).t3 = function () {
  return this.time_since_start;
};
protoOf(AutoIsfProfileInput).u3 = function () {
  return this.activity_scale_factor;
};
protoOf(AutoIsfProfileInput).v3 = function () {
  return this.inactivity_scale_factor;
};
protoOf(AutoIsfProfileInput).w3 = function () {
  return this.ignore_inactivity_overnight;
};
protoOf(AutoIsfProfileInput).x3 = function () {
  return this.inactivity_idle_start;
};
protoOf(AutoIsfProfileInput).y3 = function () {
  return this.inactivity_idle_end;
};
protoOf(AutoIsfProfileInput).z3 = function () {
  return this.autoISF_version;
};
protoOf(AutoIsfProfileInput).a4 = function () {
  return this.autoISF_max;
};
protoOf(AutoIsfProfileInput).b4 = function () {
  return this.autoISF_min;
};
protoOf(AutoIsfProfileInput).c4 = function () {
  return this.bgAccel_ISF_weight;
};
protoOf(AutoIsfProfileInput).d4 = function () {
  return this.bgBrake_ISF_weight;
};
protoOf(AutoIsfProfileInput).e4 = function () {
  return this.pp_ISF_weight;
};
protoOf(AutoIsfProfileInput).f4 = function () {
  return this.lower_ISFrange_weight;
};
protoOf(AutoIsfProfileInput).g4 = function () {
  return this.higher_ISFrange_weight;
};
protoOf(AutoIsfProfileInput).h4 = function () {
  return this.dura_ISF_weight;
};
protoOf(AutoIsfProfileInput).i4 = function () {
  return this.smb_delivery_ratio;
};
protoOf(AutoIsfProfileInput).j4 = function () {
  return this.smb_delivery_ratio_min;
};
protoOf(AutoIsfProfileInput).k4 = function () {
  return this.smb_delivery_ratio_max;
};
protoOf(AutoIsfProfileInput).l4 = function () {
  return this.smb_delivery_ratio_bg_range;
};
protoOf(AutoIsfProfileInput).m4 = function (min_bg, max_bg, target_bg, sens, max_iob, temptargetSet, out_units, enable_autoISF, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, exercise_mode, autosens_max, half_basal_exercise_target, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, autoISF_version, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range) {
  return new AutoIsfProfileInput(min_bg, max_bg, target_bg, sens, max_iob, temptargetSet, out_units, enable_autoISF, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, exercise_mode, autosens_max, half_basal_exercise_target, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, autoISF_version, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range);
};
protoOf(AutoIsfProfileInput).copy = function (min_bg, max_bg, target_bg, sens, max_iob, temptargetSet, out_units, enable_autoISF, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, exercise_mode, autosens_max, half_basal_exercise_target, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, autoISF_version, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range, $super) {
  min_bg = min_bg === VOID ? this.min_bg : min_bg;
  max_bg = max_bg === VOID ? this.max_bg : max_bg;
  target_bg = target_bg === VOID ? this.target_bg : target_bg;
  sens = sens === VOID ? this.sens : sens;
  max_iob = max_iob === VOID ? this.max_iob : max_iob;
  temptargetSet = temptargetSet === VOID ? this.temptargetSet : temptargetSet;
  out_units = out_units === VOID ? this.out_units : out_units;
  enable_autoISF = enable_autoISF === VOID ? this.enable_autoISF : enable_autoISF;
  enableSMB_EvenOn_OddOff_always = enableSMB_EvenOn_OddOff_always === VOID ? this.enableSMB_EvenOn_OddOff_always : enableSMB_EvenOn_OddOff_always;
  iob_threshold_percent = iob_threshold_percent === VOID ? this.iob_threshold_percent : iob_threshold_percent;
  profile_percentage = profile_percentage === VOID ? this.profile_percentage : profile_percentage;
  high_temptarget_raises_sensitivity = high_temptarget_raises_sensitivity === VOID ? this.high_temptarget_raises_sensitivity : high_temptarget_raises_sensitivity;
  low_temptarget_lowers_sensitivity = low_temptarget_lowers_sensitivity === VOID ? this.low_temptarget_lowers_sensitivity : low_temptarget_lowers_sensitivity;
  sensitivity_raises_target = sensitivity_raises_target === VOID ? this.sensitivity_raises_target : sensitivity_raises_target;
  resistance_lowers_target = resistance_lowers_target === VOID ? this.resistance_lowers_target : resistance_lowers_target;
  exercise_mode = exercise_mode === VOID ? this.exercise_mode : exercise_mode;
  autosens_max = autosens_max === VOID ? this.autosens_max : autosens_max;
  half_basal_exercise_target = half_basal_exercise_target === VOID ? this.half_basal_exercise_target : half_basal_exercise_target;
  activity_detection = activity_detection === VOID ? this.activity_detection : activity_detection;
  recentSteps5Minutes = recentSteps5Minutes === VOID ? this.recentSteps5Minutes : recentSteps5Minutes;
  recentSteps10Minutes = recentSteps10Minutes === VOID ? this.recentSteps10Minutes : recentSteps10Minutes;
  recentSteps15Minutes = recentSteps15Minutes === VOID ? this.recentSteps15Minutes : recentSteps15Minutes;
  recentSteps30Minutes = recentSteps30Minutes === VOID ? this.recentSteps30Minutes : recentSteps30Minutes;
  recentSteps60Minutes = recentSteps60Minutes === VOID ? this.recentSteps60Minutes : recentSteps60Minutes;
  phone_moved = phone_moved === VOID ? this.phone_moved : phone_moved;
  time_since_start = time_since_start === VOID ? this.time_since_start : time_since_start;
  activity_scale_factor = activity_scale_factor === VOID ? this.activity_scale_factor : activity_scale_factor;
  inactivity_scale_factor = inactivity_scale_factor === VOID ? this.inactivity_scale_factor : inactivity_scale_factor;
  ignore_inactivity_overnight = ignore_inactivity_overnight === VOID ? this.ignore_inactivity_overnight : ignore_inactivity_overnight;
  inactivity_idle_start = inactivity_idle_start === VOID ? this.inactivity_idle_start : inactivity_idle_start;
  inactivity_idle_end = inactivity_idle_end === VOID ? this.inactivity_idle_end : inactivity_idle_end;
  autoISF_version = autoISF_version === VOID ? this.autoISF_version : autoISF_version;
  autoISF_max = autoISF_max === VOID ? this.autoISF_max : autoISF_max;
  autoISF_min = autoISF_min === VOID ? this.autoISF_min : autoISF_min;
  bgAccel_ISF_weight = bgAccel_ISF_weight === VOID ? this.bgAccel_ISF_weight : bgAccel_ISF_weight;
  bgBrake_ISF_weight = bgBrake_ISF_weight === VOID ? this.bgBrake_ISF_weight : bgBrake_ISF_weight;
  pp_ISF_weight = pp_ISF_weight === VOID ? this.pp_ISF_weight : pp_ISF_weight;
  lower_ISFrange_weight = lower_ISFrange_weight === VOID ? this.lower_ISFrange_weight : lower_ISFrange_weight;
  higher_ISFrange_weight = higher_ISFrange_weight === VOID ? this.higher_ISFrange_weight : higher_ISFrange_weight;
  dura_ISF_weight = dura_ISF_weight === VOID ? this.dura_ISF_weight : dura_ISF_weight;
  smb_delivery_ratio = smb_delivery_ratio === VOID ? this.smb_delivery_ratio : smb_delivery_ratio;
  smb_delivery_ratio_min = smb_delivery_ratio_min === VOID ? this.smb_delivery_ratio_min : smb_delivery_ratio_min;
  smb_delivery_ratio_max = smb_delivery_ratio_max === VOID ? this.smb_delivery_ratio_max : smb_delivery_ratio_max;
  smb_delivery_ratio_bg_range = smb_delivery_ratio_bg_range === VOID ? this.smb_delivery_ratio_bg_range : smb_delivery_ratio_bg_range;
  return this.m4(min_bg, max_bg, target_bg, sens, max_iob, temptargetSet, out_units, enable_autoISF, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, exercise_mode, autosens_max, half_basal_exercise_target, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, autoISF_version, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range);
};
protoOf(AutoIsfProfileInput).toString = function () {
  return 'AutoIsfProfileInput(min_bg=' + this.min_bg + ', max_bg=' + this.max_bg + ', target_bg=' + this.target_bg + ', sens=' + this.sens + ', max_iob=' + this.max_iob + ', temptargetSet=' + this.temptargetSet + ', out_units=' + this.out_units + ', enable_autoISF=' + this.enable_autoISF + ', enableSMB_EvenOn_OddOff_always=' + this.enableSMB_EvenOn_OddOff_always + ', iob_threshold_percent=' + this.iob_threshold_percent + ', profile_percentage=' + this.profile_percentage + ', high_temptarget_raises_sensitivity=' + this.high_temptarget_raises_sensitivity + ', low_temptarget_lowers_sensitivity=' + this.low_temptarget_lowers_sensitivity + ', sensitivity_raises_target=' + this.sensitivity_raises_target + ', resistance_lowers_target=' + this.resistance_lowers_target + ', exercise_mode=' + this.exercise_mode + ', autosens_max=' + this.autosens_max + ', half_basal_exercise_target=' + this.half_basal_exercise_target + ', activity_detection=' + this.activity_detection + ', recentSteps5Minutes=' + this.recentSteps5Minutes + ', recentSteps10Minutes=' + this.recentSteps10Minutes + ', recentSteps15Minutes=' + this.recentSteps15Minutes + ', recentSteps30Minutes=' + this.recentSteps30Minutes + ', recentSteps60Minutes=' + this.recentSteps60Minutes + ', phone_moved=' + this.phone_moved + ', time_since_start=' + this.time_since_start + ', activity_scale_factor=' + this.activity_scale_factor + ', inactivity_scale_factor=' + this.inactivity_scale_factor + ', ignore_inactivity_overnight=' + this.ignore_inactivity_overnight + ', inactivity_idle_start=' + this.inactivity_idle_start + ', inactivity_idle_end=' + this.inactivity_idle_end + ', autoISF_version=' + this.autoISF_version + ', autoISF_max=' + this.autoISF_max + ', autoISF_min=' + this.autoISF_min + ', bgAccel_ISF_weight=' + this.bgAccel_ISF_weight + ', bgBrake_ISF_weight=' + this.bgBrake_ISF_weight + ', pp_ISF_weight=' + this.pp_ISF_weight + ', lower_ISFrange_weight=' + this.lower_ISFrange_weight + ', higher_ISFrange_weight=' + this.higher_ISFrange_weight + ', dura_ISF_weight=' + this.dura_ISF_weight + ', smb_delivery_ratio=' + this.smb_delivery_ratio + ', smb_delivery_ratio_min=' + this.smb_delivery_ratio_min + ', smb_delivery_ratio_max=' + this.smb_delivery_ratio_max + ', smb_delivery_ratio_bg_range=' + this.smb_delivery_ratio_bg_range + ')';
};
protoOf(AutoIsfProfileInput).hashCode = function () {
  var result = getNumberHashCode(this.min_bg);
  result = imul(result, 31) + getNumberHashCode(this.max_bg) | 0;
  result = imul(result, 31) + getNumberHashCode(this.target_bg) | 0;
  result = imul(result, 31) + getNumberHashCode(this.sens) | 0;
  result = imul(result, 31) + getNumberHashCode(this.max_iob) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.temptargetSet) | 0;
  result = imul(result, 31) + getStringHashCode(this.out_units) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enable_autoISF) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enableSMB_EvenOn_OddOff_always) | 0;
  result = imul(result, 31) + this.iob_threshold_percent | 0;
  result = imul(result, 31) + this.profile_percentage | 0;
  result = imul(result, 31) + getBooleanHashCode(this.high_temptarget_raises_sensitivity) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.low_temptarget_lowers_sensitivity) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.sensitivity_raises_target) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.resistance_lowers_target) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.exercise_mode) | 0;
  result = imul(result, 31) + getNumberHashCode(this.autosens_max) | 0;
  result = imul(result, 31) + getNumberHashCode(this.half_basal_exercise_target) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.activity_detection) | 0;
  result = imul(result, 31) + this.recentSteps5Minutes | 0;
  result = imul(result, 31) + this.recentSteps10Minutes | 0;
  result = imul(result, 31) + this.recentSteps15Minutes | 0;
  result = imul(result, 31) + this.recentSteps30Minutes | 0;
  result = imul(result, 31) + this.recentSteps60Minutes | 0;
  result = imul(result, 31) + getBooleanHashCode(this.phone_moved) | 0;
  result = imul(result, 31) + getNumberHashCode(this.time_since_start) | 0;
  result = imul(result, 31) + getNumberHashCode(this.activity_scale_factor) | 0;
  result = imul(result, 31) + getNumberHashCode(this.inactivity_scale_factor) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.ignore_inactivity_overnight) | 0;
  result = imul(result, 31) + this.inactivity_idle_start | 0;
  result = imul(result, 31) + this.inactivity_idle_end | 0;
  result = imul(result, 31) + getStringHashCode(this.autoISF_version) | 0;
  result = imul(result, 31) + getNumberHashCode(this.autoISF_max) | 0;
  result = imul(result, 31) + getNumberHashCode(this.autoISF_min) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bgAccel_ISF_weight) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bgBrake_ISF_weight) | 0;
  result = imul(result, 31) + getNumberHashCode(this.pp_ISF_weight) | 0;
  result = imul(result, 31) + getNumberHashCode(this.lower_ISFrange_weight) | 0;
  result = imul(result, 31) + getNumberHashCode(this.higher_ISFrange_weight) | 0;
  result = imul(result, 31) + getNumberHashCode(this.dura_ISF_weight) | 0;
  result = imul(result, 31) + getNumberHashCode(this.smb_delivery_ratio) | 0;
  result = imul(result, 31) + getNumberHashCode(this.smb_delivery_ratio_min) | 0;
  result = imul(result, 31) + getNumberHashCode(this.smb_delivery_ratio_max) | 0;
  result = imul(result, 31) + getNumberHashCode(this.smb_delivery_ratio_bg_range) | 0;
  return result;
};
protoOf(AutoIsfProfileInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof AutoIsfProfileInput))
    return false;
  var tmp0_other_with_cast = other instanceof AutoIsfProfileInput ? other : THROW_CCE();
  if (!equals(this.min_bg, tmp0_other_with_cast.min_bg))
    return false;
  if (!equals(this.max_bg, tmp0_other_with_cast.max_bg))
    return false;
  if (!equals(this.target_bg, tmp0_other_with_cast.target_bg))
    return false;
  if (!equals(this.sens, tmp0_other_with_cast.sens))
    return false;
  if (!equals(this.max_iob, tmp0_other_with_cast.max_iob))
    return false;
  if (!(this.temptargetSet === tmp0_other_with_cast.temptargetSet))
    return false;
  if (!(this.out_units === tmp0_other_with_cast.out_units))
    return false;
  if (!(this.enable_autoISF === tmp0_other_with_cast.enable_autoISF))
    return false;
  if (!(this.enableSMB_EvenOn_OddOff_always === tmp0_other_with_cast.enableSMB_EvenOn_OddOff_always))
    return false;
  if (!(this.iob_threshold_percent === tmp0_other_with_cast.iob_threshold_percent))
    return false;
  if (!(this.profile_percentage === tmp0_other_with_cast.profile_percentage))
    return false;
  if (!(this.high_temptarget_raises_sensitivity === tmp0_other_with_cast.high_temptarget_raises_sensitivity))
    return false;
  if (!(this.low_temptarget_lowers_sensitivity === tmp0_other_with_cast.low_temptarget_lowers_sensitivity))
    return false;
  if (!(this.sensitivity_raises_target === tmp0_other_with_cast.sensitivity_raises_target))
    return false;
  if (!(this.resistance_lowers_target === tmp0_other_with_cast.resistance_lowers_target))
    return false;
  if (!(this.exercise_mode === tmp0_other_with_cast.exercise_mode))
    return false;
  if (!equals(this.autosens_max, tmp0_other_with_cast.autosens_max))
    return false;
  if (!equals(this.half_basal_exercise_target, tmp0_other_with_cast.half_basal_exercise_target))
    return false;
  if (!(this.activity_detection === tmp0_other_with_cast.activity_detection))
    return false;
  if (!(this.recentSteps5Minutes === tmp0_other_with_cast.recentSteps5Minutes))
    return false;
  if (!(this.recentSteps10Minutes === tmp0_other_with_cast.recentSteps10Minutes))
    return false;
  if (!(this.recentSteps15Minutes === tmp0_other_with_cast.recentSteps15Minutes))
    return false;
  if (!(this.recentSteps30Minutes === tmp0_other_with_cast.recentSteps30Minutes))
    return false;
  if (!(this.recentSteps60Minutes === tmp0_other_with_cast.recentSteps60Minutes))
    return false;
  if (!(this.phone_moved === tmp0_other_with_cast.phone_moved))
    return false;
  if (!equals(this.time_since_start, tmp0_other_with_cast.time_since_start))
    return false;
  if (!equals(this.activity_scale_factor, tmp0_other_with_cast.activity_scale_factor))
    return false;
  if (!equals(this.inactivity_scale_factor, tmp0_other_with_cast.inactivity_scale_factor))
    return false;
  if (!(this.ignore_inactivity_overnight === tmp0_other_with_cast.ignore_inactivity_overnight))
    return false;
  if (!(this.inactivity_idle_start === tmp0_other_with_cast.inactivity_idle_start))
    return false;
  if (!(this.inactivity_idle_end === tmp0_other_with_cast.inactivity_idle_end))
    return false;
  if (!(this.autoISF_version === tmp0_other_with_cast.autoISF_version))
    return false;
  if (!equals(this.autoISF_max, tmp0_other_with_cast.autoISF_max))
    return false;
  if (!equals(this.autoISF_min, tmp0_other_with_cast.autoISF_min))
    return false;
  if (!equals(this.bgAccel_ISF_weight, tmp0_other_with_cast.bgAccel_ISF_weight))
    return false;
  if (!equals(this.bgBrake_ISF_weight, tmp0_other_with_cast.bgBrake_ISF_weight))
    return false;
  if (!equals(this.pp_ISF_weight, tmp0_other_with_cast.pp_ISF_weight))
    return false;
  if (!equals(this.lower_ISFrange_weight, tmp0_other_with_cast.lower_ISFrange_weight))
    return false;
  if (!equals(this.higher_ISFrange_weight, tmp0_other_with_cast.higher_ISFrange_weight))
    return false;
  if (!equals(this.dura_ISF_weight, tmp0_other_with_cast.dura_ISF_weight))
    return false;
  if (!equals(this.smb_delivery_ratio, tmp0_other_with_cast.smb_delivery_ratio))
    return false;
  if (!equals(this.smb_delivery_ratio_min, tmp0_other_with_cast.smb_delivery_ratio_min))
    return false;
  if (!equals(this.smb_delivery_ratio_max, tmp0_other_with_cast.smb_delivery_ratio_max))
    return false;
  if (!equals(this.smb_delivery_ratio_bg_range, tmp0_other_with_cast.smb_delivery_ratio_bg_range))
    return false;
  return true;
};
function AutoIsfGlucoseStatusInput(glucose, delta, short_avgdelta, long_avgdelta, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration) {
  this.glucose = glucose;
  this.delta = delta;
  this.short_avgdelta = short_avgdelta;
  this.long_avgdelta = long_avgdelta;
  this.dura_ISF_minutes = dura_ISF_minutes;
  this.dura_ISF_average = dura_ISF_average;
  this.parabola_fit_correlation = parabola_fit_correlation;
  this.parabola_fit_a0 = parabola_fit_a0;
  this.parabola_fit_a1 = parabola_fit_a1;
  this.parabola_fit_a2 = parabola_fit_a2;
  this.bg_acceleration = bg_acceleration;
}
protoOf(AutoIsfGlucoseStatusInput).n4 = function () {
  return this.glucose;
};
protoOf(AutoIsfGlucoseStatusInput).o4 = function () {
  return this.delta;
};
protoOf(AutoIsfGlucoseStatusInput).p4 = function () {
  return this.short_avgdelta;
};
protoOf(AutoIsfGlucoseStatusInput).q4 = function () {
  return this.long_avgdelta;
};
protoOf(AutoIsfGlucoseStatusInput).r4 = function () {
  return this.dura_ISF_minutes;
};
protoOf(AutoIsfGlucoseStatusInput).s4 = function () {
  return this.dura_ISF_average;
};
protoOf(AutoIsfGlucoseStatusInput).t4 = function () {
  return this.parabola_fit_correlation;
};
protoOf(AutoIsfGlucoseStatusInput).u4 = function () {
  return this.parabola_fit_a0;
};
protoOf(AutoIsfGlucoseStatusInput).v4 = function () {
  return this.parabola_fit_a1;
};
protoOf(AutoIsfGlucoseStatusInput).w4 = function () {
  return this.parabola_fit_a2;
};
protoOf(AutoIsfGlucoseStatusInput).x4 = function () {
  return this.bg_acceleration;
};
protoOf(AutoIsfGlucoseStatusInput).u2 = function () {
  return this.glucose;
};
protoOf(AutoIsfGlucoseStatusInput).v2 = function () {
  return this.delta;
};
protoOf(AutoIsfGlucoseStatusInput).w2 = function () {
  return this.short_avgdelta;
};
protoOf(AutoIsfGlucoseStatusInput).x2 = function () {
  return this.long_avgdelta;
};
protoOf(AutoIsfGlucoseStatusInput).y2 = function () {
  return this.dura_ISF_minutes;
};
protoOf(AutoIsfGlucoseStatusInput).z2 = function () {
  return this.dura_ISF_average;
};
protoOf(AutoIsfGlucoseStatusInput).a3 = function () {
  return this.parabola_fit_correlation;
};
protoOf(AutoIsfGlucoseStatusInput).b3 = function () {
  return this.parabola_fit_a0;
};
protoOf(AutoIsfGlucoseStatusInput).c3 = function () {
  return this.parabola_fit_a1;
};
protoOf(AutoIsfGlucoseStatusInput).d3 = function () {
  return this.parabola_fit_a2;
};
protoOf(AutoIsfGlucoseStatusInput).e3 = function () {
  return this.bg_acceleration;
};
protoOf(AutoIsfGlucoseStatusInput).y4 = function (glucose, delta, short_avgdelta, long_avgdelta, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration) {
  return new AutoIsfGlucoseStatusInput(glucose, delta, short_avgdelta, long_avgdelta, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration);
};
protoOf(AutoIsfGlucoseStatusInput).copy = function (glucose, delta, short_avgdelta, long_avgdelta, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration, $super) {
  glucose = glucose === VOID ? this.glucose : glucose;
  delta = delta === VOID ? this.delta : delta;
  short_avgdelta = short_avgdelta === VOID ? this.short_avgdelta : short_avgdelta;
  long_avgdelta = long_avgdelta === VOID ? this.long_avgdelta : long_avgdelta;
  dura_ISF_minutes = dura_ISF_minutes === VOID ? this.dura_ISF_minutes : dura_ISF_minutes;
  dura_ISF_average = dura_ISF_average === VOID ? this.dura_ISF_average : dura_ISF_average;
  parabola_fit_correlation = parabola_fit_correlation === VOID ? this.parabola_fit_correlation : parabola_fit_correlation;
  parabola_fit_a0 = parabola_fit_a0 === VOID ? this.parabola_fit_a0 : parabola_fit_a0;
  parabola_fit_a1 = parabola_fit_a1 === VOID ? this.parabola_fit_a1 : parabola_fit_a1;
  parabola_fit_a2 = parabola_fit_a2 === VOID ? this.parabola_fit_a2 : parabola_fit_a2;
  bg_acceleration = bg_acceleration === VOID ? this.bg_acceleration : bg_acceleration;
  return this.y4(glucose, delta, short_avgdelta, long_avgdelta, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration);
};
protoOf(AutoIsfGlucoseStatusInput).toString = function () {
  return 'AutoIsfGlucoseStatusInput(glucose=' + this.glucose + ', delta=' + this.delta + ', short_avgdelta=' + this.short_avgdelta + ', long_avgdelta=' + this.long_avgdelta + ', dura_ISF_minutes=' + this.dura_ISF_minutes + ', dura_ISF_average=' + this.dura_ISF_average + ', parabola_fit_correlation=' + this.parabola_fit_correlation + ', parabola_fit_a0=' + this.parabola_fit_a0 + ', parabola_fit_a1=' + this.parabola_fit_a1 + ', parabola_fit_a2=' + this.parabola_fit_a2 + ', bg_acceleration=' + this.bg_acceleration + ')';
};
protoOf(AutoIsfGlucoseStatusInput).hashCode = function () {
  var result = getNumberHashCode(this.glucose);
  result = imul(result, 31) + getNumberHashCode(this.delta) | 0;
  result = imul(result, 31) + getNumberHashCode(this.short_avgdelta) | 0;
  result = imul(result, 31) + getNumberHashCode(this.long_avgdelta) | 0;
  result = imul(result, 31) + getNumberHashCode(this.dura_ISF_minutes) | 0;
  result = imul(result, 31) + getNumberHashCode(this.dura_ISF_average) | 0;
  result = imul(result, 31) + getNumberHashCode(this.parabola_fit_correlation) | 0;
  result = imul(result, 31) + getNumberHashCode(this.parabola_fit_a0) | 0;
  result = imul(result, 31) + getNumberHashCode(this.parabola_fit_a1) | 0;
  result = imul(result, 31) + getNumberHashCode(this.parabola_fit_a2) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bg_acceleration) | 0;
  return result;
};
protoOf(AutoIsfGlucoseStatusInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof AutoIsfGlucoseStatusInput))
    return false;
  var tmp0_other_with_cast = other instanceof AutoIsfGlucoseStatusInput ? other : THROW_CCE();
  if (!equals(this.glucose, tmp0_other_with_cast.glucose))
    return false;
  if (!equals(this.delta, tmp0_other_with_cast.delta))
    return false;
  if (!equals(this.short_avgdelta, tmp0_other_with_cast.short_avgdelta))
    return false;
  if (!equals(this.long_avgdelta, tmp0_other_with_cast.long_avgdelta))
    return false;
  if (!equals(this.dura_ISF_minutes, tmp0_other_with_cast.dura_ISF_minutes))
    return false;
  if (!equals(this.dura_ISF_average, tmp0_other_with_cast.dura_ISF_average))
    return false;
  if (!equals(this.parabola_fit_correlation, tmp0_other_with_cast.parabola_fit_correlation))
    return false;
  if (!equals(this.parabola_fit_a0, tmp0_other_with_cast.parabola_fit_a0))
    return false;
  if (!equals(this.parabola_fit_a1, tmp0_other_with_cast.parabola_fit_a1))
    return false;
  if (!equals(this.parabola_fit_a2, tmp0_other_with_cast.parabola_fit_a2))
    return false;
  if (!equals(this.bg_acceleration, tmp0_other_with_cast.bg_acceleration))
    return false;
  return true;
};
function AutoIsfMealDataInput(carbs, mealCOB) {
  this.carbs = carbs;
  this.mealCOB = mealCOB;
}
protoOf(AutoIsfMealDataInput).z4 = function () {
  return this.carbs;
};
protoOf(AutoIsfMealDataInput).a5 = function () {
  return this.mealCOB;
};
protoOf(AutoIsfMealDataInput).u2 = function () {
  return this.carbs;
};
protoOf(AutoIsfMealDataInput).v2 = function () {
  return this.mealCOB;
};
protoOf(AutoIsfMealDataInput).b5 = function (carbs, mealCOB) {
  return new AutoIsfMealDataInput(carbs, mealCOB);
};
protoOf(AutoIsfMealDataInput).copy = function (carbs, mealCOB, $super) {
  carbs = carbs === VOID ? this.carbs : carbs;
  mealCOB = mealCOB === VOID ? this.mealCOB : mealCOB;
  return this.b5(carbs, mealCOB);
};
protoOf(AutoIsfMealDataInput).toString = function () {
  return 'AutoIsfMealDataInput(carbs=' + this.carbs + ', mealCOB=' + this.mealCOB + ')';
};
protoOf(AutoIsfMealDataInput).hashCode = function () {
  var result = getNumberHashCode(this.carbs);
  result = imul(result, 31) + getNumberHashCode(this.mealCOB) | 0;
  return result;
};
protoOf(AutoIsfMealDataInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof AutoIsfMealDataInput))
    return false;
  var tmp0_other_with_cast = other instanceof AutoIsfMealDataInput ? other : THROW_CCE();
  if (!equals(this.carbs, tmp0_other_with_cast.carbs))
    return false;
  if (!equals(this.mealCOB, tmp0_other_with_cast.mealCOB))
    return false;
  return true;
};
function AutoIsfOverlayInput(profile, glucose_status, meal_data, autosens_ratio, microBolusAllowed, current_iob, now_hour) {
  this.profile = profile;
  this.glucose_status = glucose_status;
  this.meal_data = meal_data;
  this.autosens_ratio = autosens_ratio;
  this.microBolusAllowed = microBolusAllowed;
  this.current_iob = current_iob;
  this.now_hour = now_hour;
}
protoOf(AutoIsfOverlayInput).c5 = function () {
  return this.profile;
};
protoOf(AutoIsfOverlayInput).d5 = function () {
  return this.glucose_status;
};
protoOf(AutoIsfOverlayInput).e5 = function () {
  return this.meal_data;
};
protoOf(AutoIsfOverlayInput).f5 = function () {
  return this.autosens_ratio;
};
protoOf(AutoIsfOverlayInput).g5 = function () {
  return this.microBolusAllowed;
};
protoOf(AutoIsfOverlayInput).h5 = function () {
  return this.current_iob;
};
protoOf(AutoIsfOverlayInput).i5 = function () {
  return this.now_hour;
};
protoOf(AutoIsfOverlayInput).u2 = function () {
  return this.profile;
};
protoOf(AutoIsfOverlayInput).v2 = function () {
  return this.glucose_status;
};
protoOf(AutoIsfOverlayInput).w2 = function () {
  return this.meal_data;
};
protoOf(AutoIsfOverlayInput).x2 = function () {
  return this.autosens_ratio;
};
protoOf(AutoIsfOverlayInput).y2 = function () {
  return this.microBolusAllowed;
};
protoOf(AutoIsfOverlayInput).z2 = function () {
  return this.current_iob;
};
protoOf(AutoIsfOverlayInput).a3 = function () {
  return this.now_hour;
};
protoOf(AutoIsfOverlayInput).j5 = function (profile, glucose_status, meal_data, autosens_ratio, microBolusAllowed, current_iob, now_hour) {
  return new AutoIsfOverlayInput(profile, glucose_status, meal_data, autosens_ratio, microBolusAllowed, current_iob, now_hour);
};
protoOf(AutoIsfOverlayInput).copy = function (profile, glucose_status, meal_data, autosens_ratio, microBolusAllowed, current_iob, now_hour, $super) {
  profile = profile === VOID ? this.profile : profile;
  glucose_status = glucose_status === VOID ? this.glucose_status : glucose_status;
  meal_data = meal_data === VOID ? this.meal_data : meal_data;
  autosens_ratio = autosens_ratio === VOID ? this.autosens_ratio : autosens_ratio;
  microBolusAllowed = microBolusAllowed === VOID ? this.microBolusAllowed : microBolusAllowed;
  current_iob = current_iob === VOID ? this.current_iob : current_iob;
  now_hour = now_hour === VOID ? this.now_hour : now_hour;
  return this.j5(profile, glucose_status, meal_data, autosens_ratio, microBolusAllowed, current_iob, now_hour);
};
protoOf(AutoIsfOverlayInput).toString = function () {
  return 'AutoIsfOverlayInput(profile=' + this.profile.toString() + ', glucose_status=' + this.glucose_status.toString() + ', meal_data=' + this.meal_data.toString() + ', autosens_ratio=' + this.autosens_ratio + ', microBolusAllowed=' + this.microBolusAllowed + ', current_iob=' + this.current_iob + ', now_hour=' + this.now_hour + ')';
};
protoOf(AutoIsfOverlayInput).hashCode = function () {
  var result = this.profile.hashCode();
  result = imul(result, 31) + this.glucose_status.hashCode() | 0;
  result = imul(result, 31) + this.meal_data.hashCode() | 0;
  result = imul(result, 31) + getNumberHashCode(this.autosens_ratio) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.microBolusAllowed) | 0;
  result = imul(result, 31) + getNumberHashCode(this.current_iob) | 0;
  result = imul(result, 31) + this.now_hour | 0;
  return result;
};
protoOf(AutoIsfOverlayInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof AutoIsfOverlayInput))
    return false;
  var tmp0_other_with_cast = other instanceof AutoIsfOverlayInput ? other : THROW_CCE();
  if (!this.profile.equals(tmp0_other_with_cast.profile))
    return false;
  if (!this.glucose_status.equals(tmp0_other_with_cast.glucose_status))
    return false;
  if (!this.meal_data.equals(tmp0_other_with_cast.meal_data))
    return false;
  if (!equals(this.autosens_ratio, tmp0_other_with_cast.autosens_ratio))
    return false;
  if (!(this.microBolusAllowed === tmp0_other_with_cast.microBolusAllowed))
    return false;
  if (!equals(this.current_iob, tmp0_other_with_cast.current_iob))
    return false;
  if (!(this.now_hour === tmp0_other_with_cast.now_hour))
    return false;
  return true;
};
function AutoIsfOverlayResult(variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio) {
  this.variable_sens = variable_sens;
  this.autoISF_msg = autoISF_msg;
  this.loop_wanted_smb = loop_wanted_smb;
  this.smb_ratio = smb_ratio;
  this.sensitivity_ratio = sensitivity_ratio;
  this.activity_ratio = activity_ratio;
}
protoOf(AutoIsfOverlayResult).k5 = function () {
  return this.variable_sens;
};
protoOf(AutoIsfOverlayResult).l5 = function () {
  return this.autoISF_msg;
};
protoOf(AutoIsfOverlayResult).m5 = function () {
  return this.loop_wanted_smb;
};
protoOf(AutoIsfOverlayResult).n5 = function () {
  return this.smb_ratio;
};
protoOf(AutoIsfOverlayResult).o5 = function () {
  return this.sensitivity_ratio;
};
protoOf(AutoIsfOverlayResult).p5 = function () {
  return this.activity_ratio;
};
protoOf(AutoIsfOverlayResult).u2 = function () {
  return this.variable_sens;
};
protoOf(AutoIsfOverlayResult).v2 = function () {
  return this.autoISF_msg;
};
protoOf(AutoIsfOverlayResult).w2 = function () {
  return this.loop_wanted_smb;
};
protoOf(AutoIsfOverlayResult).x2 = function () {
  return this.smb_ratio;
};
protoOf(AutoIsfOverlayResult).y2 = function () {
  return this.sensitivity_ratio;
};
protoOf(AutoIsfOverlayResult).z2 = function () {
  return this.activity_ratio;
};
protoOf(AutoIsfOverlayResult).q5 = function (variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio) {
  return new AutoIsfOverlayResult(variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio);
};
protoOf(AutoIsfOverlayResult).copy = function (variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio, $super) {
  variable_sens = variable_sens === VOID ? this.variable_sens : variable_sens;
  autoISF_msg = autoISF_msg === VOID ? this.autoISF_msg : autoISF_msg;
  loop_wanted_smb = loop_wanted_smb === VOID ? this.loop_wanted_smb : loop_wanted_smb;
  smb_ratio = smb_ratio === VOID ? this.smb_ratio : smb_ratio;
  sensitivity_ratio = sensitivity_ratio === VOID ? this.sensitivity_ratio : sensitivity_ratio;
  activity_ratio = activity_ratio === VOID ? this.activity_ratio : activity_ratio;
  return this.q5(variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio);
};
protoOf(AutoIsfOverlayResult).toString = function () {
  return 'AutoIsfOverlayResult(variable_sens=' + this.variable_sens + ', autoISF_msg=' + this.autoISF_msg + ', loop_wanted_smb=' + this.loop_wanted_smb + ', smb_ratio=' + this.smb_ratio + ', sensitivity_ratio=' + this.sensitivity_ratio + ', activity_ratio=' + this.activity_ratio + ')';
};
protoOf(AutoIsfOverlayResult).hashCode = function () {
  var result = getNumberHashCode(this.variable_sens);
  result = imul(result, 31) + getStringHashCode(this.autoISF_msg) | 0;
  result = imul(result, 31) + getStringHashCode(this.loop_wanted_smb) | 0;
  result = imul(result, 31) + getNumberHashCode(this.smb_ratio) | 0;
  result = imul(result, 31) + getNumberHashCode(this.sensitivity_ratio) | 0;
  result = imul(result, 31) + getNumberHashCode(this.activity_ratio) | 0;
  return result;
};
protoOf(AutoIsfOverlayResult).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof AutoIsfOverlayResult))
    return false;
  var tmp0_other_with_cast = other instanceof AutoIsfOverlayResult ? other : THROW_CCE();
  if (!equals(this.variable_sens, tmp0_other_with_cast.variable_sens))
    return false;
  if (!(this.autoISF_msg === tmp0_other_with_cast.autoISF_msg))
    return false;
  if (!(this.loop_wanted_smb === tmp0_other_with_cast.loop_wanted_smb))
    return false;
  if (!equals(this.smb_ratio, tmp0_other_with_cast.smb_ratio))
    return false;
  if (!equals(this.sensitivity_ratio, tmp0_other_with_cast.sensitivity_ratio))
    return false;
  if (!equals(this.activity_ratio, tmp0_other_with_cast.activity_ratio))
    return false;
  return true;
};
function computeAutoIsfOverlay(input) {
  return AutoIsfEngine_instance.a1(input);
}
//region block: init
AutoIsfEngine_instance = new AutoIsfEngine();
//endregion
//region block: exports
export {
  AutoIsfProfileInput as AutoIsfProfileInput,
  AutoIsfGlucoseStatusInput as AutoIsfGlucoseStatusInput,
  AutoIsfMealDataInput as AutoIsfMealDataInput,
  AutoIsfOverlayInput as AutoIsfOverlayInput,
  AutoIsfOverlayResult as AutoIsfOverlayResult,
  computeAutoIsfOverlay as computeAutoIsfOverlay,
};
//endregion

//# sourceMappingURL=aaps-calc-engine.mjs.map
