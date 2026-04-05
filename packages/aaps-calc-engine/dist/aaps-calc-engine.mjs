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
  getNumberHashCode2l4nbdcihl25f as getNumberHashCode,
  getStringHashCode26igk1bx568vk as getStringHashCode,
  THROW_CCE2g6jy02ryeudk as THROW_CCE,
  equals2au1ep9vhcato as equals,
  initMetadataForClassbxx6q50dy2s7 as initMetadataForClass,
  initMetadataForObject1cxne3s9w65el as initMetadataForObject,
  round2mrvepag8eey0 as round,
  isFinite2t9l5a275mxm6 as isFinite,
  indexOf1xbs558u7wr52 as indexOf,
  repeat2w4c6j8zoq09o as repeat,
  charArrayOf27f4r3dozbrk1 as charArrayOf,
  trimEndvvzjdhan75g as trimEnd,
  padEnd2jv3jyj2267cs as padEnd,
  charSequenceLength3278n89t01tmv as charSequenceLength,
  to2cs3ny02qtbcb as to,
  ArrayList_init_$Create$2rimpp4x9tjd3 as ArrayList_init_$Create$,
  throwUninitializedPropertyAccessExceptionyynx7gkm73wd as throwUninitializedPropertyAccessException,
  roundToInt1ue8x8yshtznx as roundToInt,
  replace3le3ie7l9k8aq as replace,
  IllegalStateException_init_$Create$1nm9y6jd3c9iy as IllegalStateException_init_$Create$,
  joinToString1cxrrlmo0chqs as joinToString_0,
  collectionSizeOrDefault36dulx8yinfqm as collectionSizeOrDefault,
  ArrayList_init_$Create$3m1kyiqequwm5 as ArrayList_init_$Create$_0,
  toMutableList20rdgwi7d3cwi as toMutableList,
  get_lastIndex1yw0x4k50k51w as get_lastIndex_0,
  ensureNotNull1e947j3ixpazm as ensureNotNull,
  Long2qws0ah9gnpki as Long,
  toDouble1kn912gjoizjp as toDouble,
  firstOrNull1gk7vzkf4h3nq as firstOrNull,
  copyToArray2j022khrow2yi as copyToArray,
  lines3g90sq0zeq43v as lines,
  isBlank1dvkhjjvox3p0 as isBlank,
  getBooleanHashCode1bbj3u6b3v0a7 as getBooleanHashCode,
  toString30pk9tzaqopn as toString_0,
  hashCodeq5arwsb9dgti as hashCode,
  Enum3alwj03lh1n41 as Enum,
  isCharSequence1ju9jr1w86plq as isCharSequence,
  trim11nh7r46at6sx as trim,
  coerceAtLeastklytehohcpeq as coerceAtLeast,
  noWhenBranchMatchedException2a6r7ubxgky5j as noWhenBranchMatchedException,
  coerceIn10f36k81le1mm as coerceIn,
  setOf45ia9pnfhe90 as setOf,
  fillArrayVali8eppxapiek4 as fillArrayVal,
} from './kotlin-kotlin-stdlib.mjs';
//region block: imports
var imul = Math.imul;
//endregion
//region block: pre-declaration
initMetadataForClass(AutoIsfComputation, 'AutoIsfComputation');
initMetadataForObject(AutoIsfEngine, 'AutoIsfEngine');
initMetadataForClass(DetermineBasalAutoISF, 'DetermineBasalAutoISF');
initMetadataForClass(DetermineBasalProfileInput, 'DetermineBasalProfileInput');
initMetadataForClass(DetermineBasalGlucoseStatusInput, 'DetermineBasalGlucoseStatusInput');
initMetadataForClass(DetermineBasalCurrentTempInput, 'DetermineBasalCurrentTempInput');
initMetadataForClass(DetermineBasalIobZeroTempInput, 'DetermineBasalIobZeroTempInput');
initMetadataForClass(DetermineBasalIobValueInput, 'DetermineBasalIobValueInput');
initMetadataForClass(DetermineBasalMealDataInput, 'DetermineBasalMealDataInput');
initMetadataForClass(DetermineBasalAutosensInput, 'DetermineBasalAutosensInput');
initMetadataForClass(DetermineBasalPredictions, 'DetermineBasalPredictions', DetermineBasalPredictions);
initMetadataForClass(DetermineBasalResult, 'DetermineBasalResult', DetermineBasalResult);
initMetadataForClass(DetermineBasalInput, 'DetermineBasalInput');
initMetadataForClass(ResolvedInsulinType, 'ResolvedInsulinType', VOID, Enum);
initMetadataForClass(ResolvedInsulinConfig, 'ResolvedInsulinConfig');
initMetadataForObject(IobEngine, 'IobEngine');
initMetadataForClass(BasalProfileEntry, 'BasalProfileEntry');
initMetadataForClass(IobProfile, 'IobProfile');
initMetadataForClass(IobBolus, 'IobBolus');
initMetadataForClass(IobTempBasal, 'IobTempBasal');
initMetadataForClass(IobExtendedBolus, 'IobExtendedBolus');
initMetadataForClass(IobAutosens, 'IobAutosens', IobAutosens);
initMetadataForClass(IobResult, 'IobResult');
initMetadataForClass(IobInput, 'IobInput');
initMetadataForClass(IobArrayInput, 'IobArrayInput');
initMetadataForClass(AutoIsfProfileInput, 'AutoIsfProfileInput');
initMetadataForClass(AutoIsfGlucoseStatusInput, 'AutoIsfGlucoseStatusInput');
initMetadataForClass(AutoIsfMealDataInput, 'AutoIsfMealDataInput');
initMetadataForClass(AutoIsfOverlayInput, 'AutoIsfOverlayInput');
initMetadataForClass(AutoIsfOverlayResult, 'AutoIsfOverlayResult');
initMetadataForClass(Algorithm, 'Algorithm', VOID, Enum);
initMetadataForClass(GlucoseStatus, 'GlucoseStatus');
initMetadataForClass(IobTotal, 'IobTotal');
initMetadataForClass(Predictions, 'Predictions', Predictions);
initMetadataForClass(RT, 'RT');
initMetadataForClass(ProfileUtil, 'ProfileUtil');
initMetadataForClass(BooleanKey, 'BooleanKey', VOID, Enum);
initMetadataForClass(DoubleKey, 'DoubleKey', VOID, Enum);
initMetadataForClass(CalcEnginePreferences, 'CalcEnginePreferences');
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
  builder.h4(joinToString(parts, ' ', VOID, VOID, VOID, VOID, AutoIsfEngine$appendMessage$lambda)).i4(_Char___init__impl__6a9atx(10));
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
  var whole = scaled.f1(numberToLong(factor));
  var fractional = padStart(scaled.g1(numberToLong(factor)).toString(), digits, _Char___init__impl__6a9atx(48));
  // Inline function 'kotlin.text.buildString' call
  // Inline function 'kotlin.contracts.contract' call
  // Inline function 'kotlin.apply' call
  var this_0 = StringBuilder_init_$Create$();
  // Inline function 'kotlin.contracts.contract' call
  // Inline function 'app.aaps.calc.AutoIsfEngine.formatFixed.<anonymous>' call
  if (normalized < 0) {
    this_0.i4(_Char___init__impl__6a9atx(45));
  }
  this_0.r4(whole);
  if (digits > 0) {
    this_0.i4(_Char___init__impl__6a9atx(46));
    this_0.h4(fractional);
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
  this.l6_1 = sens;
  this.m6_1 = msg;
}
protoOf(AutoIsfComputation).toString = function () {
  return 'AutoIsfComputation(sens=' + this.l6_1 + ', msg=' + this.m6_1 + ')';
};
protoOf(AutoIsfComputation).hashCode = function () {
  var result = getNumberHashCode(this.l6_1);
  result = imul(result, 31) + getStringHashCode(this.m6_1) | 0;
  return result;
};
protoOf(AutoIsfComputation).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof AutoIsfComputation))
    return false;
  var tmp0_other_with_cast = other instanceof AutoIsfComputation ? other : THROW_CCE();
  if (!equals(this.l6_1, tmp0_other_with_cast.l6_1))
    return false;
  if (!(this.m6_1 === tmp0_other_with_cast.m6_1))
    return false;
  return true;
};
function AutoIsfEngine$appendMessage$lambda(it) {
  return formatPart(AutoIsfEngine_instance, it);
}
function AutoIsfEngine() {
}
protoOf(AutoIsfEngine).n6 = function (input) {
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
  return new AutoIsfOverlayResult(autoIsfResult.l6_1, autoIsfResult.m6_1, loopWantedSmb, this.o6(profile, glucoseStatus.glucose, targetBg, loopWantedSmb), sensitivityRatio, activityRatio);
};
protoOf(AutoIsfEngine).o6 = function (profile, bg, targetBg, loopWantedSmb) {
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
function jsRound_0(value, digits) {
  digits = digits === VOID ? 0 : digits;
  if (isNaN_0(value))
    return NaN;
  // Inline function 'kotlin.math.pow' call
  var scale = Math.pow(10.0, digits);
  return round(value * scale) / scale;
}
function normalizeNegativeZero(value) {
  return value === -0.0 ? 0.0 : value;
}
function formatFixed_0(value, minDecimals, maxDecimals) {
  minDecimals = minDecimals === VOID ? 2 : minDecimals;
  maxDecimals = maxDecimals === VOID ? minDecimals : maxDecimals;
  var rounded = normalizeNegativeZero(jsRound_0(value, maxDecimals));
  if (!isFinite(rounded))
    return rounded.toString();
  var text = rounded.toString();
  var dotIndex = indexOf(text, _Char___init__impl__6a9atx(46));
  if (dotIndex === -1) {
    return minDecimals === 0 ? text : text + '.' + repeat('0', minDecimals);
  }
  // Inline function 'kotlin.text.substring' call
  // Inline function 'kotlin.js.asDynamic' call
  var whole = text.substring(0, dotIndex);
  // Inline function 'kotlin.text.substring' call
  var startIndex = dotIndex + 1 | 0;
  // Inline function 'kotlin.js.asDynamic' call
  var fraction = text.substring(startIndex);
  if (maxDecimals > minDecimals) {
    fraction = trimEnd(fraction, charArrayOf([_Char___init__impl__6a9atx(48)]));
  }
  if (fraction.length < minDecimals) {
    fraction = padEnd(fraction, minDecimals, _Char___init__impl__6a9atx(48));
  }
  var tmp;
  // Inline function 'kotlin.text.isEmpty' call
  var this_0 = fraction;
  if (charSequenceLength(this_0) === 0) {
    tmp = whole;
  } else {
    tmp = whole + '.' + fraction;
  }
  return tmp;
}
function formatWithoutZeros(value, digits) {
  digits = digits === VOID ? 2 : digits;
  var rounded = normalizeNegativeZero(jsRound_0(value, digits));
  if (!isFinite(rounded))
    return rounded.toString();
  if (rounded === numberToLong(rounded).k1())
    return numberToLong(rounded).toString();
  return trimEnd(trimEnd(rounded.toString(), charArrayOf([_Char___init__impl__6a9atx(48)])), charArrayOf([_Char___init__impl__6a9atx(46)]));
}
function localMinuteOfDay(timestampMs, timezoneOffsetMinutes) {
  var localMs = timestampMs + timezoneOffsetMinutes * 60000.0;
  var dayMs = 86400 * 1000.0;
  var normalized = (localMs % dayMs + dayMs) % dayMs;
  // Inline function 'kotlin.math.floor' call
  var x = normalized / 60000.0;
  var tmp$ret$0 = Math.floor(x);
  return numberToInt(tmp$ret$0);
}
function exponentialIob(amount, minutesAgo, diaHours, peakMinutes) {
  var end = diaHours * 60.0;
  if (minutesAgo >= end || amount === 0.0)
    return to(0.0, 0.0);
  var tau = peakMinutes * (1 - peakMinutes / end) / (1 - 2 * peakMinutes / end);
  var a = 2 * tau / end;
  var tmp = 1 - a;
  var tmp_0 = 1 + a;
  // Inline function 'kotlin.math.exp' call
  var x = -end / tau;
  var s = 1 / (tmp + tmp_0 * Math.exp(x));
  // Inline function 'kotlin.math.pow' call
  var tmp_1 = amount * (s / Math.pow(tau, 2.0)) * minutesAgo * (1 - minutesAgo / end);
  // Inline function 'kotlin.math.exp' call
  var x_0 = -minutesAgo / tau;
  var activity = tmp_1 * Math.exp(x_0);
  var tmp_2 = s * (1 - a);
  // Inline function 'kotlin.math.pow' call
  var tmp_3 = Math.pow(minutesAgo, 2.0) / (tau * end * (1 - a)) - minutesAgo / tau - 1;
  // Inline function 'kotlin.math.exp' call
  var x_1 = -minutesAgo / tau;
  var iob = amount * (1 - tmp_2 * (tmp_3 * Math.exp(x_1) + 1));
  return to(iob, activity);
}
function toFixed2(_this__u8e3s4, $this) {
  return formatFixed_0(_this__u8e3s4, 2, 3);
}
function getMaxSafeBasal($this, profile) {
  // Inline function 'kotlin.math.min' call
  var a = profile.max_basal;
  // Inline function 'kotlin.math.min' call
  var a_0 = profile.max_daily_safety_multiplier * profile.max_daily_basal;
  var b = profile.current_basal_safety_multiplier * profile.current_basal;
  var b_0 = Math.min(a_0, b);
  return Math.min(a, b_0);
}
function DetermineBasalAutoISF(profileUtil) {
  this.p6_1 = profileUtil;
  this.r6_1 = null;
  var tmp = this;
  // Inline function 'kotlin.collections.mutableListOf' call
  tmp.s6_1 = ArrayList_init_$Create$();
  var tmp_0 = this;
  // Inline function 'kotlin.collections.mutableListOf' call
  tmp_0.t6_1 = ArrayList_init_$Create$();
}
protoOf(DetermineBasalAutoISF).u6 = function () {
  var tmp = this.q6_1;
  if (!(tmp == null))
    return tmp;
  else {
    throwUninitializedPropertyAccessException('preferences');
  }
};
protoOf(DetermineBasalAutoISF).v6 = function (value) {
  return value;
};
protoOf(DetermineBasalAutoISF).w6 = function (value, digits) {
  if (isNaN_0(value))
    return NaN;
  return jsRound_0(value, digits);
};
protoOf(DetermineBasalAutoISF).x6 = function (_this__u8e3s4) {
  return formatWithoutZeros(_this__u8e3s4);
};
protoOf(DetermineBasalAutoISF).y6 = function (value) {
  return roundToInt(value);
};
protoOf(DetermineBasalAutoISF).z6 = function (targetBg, eventualBg, bgi) {
  var fiveMinBlocks = 24;
  var targetDelta = targetBg - eventualBg;
  return this.w6(bgi + targetDelta / fiveMinBlocks, 1);
};
protoOf(DetermineBasalAutoISF).a7 = function (value) {
  return replace(this.p6_1.c7(value), '-0.0', '0.0');
};
protoOf(DetermineBasalAutoISF).d7 = function (profile, microBolusAllowed, meal_data, target_bg) {
  if (!microBolusAllowed) {
    this.s6_1.e('SMB disabled (!microBolusAllowed)');
    return false;
  } else if (!profile.allowSMB_with_high_temptarget && profile.temptargetSet && target_bg > 100) {
    this.s6_1.e('SMB disabled due to high temptarget of ' + target_bg);
    return false;
  }
  if (profile.enableSMB_always) {
    this.s6_1.e('SMB enabled due to enableSMB_always');
    return true;
  }
  if (profile.enableSMB_with_COB && !(meal_data.mealCOB === 0.0)) {
    this.s6_1.e('SMB enabled for COB of ' + meal_data.mealCOB);
    return true;
  }
  if (profile.enableSMB_after_carbs && !(meal_data.carbs === 0.0)) {
    this.s6_1.e('SMB enabled for 6h after carb entry');
    return true;
  }
  if (profile.enableSMB_with_temptarget && (profile.temptargetSet && target_bg < 100)) {
    this.s6_1.e('SMB enabled for temptarget of ' + this.a7(target_bg));
    return true;
  }
  this.s6_1.e('SMB disabled (no enableSMB preferences active or no condition satisfied)');
  return false;
};
protoOf(DetermineBasalAutoISF).e7 = function (rT, msg) {
  // Inline function 'kotlin.text.isNotEmpty' call
  var this_0 = rT.b8_1.toString();
  if (charSequenceLength(this_0) > 0) {
    rT.b8_1.h4('. ');
  }
  rT.b8_1.h4(msg);
  this.s6_1.e(msg);
};
protoOf(DetermineBasalAutoISF).c8 = function (_rate, duration, profile, rT, currenttemp) {
  var maxSafeBasal = getMaxSafeBasal(this, profile);
  var rate = _rate;
  if (rate < 0)
    rate = 0.0;
  else if (rate > maxSafeBasal)
    rate = maxSafeBasal;
  var suggestedRate = this.v6(rate);
  if (currenttemp.duration > (duration - 10 | 0) && currenttemp.duration <= 120 && suggestedRate <= currenttemp.rate * 1.2 && suggestedRate >= currenttemp.rate * 0.8 && duration > 0) {
    rT.b8_1.h4(' ' + currenttemp.duration + 'm left and ' + this.x6(currenttemp.rate) + ' ~ req ' + this.x6(suggestedRate) + 'U/hr: no temp required');
    return rT;
  }
  if (suggestedRate === profile.current_basal) {
    if (profile.skip_neutral_temps) {
      if (currenttemp.duration > 0) {
        this.e7(rT, 'Suggested rate is same as profile rate, a temp basal is active, canceling current temp');
        rT.t7_1 = 0;
        rT.u7_1 = 0.0;
        return rT;
      } else {
        this.e7(rT, 'Suggested rate is same as profile rate, no temp basal is active, doing nothing');
        return rT;
      }
    } else {
      this.e7(rT, 'Setting neutral temp basal of ' + profile.current_basal + 'U/hr');
      rT.t7_1 = duration;
      rT.u7_1 = suggestedRate;
      return rT;
    }
  } else {
    rT.t7_1 = duration;
    rT.u7_1 = suggestedRate;
    return rT;
  }
};
protoOf(DetermineBasalAutoISF).d8 = function (glucose_status, currenttemp, iob_data_array, profile, autosens_data, meal_data, microBolusAllowed, currentTime, flatBGsDetected, autoIsfMode, loop_wanted_smb, profile_percentage, smb_ratio, insulinPeakTime, smb_max_range_extension, iob_threshold_percent, activity_consoleLog, auto_isf_consoleError, auto_isf_consoleLog) {
  this.s6_1.j2();
  this.s6_1.e(activity_consoleLog);
  this.t6_1.j2();
  var rT = new RT(Algorithm_AUTO_ISF_getInstance(), true, currentTime, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, this.t6_1, this.s6_1);
  var deliverAt = currentTime;
  var profile_current_basal = this.v6(profile.current_basal);
  var basal = profile_current_basal;
  var systemTime = currentTime;
  var bgTime = glucose_status.j8_1;
  // Inline function 'kotlin.Long.div' call
  var tmp$ret$0 = systemTime.e1(bgTime).k1() / 60.0;
  var minAgo = this.w6(tmp$ret$0 / 1000.0, 1);
  var bg = glucose_status.e8_1;
  var noise = glucose_status.f8_1;
  if (bg <= 10 || bg === 38.0 || noise >= 3) {
    rT.b8_1.h4('CGM is calibrating, in ??? state, or noise is high');
  }
  if (minAgo > 12 || minAgo < -5) {
    rT.b8_1.h4('If current system time ' + systemTime.toString() + ' is correct, then BG data is too old. The last BG data was read ' + minAgo + 'm ago at ' + bgTime.toString());
  } else if (bg > 60 && flatBGsDetected) {
    rT.b8_1.h4('Error: CGM data is unchanged for the past ~45m');
  }
  if (bg <= 10 || bg === 38.0 || noise >= 3 || minAgo > 12 || minAgo < -5 || (bg > 60 && flatBGsDetected)) {
    if (currenttemp.rate > basal) {
      rT.b8_1.h4('. Replacing high temp basal of ' + currenttemp.rate + ' with neutral temp of ' + basal);
      rT.r7_1 = deliverAt;
      rT.t7_1 = 30;
      rT.u7_1 = basal;
      return rT;
    } else if (currenttemp.rate === 0.0 && currenttemp.duration > 30) {
      rT.b8_1.h4('. Shortening ' + currenttemp.duration + 'm long zero temp to 30m. ');
      rT.r7_1 = deliverAt;
      rT.t7_1 = 30;
      rT.u7_1 = 0.0;
      return rT;
    } else {
      rT.b8_1.h4('. Temp ' + currenttemp.rate + ' <= current basal ' + this.w6(basal, 2) + 'U/hr; doing nothing. ');
      return rT;
    }
  }
  var max_iob = profile.max_iob;
  var target_bg = (profile.min_bg + profile.max_bg) / 2;
  var min_bg = profile.min_bg;
  var max_bg = profile.max_bg;
  var activityRatio = this.u6().k8(DoubleKey_ActivityMonitorRatio_getInstance());
  var stepActivityDetected = this.u6().l8(BooleanKey_ActivityMonitorStepsActive_getInstance());
  var stepInactivityDetected = this.u6().l8(BooleanKey_ActivityMonitorStepsInactive_getInstance());
  var sensitivityRatio = 1.0;
  var normalTarget = 100;
  var exerciseModeActive = (profile.exercise_mode || profile.high_temptarget_raises_sensitivity) && profile.temptargetSet && target_bg > normalTarget;
  var resistanceModeActive = profile.low_temptarget_lowers_sensitivity && profile.temptargetSet && target_bg < normalTarget;
  var mgdlHalfBasalTarget = profile.half_basal_exercise_target * (profile.out_units === 'mmol/L' ? 18.018 : 1.0);
  if (exerciseModeActive || resistanceModeActive || stepActivityDetected || stepInactivityDetected) {
    if (exerciseModeActive || resistanceModeActive) {
      // Inline function 'kotlin.math.min' call
      var b = profile.autosens_max;
      var resistanceMax = Math.min(1.5, b);
      var c = mgdlHalfBasalTarget - normalTarget;
      if (c * (c + target_bg - normalTarget) <= 0.0) {
        sensitivityRatio = resistanceMax;
      } else {
        sensitivityRatio = c / (c + target_bg - normalTarget);
        // Inline function 'kotlin.math.min' call
        var a = sensitivityRatio;
        sensitivityRatio = Math.min(a, resistanceMax);
        sensitivityRatio = this.w6(sensitivityRatio, 2);
      }
      this.s6_1.e('Sensitivity ratio set to ' + sensitivityRatio + ' based on temp target of ' + target_bg + '; ');
    } else if (stepActivityDetected) {
      sensitivityRatio = activityRatio;
    } else if (stepInactivityDetected) {
      sensitivityRatio = activityRatio;
    }
  } else {
    this.s6_1.e('Sensitivity ratio unchanged: 1.0');
    sensitivityRatio = autosens_data.ratio;
    this.s6_1.e('Autosens ratio: ' + sensitivityRatio + '; ');
  }
  var iobTH_reduction_ratio = 1.0;
  if (!(iob_threshold_percent === 100)) {
    iobTH_reduction_ratio = profile_percentage / 100.0 * sensitivityRatio;
  }
  basal = profile.current_basal * sensitivityRatio;
  basal = this.v6(basal);
  if (!(basal === profile_current_basal))
    this.s6_1.e('adjusting basal from ' + profile_current_basal + ' to ' + basal + ';');
  else
    this.s6_1.e('Basal unchanged: ' + basal + ';');
  if (!profile.temptargetSet) {
    if (profile.sensitivity_raises_target && autosens_data.ratio < 1 || (profile.resistance_lowers_target && autosens_data.ratio > 1)) {
      min_bg = this.w6((min_bg - 60) / autosens_data.ratio, 0) + 60;
      max_bg = this.w6((max_bg - 60) / autosens_data.ratio, 0) + 60;
      var new_target_bg = this.w6((target_bg - 60) / autosens_data.ratio, 0) + 60;
      // Inline function 'kotlin.math.max' call
      var b_0 = new_target_bg;
      new_target_bg = Math.max(80.0, b_0);
      if (target_bg === new_target_bg)
        this.s6_1.e('target_bg unchanged: ' + new_target_bg + '; ');
      else
        this.s6_1.e('target_bg from ' + target_bg + ' to ' + new_target_bg + '; ');
      target_bg = new_target_bg;
    }
  }
  var iobArray = iob_data_array;
  var iob_data = iobArray[0];
  var tick;
  var tmp;
  if (glucose_status.g8_1 > -0.5) {
    tmp = '+' + this.y6(glucose_status.g8_1);
  } else {
    tmp = this.y6(glucose_status.g8_1).toString();
  }
  tick = tmp;
  // Inline function 'kotlin.math.min' call
  var a_0 = glucose_status.g8_1;
  var b_1 = glucose_status.h8_1;
  var minDelta = Math.min(a_0, b_1);
  // Inline function 'kotlin.math.min' call
  var a_1 = glucose_status.h8_1;
  var b_2 = glucose_status.i8_1;
  var minAvgDelta = Math.min(a_1, b_2);
  // Inline function 'kotlin.math.max' call
  var a_2 = glucose_status.g8_1;
  // Inline function 'kotlin.math.max' call
  var a_3 = glucose_status.h8_1;
  var b_3 = glucose_status.i8_1;
  var b_4 = Math.max(a_3, b_3);
  var maxDelta = Math.max(a_2, b_4);
  var profile_sens = this.w6(profile.sens, 1);
  var adjusted_sens = this.w6(profile.sens / sensitivityRatio, 1);
  if (!(adjusted_sens === profile_sens)) {
    this.s6_1.e('ISF from ' + profile_sens + ' to ' + adjusted_sens);
  } else {
    this.s6_1.e('ISF unchanged: ' + adjusted_sens);
  }
  var tmp_0;
  if (autoIsfMode) {
    tmp_0 = profile.variable_sens;
  } else {
    tmp_0 = adjusted_sens;
  }
  var sens = tmp_0;
  this.s6_1.e('CR: ' + profile.carb_ratio);
  if (autoIsfMode) {
    this.s6_1.e('----------------------------------');
    this.s6_1.e('start AutoISF ' + profile.autoISF_version);
    this.s6_1.e('----------------------------------');
    this.s6_1.u1(auto_isf_consoleLog);
    this.s6_1.u1(auto_isf_consoleError);
  }
  var iobTHtolerance = 130.0;
  var iobTHvirtual = iob_threshold_percent * iobTHtolerance / 10000.0 * profile.max_iob * iobTH_reduction_ratio;
  var enableSMB = false;
  if (microBolusAllowed && !(loop_wanted_smb === 'AAPS')) {
    if (loop_wanted_smb === 'enforced' || loop_wanted_smb === 'fullLoop') {
      enableSMB = true;
    }
  } else {
    enableSMB = this.d7(profile, microBolusAllowed, meal_data, target_bg);
  }
  var bgi = this.w6(-iob_data.n8_1 * sens * 5, 2);
  var deviation = this.y6(6 * (minDelta - bgi));
  if (deviation < 0) {
    deviation = this.y6(6 * (minAvgDelta - bgi));
    if (deviation < 0) {
      deviation = this.y6(6 * (glucose_status.i8_1 - bgi));
    }
  }
  var tmp_1;
  if (autoIsfMode) {
    tmp_1 = this.w6(bg - iob_data.m8_1 * sens, 0);
  } else {
    var tmp_2;
    if (iob_data.m8_1 > 0) {
      tmp_2 = this.w6(bg - iob_data.m8_1 * sens, 0);
    } else {
      // Inline function 'kotlin.math.min' call
      var b_5 = profile.sens;
      var tmp$ret$8 = Math.min(sens, b_5);
      tmp_2 = this.w6(bg - iob_data.m8_1 * tmp$ret$8, 0);
    }
    tmp_1 = tmp_2;
  }
  var naive_eventualBG = tmp_1;
  var eventualBG = naive_eventualBG + deviation;
  if (bg > max_bg && profile.adv_target_adjustments && !profile.temptargetSet) {
    // Inline function 'kotlin.math.max' call
    var b_6 = min_bg - (bg - min_bg) / 3.0;
    var tmp$ret$9 = Math.max(80.0, b_6);
    var adjustedMinBG = this.w6(tmp$ret$9, 0);
    // Inline function 'kotlin.math.max' call
    var b_7 = target_bg - (bg - target_bg) / 3.0;
    var tmp$ret$10 = Math.max(80.0, b_7);
    var adjustedTargetBG = this.w6(tmp$ret$10, 0);
    // Inline function 'kotlin.math.max' call
    var b_8 = max_bg - (bg - max_bg) / 3.0;
    var tmp$ret$11 = Math.max(80.0, b_8);
    var adjustedMaxBG = this.w6(tmp$ret$11, 0);
    if (eventualBG > adjustedMinBG && naive_eventualBG > adjustedMinBG && min_bg > adjustedMinBG) {
      this.s6_1.e('Adjusting targets for high BG: min_bg from ' + min_bg + ' to ' + adjustedMinBG + '; ');
      min_bg = adjustedMinBG;
    } else {
      this.s6_1.e('min_bg unchanged: ' + min_bg + '; ');
    }
    if (eventualBG > adjustedTargetBG && naive_eventualBG > adjustedTargetBG && target_bg > adjustedTargetBG) {
      this.s6_1.e('target_bg from ' + target_bg + ' to ' + adjustedTargetBG + '; ');
      target_bg = adjustedTargetBG;
    } else {
      this.s6_1.e('target_bg unchanged: ' + target_bg + '; ');
    }
    if (eventualBG > adjustedMaxBG && naive_eventualBG > adjustedMaxBG && max_bg > adjustedMaxBG) {
      this.s6_1.e('max_bg from ' + max_bg + ' to ' + adjustedMaxBG);
      max_bg = adjustedMaxBG;
    } else {
      this.s6_1.e('max_bg unchanged: ' + max_bg);
    }
  }
  var expectedDelta = this.z6(target_bg, eventualBG, bgi);
  var threshold = min_bg - 0.5 * (min_bg - 40);
  var tmp0_algorithm = Algorithm_AUTO_ISF_getInstance();
  var tmp1_eventualBG = eventualBG;
  var tmp2_targetBG = target_bg;
  var tmp3_sensitivityRatio = sensitivityRatio;
  var tmp4_consoleLog = this.t6_1;
  var tmp5_consoleError = this.s6_1;
  var tmp6_variable_sens = profile.variable_sens;
  rT = new RT(tmp0_algorithm, true, currentTime, VOID, bg, tick, tmp1_eventualBG, tmp2_targetBG, 0.0, VOID, VOID, VOID, deliverAt, tmp3_sensitivityRatio, VOID, VOID, VOID, VOID, VOID, tmp6_variable_sens, tmp4_consoleLog, tmp5_consoleError);
  // Inline function 'kotlin.collections.mutableListOf' call
  var COBpredBGs = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.mutableListOf' call
  var aCOBpredBGs = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.mutableListOf' call
  var IOBpredBGs = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.mutableListOf' call
  var UAMpredBGs = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.mutableListOf' call
  var ZTpredBGs = ArrayList_init_$Create$();
  COBpredBGs.e(bg);
  aCOBpredBGs.e(bg);
  IOBpredBGs.e(bg);
  ZTpredBGs.e(bg);
  UAMpredBGs.e(bg);
  var enableUAM = profile.enableUAM;
  var ci;
  var cid;
  ci = this.w6(minDelta - bgi, 1);
  var uci = this.w6(minDelta - bgi, 1);
  var csf = sens / profile.carb_ratio;
  this.s6_1.e('profile.sens: ' + profile.sens + ', sens: ' + sens + ', CSF: ' + csf);
  var maxCarbAbsorptionRate = 30;
  var maxCI = this.w6(maxCarbAbsorptionRate * csf * 5 / 60, 1);
  if (ci > maxCI) {
    this.s6_1.e('Limiting carb impact from ' + ci + ' to ' + maxCI + ' mg/dL/5m ( ' + maxCarbAbsorptionRate + ' g/h )');
    ci = maxCI;
  }
  var remainingCATimeMin = 3.0;
  remainingCATimeMin = remainingCATimeMin / sensitivityRatio;
  var assumedCarbAbsorptionRate = 20;
  var remainingCATime = remainingCATimeMin;
  if (!(meal_data.carbs === 0.0)) {
    // Inline function 'kotlin.math.max' call
    var a_4 = remainingCATimeMin;
    var b_9 = meal_data.mealCOB / assumedCarbAbsorptionRate;
    remainingCATimeMin = Math.max(a_4, b_9);
    // Inline function 'kotlin.Long.minus' call
    var other = meal_data.lastCarbTime;
    var tmp$ret$18 = systemTime.k1() - other;
    var lastCarbAge = this.y6(tmp$ret$18 / 60000.0);
    var fractionCOBAbsorbed = (meal_data.carbs - meal_data.mealCOB) / meal_data.carbs;
    remainingCATime = remainingCATimeMin + 1.5 * lastCarbAge / 60;
    remainingCATime = this.w6(remainingCATime, 1);
    this.s6_1.e('Last carbs ' + lastCarbAge + 'minutes ago; remainingCATime:' + remainingCATime + 'hours;' + this.y6(fractionCOBAbsorbed * 100) + '% carbs absorbed');
  }
  // Inline function 'kotlin.math.max' call
  var b_10 = ci / 5 * 60 * remainingCATime / 2;
  var totalCI = Math.max(0.0, b_10);
  var totalCA = totalCI / csf;
  var remainingCarbsCap;
  // Inline function 'kotlin.math.min' call
  var b_11 = profile.remainingCarbsCap;
  remainingCarbsCap = Math.min(90, b_11);
  // Inline function 'kotlin.math.max' call
  var b_12 = meal_data.mealCOB - totalCA;
  var remainingCarbs = Math.max(0.0, b_12);
  // Inline function 'kotlin.math.min' call
  var b_13 = remainingCarbs;
  remainingCarbs = Math.min(remainingCarbsCap, b_13);
  var remainingCIpeak = remainingCarbs * csf * 5 / 60 / (remainingCATime / 2);
  var slopeFromMaxDeviation = this.w6(meal_data.slopeFromMaxDeviation, 2);
  var slopeFromMinDeviation = this.w6(meal_data.slopeFromMinDeviation, 2);
  // Inline function 'kotlin.math.min' call
  var b_14 = -slopeFromMinDeviation / 3;
  var slopeFromDeviations = Math.min(slopeFromMaxDeviation, b_14);
  var aci = 10;
  if (ci === 0.0) {
    cid = 0.0;
  } else {
    // Inline function 'kotlin.math.min' call
    var a_5 = remainingCATime * 60 / 5 / 2;
    // Inline function 'kotlin.math.max' call
    var b_15 = meal_data.mealCOB * csf / ci;
    var b_16 = Math.max(0.0, b_15);
    cid = Math.min(a_5, b_16);
  }
  // Inline function 'kotlin.math.max' call
  var b_17 = meal_data.mealCOB * csf / aci;
  var acid = Math.max(0.0, b_17);
  this.s6_1.e('Carb Impact: ' + ci + ' mg/dL per 5m; CI Duration: ' + this.w6(cid * 5 / 60 * 2, 1) + ' hours; remaining CI (~2h peak): ' + this.w6(remainingCIpeak, 1) + ' mg/dL per 5m');
  var minIOBPredBG = 999.0;
  var minCOBPredBG = 999.0;
  var minUAMPredBG = 999.0;
  var minGuardBG;
  var minCOBGuardBG = 999.0;
  var minUAMGuardBG = 999.0;
  var minIOBGuardBG = 999.0;
  var minZTGuardBG = 999.0;
  var minPredBG;
  var avgPredBG;
  var IOBpredBG = eventualBG;
  var maxIOBPredBG = bg;
  var maxCOBPredBG = bg;
  var lastIOBpredBG;
  var lastCOBpredBG = null;
  var lastUAMpredBG = null;
  var UAMduration = 0.0;
  var remainingCItotal = 0.0;
  // Inline function 'kotlin.collections.mutableListOf' call
  var remainingCIs = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.mutableListOf' call
  var predCIs = ArrayList_init_$Create$();
  var UAMpredBG = null;
  var COBpredBG = null;
  var aCOBpredBG;
  // Inline function 'kotlin.collections.forEach' call
  var inductionVariable = 0;
  var last = iobArray.length;
  while (inductionVariable < last) {
    var element = iobArray[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
    var predBGI = this.w6(-element.n8_1 * sens * 5, 2);
    var IOBpredBGI = predBGI;
    var tmp0_elvis_lhs = element.o8_1;
    var tmp_3;
    if (tmp0_elvis_lhs == null) {
      var message = 'iobTick.iobWithZeroTemp missing';
      throw IllegalStateException_init_$Create$(toString(message));
    } else {
      tmp_3 = tmp0_elvis_lhs;
    }
    var iobWithZeroTemp = tmp_3;
    var predZTBGI = this.w6(-iobWithZeroTemp.n8_1 * sens * 5, 2);
    var predUAMBGI = predBGI;
    var tmp_4 = ci;
    // Inline function 'kotlin.math.min' call
    var b_18 = IOBpredBGs.i() / (60.0 / 5.0);
    var predDev = tmp_4 * (1 - Math.min(1.0, b_18));
    IOBpredBG = IOBpredBGs.j(IOBpredBGs.i() - 1 | 0) + IOBpredBGI + predDev;
    var ZTpredBG = ZTpredBGs.j(ZTpredBGs.i() - 1 | 0) + predZTBGI;
    // Inline function 'kotlin.math.max' call
    // Inline function 'kotlin.math.max' call
    var b_19 = ci;
    var tmp_5 = Math.max(0.0, b_19);
    var tmp_6 = COBpredBGs.i();
    // Inline function 'kotlin.math.max' call
    var a_6 = cid * 2;
    var b_20 = tmp_5 * (1 - tmp_6 / Math.max(a_6, 1.0));
    var predCI = Math.max(0.0, b_20);
    // Inline function 'kotlin.math.max' call
    // Inline function 'kotlin.math.max' call
    var tmp_7 = Math.max(0, aci);
    var tmp_8 = COBpredBGs.i();
    // Inline function 'kotlin.math.max' call
    var a_7 = acid * 2;
    var b_21 = tmp_7 * (1 - tmp_8 / Math.max(a_7, 1.0));
    var predACI = Math.max(0.0, b_21);
    // Inline function 'kotlin.math.min' call
    var a_8 = COBpredBGs.i();
    var b_22 = remainingCATime * 12 - COBpredBGs.i();
    var intervals = Math.min(a_8, b_22);
    // Inline function 'kotlin.math.max' call
    var b_23 = intervals / (remainingCATime / 2 * 12) * remainingCIpeak;
    var remainingCI = Math.max(0.0, b_23);
    remainingCItotal = remainingCItotal + (predCI + remainingCI);
    remainingCIs.e(this.y6(remainingCI));
    predCIs.e(this.y6(predCI));
    var tmp_9 = COBpredBGs.j(COBpredBGs.i() - 1 | 0) + predBGI;
    // Inline function 'kotlin.math.min' call
    COBpredBG = tmp_9 + Math.min(0.0, predDev) + predCI + remainingCI;
    var tmp_10 = aCOBpredBGs.j(aCOBpredBGs.i() - 1 | 0) + predBGI;
    // Inline function 'kotlin.math.min' call
    aCOBpredBG = tmp_10 + Math.min(0.0, predDev) + predACI;
    // Inline function 'kotlin.math.max' call
    var b_24 = uci + UAMpredBGs.i() * slopeFromDeviations;
    var predUCIslope = Math.max(0.0, b_24);
    // Inline function 'kotlin.math.max' call
    var tmp_11 = UAMpredBGs.i();
    // Inline function 'kotlin.math.max' call
    var a_9 = 3.0 * 60 / 5;
    var b_25 = uci * (1 - tmp_11 / Math.max(a_9, 1.0));
    var predUCImax = Math.max(0.0, b_25);
    // Inline function 'kotlin.math.min' call
    var predUCI = Math.min(predUCIslope, predUCImax);
    if (predUCI > 0) {
      UAMduration = this.w6(imul(UAMpredBGs.i() + 1 | 0, 5) / 60.0, 1);
    }
    var tmp_12 = UAMpredBGs.j(UAMpredBGs.i() - 1 | 0) + predUAMBGI;
    // Inline function 'kotlin.math.min' call
    UAMpredBG = tmp_12 + Math.min(0.0, predDev) + predUCI;
    if (IOBpredBGs.i() < 48) {
      IOBpredBGs.e(IOBpredBG);
    }
    if (COBpredBGs.i() < 48) {
      COBpredBGs.e(COBpredBG);
    }
    if (aCOBpredBGs.i() < 48) {
      aCOBpredBGs.e(aCOBpredBG);
    }
    if (UAMpredBGs.i() < 48) {
      UAMpredBGs.e(UAMpredBG);
    }
    if (ZTpredBGs.i() < 48) {
      ZTpredBGs.e(ZTpredBG);
    }
    if (COBpredBG < minCOBGuardBG)
      minCOBGuardBG = this.y6(COBpredBG);
    if (UAMpredBG < minUAMGuardBG)
      minUAMGuardBG = this.y6(UAMpredBG);
    if (IOBpredBG < minIOBGuardBG)
      minIOBGuardBG = IOBpredBG;
    if (ZTpredBG < minZTGuardBG)
      minZTGuardBG = this.w6(ZTpredBG, 0);
    var insulinPeak5m = insulinPeakTime / 60.0 * 12.0;
    if (IOBpredBGs.i() > insulinPeak5m && IOBpredBG < minIOBPredBG)
      minIOBPredBG = this.w6(IOBpredBG, 0);
    if (IOBpredBG > maxIOBPredBG)
      maxIOBPredBG = IOBpredBG;
    if ((!(cid === 0.0) || remainingCIpeak > 0) && COBpredBGs.i() > insulinPeak5m && COBpredBG < minCOBPredBG)
      minCOBPredBG = this.w6(COBpredBG, 0);
    if ((!(cid === 0.0) || remainingCIpeak > 0) && COBpredBG > maxIOBPredBG)
      maxCOBPredBG = COBpredBG;
    if (enableUAM && UAMpredBGs.i() > 12 && UAMpredBG < minUAMPredBG)
      minUAMPredBG = this.w6(UAMpredBG, 0);
  }
  if (meal_data.mealCOB > 0) {
    this.s6_1.e('predCIs (mg/dL/5m):' + joinToString_0(predCIs, ' '));
    this.s6_1.e('remainingCIs:      ' + joinToString_0(remainingCIs, ' '));
  }
  rT.v7_1 = new Predictions();
  // Inline function 'kotlin.collections.map' call
  var this_0 = IOBpredBGs;
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_0, 10));
  var tmp0_iterator = this_0.f();
  while (tmp0_iterator.g()) {
    var item = tmp0_iterator.h();
    // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
    // Inline function 'kotlin.math.min' call
    // Inline function 'kotlin.math.max' call
    var b_26 = Math.max(39.0, item);
    var tmp$ret$46 = Math.min(401.0, b_26);
    var tmp$ret$47 = this.w6(tmp$ret$46, 0);
    destination.e(tmp$ret$47);
  }
  IOBpredBGs = toMutableList(destination);
  var inductionVariable_0 = IOBpredBGs.i() - 1 | 0;
  if (13 <= inductionVariable_0)
    $l$loop: do {
      var i = inductionVariable_0;
      inductionVariable_0 = inductionVariable_0 + -1 | 0;
      if (!(IOBpredBGs.j(i - 1 | 0) === IOBpredBGs.j(i)))
        break $l$loop;
      else
        IOBpredBGs.b2(get_lastIndex_0(IOBpredBGs));
    }
     while (13 <= inductionVariable_0);
  var tmp7_safe_receiver = rT.v7_1;
  if (tmp7_safe_receiver == null)
    null;
  else {
    var tmp_13 = tmp7_safe_receiver;
    // Inline function 'kotlin.collections.map' call
    var this_1 = IOBpredBGs;
    // Inline function 'kotlin.collections.mapTo' call
    var destination_0 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_1, 10));
    var tmp0_iterator_0 = this_1.f();
    while (tmp0_iterator_0.g()) {
      var item_0 = tmp0_iterator_0.h();
      // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
      var tmp$ret$50 = numberToInt(item_0);
      destination_0.e(tmp$ret$50);
    }
    tmp_13.q8_1 = destination_0;
  }
  lastIOBpredBG = this.y6(IOBpredBGs.j(IOBpredBGs.i() - 1 | 0));
  // Inline function 'kotlin.collections.map' call
  var this_2 = ZTpredBGs;
  // Inline function 'kotlin.collections.mapTo' call
  var destination_1 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_2, 10));
  var tmp0_iterator_1 = this_2.f();
  while (tmp0_iterator_1.g()) {
    var item_1 = tmp0_iterator_1.h();
    // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
    // Inline function 'kotlin.math.min' call
    // Inline function 'kotlin.math.max' call
    var b_27 = Math.max(39.0, item_1);
    var tmp$ret$54 = Math.min(401.0, b_27);
    var tmp$ret$55 = this.w6(tmp$ret$54, 0);
    destination_1.e(tmp$ret$55);
  }
  ZTpredBGs = toMutableList(destination_1);
  var inductionVariable_1 = ZTpredBGs.i() - 1 | 0;
  if (7 <= inductionVariable_1)
    $l$loop_0: do {
      var i_0 = inductionVariable_1;
      inductionVariable_1 = inductionVariable_1 + -1 | 0;
      if (ZTpredBGs.j(i_0 - 1 | 0) >= ZTpredBGs.j(i_0) || ZTpredBGs.j(i_0) <= target_bg)
        break $l$loop_0;
      else
        ZTpredBGs.b2(get_lastIndex_0(ZTpredBGs));
    }
     while (7 <= inductionVariable_1);
  var tmp8_safe_receiver = rT.v7_1;
  if (tmp8_safe_receiver == null)
    null;
  else {
    var tmp_14 = tmp8_safe_receiver;
    // Inline function 'kotlin.collections.map' call
    var this_3 = ZTpredBGs;
    // Inline function 'kotlin.collections.mapTo' call
    var destination_2 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_3, 10));
    var tmp0_iterator_2 = this_3.f();
    while (tmp0_iterator_2.g()) {
      var item_2 = tmp0_iterator_2.h();
      // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
      var tmp$ret$58 = numberToInt(item_2);
      destination_2.e(tmp$ret$58);
    }
    tmp_14.r8_1 = destination_2;
  }
  if (meal_data.mealCOB > 0) {
    // Inline function 'kotlin.collections.map' call
    var this_4 = aCOBpredBGs;
    // Inline function 'kotlin.collections.mapTo' call
    var destination_3 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_4, 10));
    var tmp0_iterator_3 = this_4.f();
    while (tmp0_iterator_3.g()) {
      var item_3 = tmp0_iterator_3.h();
      // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
      // Inline function 'kotlin.math.min' call
      // Inline function 'kotlin.math.max' call
      var b_28 = Math.max(39.0, item_3);
      var tmp$ret$62 = Math.min(401.0, b_28);
      var tmp$ret$63 = this.w6(tmp$ret$62, 0);
      destination_3.e(tmp$ret$63);
    }
    aCOBpredBGs = toMutableList(destination_3);
    var inductionVariable_2 = aCOBpredBGs.i() - 1 | 0;
    if (13 <= inductionVariable_2)
      $l$loop_1: do {
        var i_1 = inductionVariable_2;
        inductionVariable_2 = inductionVariable_2 + -1 | 0;
        if (!(aCOBpredBGs.j(i_1 - 1 | 0) === aCOBpredBGs.j(i_1)))
          break $l$loop_1;
        else
          aCOBpredBGs.b2(get_lastIndex_0(aCOBpredBGs));
      }
       while (13 <= inductionVariable_2);
  }
  if (meal_data.mealCOB > 0 && (ci > 0 || remainingCIpeak > 0)) {
    // Inline function 'kotlin.collections.map' call
    var this_5 = COBpredBGs;
    // Inline function 'kotlin.collections.mapTo' call
    var destination_4 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_5, 10));
    var tmp0_iterator_4 = this_5.f();
    while (tmp0_iterator_4.g()) {
      var item_4 = tmp0_iterator_4.h();
      // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
      // Inline function 'kotlin.math.min' call
      // Inline function 'kotlin.math.max' call
      var b_29 = Math.max(39.0, item_4);
      var tmp$ret$67 = Math.min(401.0, b_29);
      var tmp$ret$68 = this.w6(tmp$ret$67, 0);
      destination_4.e(tmp$ret$68);
    }
    COBpredBGs = toMutableList(destination_4);
    var inductionVariable_3 = COBpredBGs.i() - 1 | 0;
    if (13 <= inductionVariable_3)
      $l$loop_2: do {
        var i_2 = inductionVariable_3;
        inductionVariable_3 = inductionVariable_3 + -1 | 0;
        if (!(COBpredBGs.j(i_2 - 1 | 0) === COBpredBGs.j(i_2)))
          break $l$loop_2;
        else
          COBpredBGs.b2(get_lastIndex_0(COBpredBGs));
      }
       while (13 <= inductionVariable_3);
    var tmp9_safe_receiver = rT.v7_1;
    if (tmp9_safe_receiver == null)
      null;
    else {
      var tmp_15 = tmp9_safe_receiver;
      // Inline function 'kotlin.collections.map' call
      var this_6 = COBpredBGs;
      // Inline function 'kotlin.collections.mapTo' call
      var destination_5 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_6, 10));
      var tmp0_iterator_5 = this_6.f();
      while (tmp0_iterator_5.g()) {
        var item_5 = tmp0_iterator_5.h();
        // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
        var tmp$ret$71 = numberToInt(item_5);
        destination_5.e(tmp$ret$71);
      }
      tmp_15.s8_1 = destination_5;
    }
    lastCOBpredBG = COBpredBGs.j(COBpredBGs.i() - 1 | 0);
    // Inline function 'kotlin.math.max' call
    var a_10 = eventualBG;
    var b_30 = this.w6(COBpredBGs.j(COBpredBGs.i() - 1 | 0), 0);
    eventualBG = Math.max(a_10, b_30);
  }
  if (ci > 0 || remainingCIpeak > 0) {
    if (enableUAM) {
      // Inline function 'kotlin.collections.map' call
      var this_7 = UAMpredBGs;
      // Inline function 'kotlin.collections.mapTo' call
      var destination_6 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_7, 10));
      var tmp0_iterator_6 = this_7.f();
      while (tmp0_iterator_6.g()) {
        var item_6 = tmp0_iterator_6.h();
        // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
        // Inline function 'kotlin.math.min' call
        // Inline function 'kotlin.math.max' call
        var b_31 = Math.max(39.0, item_6);
        var tmp$ret$76 = Math.min(401.0, b_31);
        var tmp$ret$77 = this.w6(tmp$ret$76, 0);
        destination_6.e(tmp$ret$77);
      }
      UAMpredBGs = toMutableList(destination_6);
      var inductionVariable_4 = UAMpredBGs.i() - 1 | 0;
      if (13 <= inductionVariable_4)
        $l$loop_3: do {
          var i_3 = inductionVariable_4;
          inductionVariable_4 = inductionVariable_4 + -1 | 0;
          if (!(UAMpredBGs.j(i_3 - 1 | 0) === UAMpredBGs.j(i_3)))
            break $l$loop_3;
          else
            UAMpredBGs.b2(get_lastIndex_0(UAMpredBGs));
        }
         while (13 <= inductionVariable_4);
      var tmp10_safe_receiver = rT.v7_1;
      if (tmp10_safe_receiver == null)
        null;
      else {
        var tmp_16 = tmp10_safe_receiver;
        // Inline function 'kotlin.collections.map' call
        var this_8 = UAMpredBGs;
        // Inline function 'kotlin.collections.mapTo' call
        var destination_7 = ArrayList_init_$Create$_0(collectionSizeOrDefault(this_8, 10));
        var tmp0_iterator_7 = this_8.f();
        while (tmp0_iterator_7.g()) {
          var item_7 = tmp0_iterator_7.h();
          // Inline function 'app.aaps.calc.DetermineBasalAutoISF.determine_basal.<anonymous>' call
          var tmp$ret$80 = numberToInt(item_7);
          destination_7.e(tmp$ret$80);
        }
        tmp_16.t8_1 = destination_7;
      }
      lastUAMpredBG = UAMpredBGs.j(UAMpredBGs.i() - 1 | 0);
      // Inline function 'kotlin.math.max' call
      var a_11 = eventualBG;
      var b_32 = this.w6(UAMpredBGs.j(UAMpredBGs.i() - 1 | 0), 0);
      eventualBG = Math.max(a_11, b_32);
    }
    rT.l7_1 = eventualBG;
  }
  this.s6_1.e('UAM Impact: ' + uci + ' mg/dL per 5m; UAM Duration: ' + UAMduration + ' hours');
  this.s6_1.e('EventualBG is ' + eventualBG + ' ;');
  // Inline function 'kotlin.math.max' call
  var b_33 = minIOBPredBG;
  minIOBPredBG = Math.max(39.0, b_33);
  // Inline function 'kotlin.math.max' call
  var b_34 = minCOBPredBG;
  minCOBPredBG = Math.max(39.0, b_34);
  // Inline function 'kotlin.math.max' call
  var b_35 = minUAMPredBG;
  minUAMPredBG = Math.max(39.0, b_35);
  minPredBG = this.w6(minIOBPredBG, 0);
  var fractionCarbsLeft = meal_data.mealCOB / meal_data.carbs;
  if (minUAMPredBG < 999 && minCOBPredBG < 999) {
    avgPredBG = this.w6((1 - fractionCarbsLeft) * ensureNotNull(UAMpredBG) + fractionCarbsLeft * ensureNotNull(COBpredBG), 0);
  } else if (minCOBPredBG < 999) {
    avgPredBG = this.w6((IOBpredBG + ensureNotNull(COBpredBG)) / 2.0, 0);
  } else if (minUAMPredBG < 999) {
    avgPredBG = this.w6((IOBpredBG + ensureNotNull(UAMpredBG)) / 2.0, 0);
  } else {
    avgPredBG = this.w6(IOBpredBG, 0);
  }
  if (minZTGuardBG > avgPredBG) {
    avgPredBG = minZTGuardBG;
  }
  if (cid > 0.0 || remainingCIpeak > 0) {
    if (enableUAM) {
      minGuardBG = fractionCarbsLeft * minCOBGuardBG + (1 - fractionCarbsLeft) * minUAMGuardBG;
    } else {
      minGuardBG = minCOBGuardBG;
    }
  } else if (enableUAM) {
    minGuardBG = minUAMGuardBG;
  } else {
    minGuardBG = minIOBGuardBG;
  }
  minGuardBG = this.w6(minGuardBG, 0);
  var minZTUAMPredBG = minUAMPredBG;
  if (minZTGuardBG < threshold) {
    minZTUAMPredBG = (minUAMPredBG + minZTGuardBG) / 2.0;
  } else if (minZTGuardBG < target_bg) {
    var blendPct = (minZTGuardBG - threshold) / (target_bg - threshold);
    var blendedMinZTGuardBG = minUAMPredBG * blendPct + minZTGuardBG * (1 - blendPct);
    minZTUAMPredBG = (minUAMPredBG + blendedMinZTGuardBG) / 2.0;
  } else if (minZTGuardBG > minUAMPredBG) {
    minZTUAMPredBG = (minUAMPredBG + minZTGuardBG) / 2.0;
  }
  minZTUAMPredBG = this.w6(minZTUAMPredBG, 0);
  if (!(meal_data.carbs === 0.0)) {
    if (!enableUAM && minCOBPredBG < 999) {
      // Inline function 'kotlin.math.max' call
      var a_12 = minIOBPredBG;
      var b_36 = minCOBPredBG;
      var tmp$ret$87 = Math.max(a_12, b_36);
      minPredBG = this.w6(tmp$ret$87, 0);
    } else if (minCOBPredBG < 999) {
      var blendedMinPredBG = fractionCarbsLeft * minCOBPredBG + (1 - fractionCarbsLeft) * minZTUAMPredBG;
      // Inline function 'kotlin.math.max' call
      var a_13 = minIOBPredBG;
      // Inline function 'kotlin.math.max' call
      var a_14 = minCOBPredBG;
      var b_37 = Math.max(a_14, blendedMinPredBG);
      var tmp$ret$89 = Math.max(a_13, b_37);
      minPredBG = this.w6(tmp$ret$89, 0);
    } else if (enableUAM) {
      minPredBG = minZTUAMPredBG;
    } else {
      minPredBG = minGuardBG;
    }
  } else if (enableUAM) {
    // Inline function 'kotlin.math.max' call
    var a_15 = minIOBPredBG;
    var b_38 = minZTUAMPredBG;
    var tmp$ret$90 = Math.max(a_15, b_38);
    minPredBG = this.w6(tmp$ret$90, 0);
  }
  // Inline function 'kotlin.math.min' call
  var a_16 = minPredBG;
  var b_39 = avgPredBG;
  minPredBG = Math.min(a_16, b_39);
  this.s6_1.e('minPredBG: ' + minPredBG + ' minIOBPredBG: ' + minIOBPredBG + ' minZTGuardBG: ' + minZTGuardBG);
  if (minCOBPredBG < 999) {
    this.s6_1.e(' minCOBPredBG: ' + minCOBPredBG);
  }
  if (minUAMPredBG < 999) {
    this.s6_1.e(' minUAMPredBG: ' + minUAMPredBG);
  }
  this.s6_1.e(' avgPredBG: ' + avgPredBG + ' COB: ' + meal_data.mealCOB + ' / ' + meal_data.carbs);
  if (maxCOBPredBG > bg) {
    // Inline function 'kotlin.math.min' call
    var a_17 = minPredBG;
    var b_40 = maxCOBPredBG;
    minPredBG = Math.min(a_17, b_40);
  }
  rT.w7_1 = meal_data.mealCOB;
  rT.x7_1 = iob_data.m8_1;
  rT.b8_1.h4('COB: ' + this.x6(this.w6(meal_data.mealCOB, 1)) + ', Dev: ' + this.a7(deviation) + ', BGI: ' + this.a7(bgi) + ', ISF: ' + this.a7(sens) + ', CR: ' + this.x6(this.w6(profile.carb_ratio, 2)) + ', Target: ' + this.a7(target_bg) + ', minPredBG ' + this.a7(minPredBG) + ', minGuardBG ' + this.a7(minGuardBG) + ', IOBpredBG ' + this.a7(lastIOBpredBG));
  if (!(lastCOBpredBG == null)) {
    rT.b8_1.h4(', COBpredBG ' + this.a7(lastCOBpredBG));
  }
  if (!(lastUAMpredBG == null)) {
    rT.b8_1.h4(', UAMpredBG ' + this.a7(lastUAMpredBG));
  }
  rT.b8_1.h4('; ');
  var carbsReqBG = naive_eventualBG;
  if (carbsReqBG < 40) {
    // Inline function 'kotlin.math.min' call
    var a_18 = minGuardBG;
    var b_41 = carbsReqBG;
    carbsReqBG = Math.min(a_18, b_41);
  }
  var bgUndershoot = threshold - carbsReqBG;
  var minutesAboveMinBG = 240;
  var minutesAboveThreshold = 240;
  if (meal_data.mealCOB > 0 && (ci > 0 || remainingCIpeak > 0)) {
    var inductionVariable_5 = 0;
    var last_0 = COBpredBGs.i() - 1 | 0;
    if (inductionVariable_5 <= last_0)
      $l$loop_4: do {
        var i_4 = inductionVariable_5;
        inductionVariable_5 = inductionVariable_5 + 1 | 0;
        if (COBpredBGs.j(i_4) < min_bg) {
          minutesAboveMinBG = imul(5, i_4);
          break $l$loop_4;
        }
      }
       while (inductionVariable_5 <= last_0);
    var inductionVariable_6 = 0;
    var last_1 = COBpredBGs.i() - 1 | 0;
    if (inductionVariable_6 <= last_1)
      $l$loop_5: do {
        var i_5 = inductionVariable_6;
        inductionVariable_6 = inductionVariable_6 + 1 | 0;
        if (COBpredBGs.j(i_5) < threshold) {
          minutesAboveThreshold = imul(5, i_5);
          break $l$loop_5;
        }
      }
       while (inductionVariable_6 <= last_1);
  } else {
    var inductionVariable_7 = 0;
    var last_2 = IOBpredBGs.i() - 1 | 0;
    if (inductionVariable_7 <= last_2)
      $l$loop_6: do {
        var i_6 = inductionVariable_7;
        inductionVariable_7 = inductionVariable_7 + 1 | 0;
        if (IOBpredBGs.j(i_6) < min_bg) {
          minutesAboveMinBG = imul(5, i_6);
          break $l$loop_6;
        }
      }
       while (inductionVariable_7 <= last_2);
    var inductionVariable_8 = 0;
    var last_3 = IOBpredBGs.i() - 1 | 0;
    if (inductionVariable_8 <= last_3)
      $l$loop_7: do {
        var i_7 = inductionVariable_8;
        inductionVariable_8 = inductionVariable_8 + 1 | 0;
        if (IOBpredBGs.j(i_7) < threshold) {
          minutesAboveThreshold = imul(5, i_7);
          break $l$loop_7;
        }
      }
       while (inductionVariable_8 <= last_3);
  }
  if (enableSMB && minGuardBG < threshold) {
    this.s6_1.e('minGuardBG ' + this.a7(minGuardBG) + ' projected below ' + this.a7(threshold) + ' - disabling SMB');
    enableSMB = false;
  }
  var maxDeltaPercentage = 0.2;
  if (loop_wanted_smb === 'fullLoop') {
    maxDeltaPercentage = 0.3;
  }
  if (maxDelta > maxDeltaPercentage * bg) {
    this.s6_1.e('maxDelta ' + this.a7(maxDelta) + ' > ' + 100 * maxDeltaPercentage + '% of BG ' + this.a7(bg) + ' - disabling SMB');
    rT.b8_1.h4('maxDelta ' + this.a7(maxDelta) + ' > ' + 100 * maxDeltaPercentage + '% of BG ' + this.a7(bg) + ': SMB disabled; ');
    enableSMB = false;
  }
  this.s6_1.e('BG projected to remain above ' + this.a7(min_bg) + ' for ' + minutesAboveMinBG + ' minutes');
  if (minutesAboveThreshold < 240 || minutesAboveMinBG < 60) {
    this.s6_1.e('BG projected to remain above ' + this.a7(threshold) + ' for ' + minutesAboveThreshold + ' minutes');
  }
  var zeroTempDuration = minutesAboveThreshold;
  var zeroTempEffectDouble = profile.current_basal * sens * zeroTempDuration / 60;
  // Inline function 'kotlin.math.max' call
  var b_42 = meal_data.mealCOB - 0.25 * meal_data.carbs;
  var COBforCarbsReq = Math.max(0.0, b_42);
  var carbsReq = this.y6((bgUndershoot - zeroTempEffectDouble) / csf - COBforCarbsReq);
  var zeroTempEffect = this.y6(zeroTempEffectDouble);
  this.s6_1.e('naive_eventualBG: ' + naive_eventualBG + ' bgUndershoot: ' + bgUndershoot + ' zeroTempDuration ' + zeroTempDuration + ' zeroTempEffect: ' + zeroTempEffect + ' carbsReq: ' + carbsReq);
  if (carbsReq >= profile.carbsReqThreshold && minutesAboveThreshold <= 45) {
    rT.o7_1 = carbsReq;
    rT.p7_1 = minutesAboveThreshold;
    rT.b8_1.h4('' + carbsReq + " add'l carbs req w/in " + minutesAboveThreshold + 'm; ');
  }
  if (bg < threshold && iob_data.m8_1 < -profile.current_basal * 20 / 60 && minDelta > 0 && minDelta > expectedDelta) {
    rT.b8_1.h4('IOB ' + iob_data.m8_1 + ' < ' + this.w6(-profile.current_basal * 20 / 60, 2));
    rT.b8_1.h4(' and minDelta ' + this.a7(minDelta) + ' > expectedDelta ' + this.a7(expectedDelta) + '; ');
  } else if (bg < threshold || minGuardBG < threshold) {
    rT.b8_1.h4('minGuardBG ' + this.a7(minGuardBG) + ' < ' + this.a7(threshold));
    bgUndershoot = target_bg - minGuardBG;
    var worstCaseInsulinReq = bgUndershoot / sens;
    var durationReq = this.y6(60 * worstCaseInsulinReq / profile.current_basal);
    durationReq = imul(this.y6(durationReq / 30.0), 30);
    // Inline function 'kotlin.math.min' call
    // Inline function 'kotlin.math.max' call
    var b_43 = durationReq;
    var b_44 = Math.max(30, b_43);
    durationReq = Math.min(120, b_44);
    return this.c8(0.0, durationReq, profile, rT, currenttemp);
  }
  var tmp11_elvis_lhs = this.r6_1;
  var tmp_17;
  if (tmp11_elvis_lhs == null) {
    var tmp12_elvis_lhs = rT.r7_1;
    tmp_17 = (tmp12_elvis_lhs == null ? currentTime : tmp12_elvis_lhs).f1(new Long(60000, 0)).g1(new Long(60, 0)).j1();
  } else {
    tmp_17 = tmp11_elvis_lhs;
  }
  var minutes = tmp_17;
  if (profile.skip_neutral_temps && minutes >= 55) {
    rT.b8_1.h4('; Canceling temp at ' + minutes + 'm past the hour. ');
    return this.c8(0.0, 0, profile, rT, currenttemp);
  }
  if (eventualBG < min_bg) {
    rT.b8_1.h4('Eventual BG ' + this.a7(eventualBG) + ' < ' + this.a7(min_bg));
    if (minDelta > expectedDelta && minDelta > 0 && carbsReq === 0) {
      if (naive_eventualBG < 40) {
        rT.b8_1.h4(', naive_eventualBG < 40. ');
        return this.c8(0.0, 30, profile, rT, currenttemp);
      }
      if (glucose_status.g8_1 > minDelta) {
        rT.b8_1.h4(', but Delta ' + this.a7(toDouble(tick)) + ' > expectedDelta ' + this.a7(expectedDelta));
      } else {
        rT.b8_1.h4(', but Min. Delta ' + toFixed2(minDelta, this) + ' > Exp. Delta ' + this.a7(expectedDelta));
      }
      if (currenttemp.duration > 15 && this.v6(basal) === this.v6(currenttemp.rate)) {
        rT.b8_1.h4(', temp ' + currenttemp.rate + ' ~ req ' + this.x6(this.w6(basal, 2)) + 'U/hr. ');
        return rT;
      } else {
        rT.b8_1.h4('; setting current basal of ' + this.w6(basal, 2) + ' as temp. ');
        return this.c8(basal, 30, profile, rT, currenttemp);
      }
    }
    // Inline function 'kotlin.math.min' call
    var b_45 = (eventualBG - target_bg) / sens;
    var insulinReq = 2 * Math.min(0.0, b_45);
    insulinReq = this.w6(insulinReq, 2);
    // Inline function 'kotlin.math.min' call
    var b_46 = (naive_eventualBG - target_bg) / sens;
    var naiveInsulinReq = Math.min(0.0, b_46);
    naiveInsulinReq = this.w6(naiveInsulinReq, 2);
    if (minDelta < 0 && minDelta > expectedDelta) {
      var newinsulinReq = this.w6(insulinReq * (minDelta / expectedDelta), 2);
      insulinReq = newinsulinReq;
    }
    var rate = basal + 2 * insulinReq;
    rate = this.v6(rate);
    var insulinScheduled = currenttemp.duration * (currenttemp.rate - basal) / 60;
    // Inline function 'kotlin.math.min' call
    var a_19 = insulinReq;
    var b_47 = naiveInsulinReq;
    var minInsulinReq = Math.min(a_19, b_47);
    if (insulinScheduled < minInsulinReq - basal * 0.3) {
      rT.b8_1.h4(', ' + currenttemp.duration + 'm@' + toFixed2(currenttemp.rate, this) + ' is a lot less than needed. ');
      return this.c8(rate, 30, profile, rT, currenttemp);
    }
    if (currenttemp.duration > 5 && rate >= currenttemp.rate * 0.8) {
      rT.b8_1.h4(', temp ' + currenttemp.rate + ' ~< req ' + this.w6(rate, 2) + 'U/hr. ');
      return rT;
    } else {
      if (rate <= 0) {
        bgUndershoot = target_bg - naive_eventualBG;
        var worstCaseInsulinReq_0 = bgUndershoot / sens;
        var durationReq_0 = this.y6(60 * worstCaseInsulinReq_0 / profile.current_basal);
        if (durationReq_0 < 0) {
          durationReq_0 = 0;
        } else {
          durationReq_0 = imul(this.y6(durationReq_0 / 30.0), 30);
          // Inline function 'kotlin.math.min' call
          // Inline function 'kotlin.math.max' call
          var b_48 = durationReq_0;
          var b_49 = Math.max(0, b_48);
          durationReq_0 = Math.min(120, b_49);
        }
        if (durationReq_0 > 0) {
          rT.b8_1.h4(', setting ' + durationReq_0 + 'm zero temp. ');
          return this.c8(rate, durationReq_0, profile, rT, currenttemp);
        }
      } else {
        rT.b8_1.h4(', setting ' + this.w6(rate, 2) + 'U/hr. ');
      }
      return this.c8(rate, 30, profile, rT, currenttemp);
    }
  }
  if (minDelta < expectedDelta) {
    if (!(microBolusAllowed && enableSMB)) {
      if (glucose_status.g8_1 < minDelta) {
        rT.b8_1.h4('Eventual BG ' + this.a7(eventualBG) + ' > ' + this.a7(min_bg) + ' but Delta ' + this.a7(toDouble(tick)) + ' < Exp. Delta ' + this.a7(expectedDelta));
      } else {
        rT.b8_1.h4('Eventual BG ' + this.a7(eventualBG) + ' > ' + this.a7(min_bg) + ' but Min. Delta ' + toFixed2(minDelta, this) + ' < Exp. Delta ' + this.a7(expectedDelta));
      }
      if (currenttemp.duration > 15 && this.v6(basal) === this.v6(currenttemp.rate)) {
        rT.b8_1.h4(', temp ' + currenttemp.rate + ' ~ req ' + this.x6(this.w6(basal, 2)) + 'U/hr. ');
        return rT;
      } else {
        rT.b8_1.h4('; setting current basal of ' + this.w6(basal, 2) + ' as temp. ');
        return this.c8(basal, 30, profile, rT, currenttemp);
      }
    }
  }
  // Inline function 'kotlin.math.min' call
  var a_20 = eventualBG;
  var b_50 = minPredBG;
  if (Math.min(a_20, b_50) < max_bg) {
    if (!(microBolusAllowed && enableSMB)) {
      rT.b8_1.h4(this.a7(eventualBG) + '-' + this.a7(minPredBG) + ' in range: no temp required');
      if (currenttemp.duration > 15 && this.v6(basal) === this.v6(currenttemp.rate)) {
        rT.b8_1.h4(', temp ' + currenttemp.rate + ' ~ req ' + this.x6(this.w6(basal, 2)) + 'U/hr. ');
        return rT;
      } else {
        rT.b8_1.h4('; setting current basal of ' + this.w6(basal, 2) + ' as temp. ');
        return this.c8(basal, 30, profile, rT, currenttemp);
      }
    }
  }
  if (eventualBG >= max_bg) {
    rT.b8_1.h4('Eventual BG ' + this.a7(eventualBG) + ' >= ' + this.a7(max_bg) + ', ');
  }
  if (iob_data.m8_1 > max_iob) {
    rT.b8_1.h4('IOB ' + this.w6(iob_data.m8_1, 2) + ' > max_iob ' + max_iob);
    if (currenttemp.duration > 15 && this.v6(basal) === this.v6(currenttemp.rate)) {
      rT.b8_1.h4(', temp ' + currenttemp.rate + ' ~ req ' + this.x6(this.w6(basal, 2)) + 'U/hr. ');
      return rT;
    } else {
      rT.b8_1.h4('; setting current basal of ' + this.w6(basal, 2) + ' as temp. ');
      return this.c8(basal, 30, profile, rT, currenttemp);
    }
  } else {
    // Inline function 'kotlin.math.min' call
    var a_21 = minPredBG;
    var b_51 = eventualBG;
    var tmp$ret$103 = Math.min(a_21, b_51);
    var insulinReq_0 = this.w6((tmp$ret$103 - target_bg) / sens, 2);
    if (insulinReq_0 > max_iob - iob_data.m8_1) {
      rT.b8_1.h4('max_iob ' + max_iob + ', ');
      insulinReq_0 = max_iob - iob_data.m8_1;
    }
    var rate_0 = basal + 2 * insulinReq_0;
    rate_0 = this.v6(rate_0);
    insulinReq_0 = this.w6(insulinReq_0, 3);
    rT.n7_1 = insulinReq_0;
    var maxBolus;
    if (microBolusAllowed && enableSMB && bg > threshold) {
      var mealInsulinReq = this.w6(meal_data.mealCOB / profile.carb_ratio, 3);
      var smb_max_range = smb_max_range_extension;
      if (iob_data.m8_1 > mealInsulinReq && iob_data.m8_1 > 0) {
        this.s6_1.e('IOB ' + iob_data.m8_1 + ' > COB ' + meal_data.mealCOB + '; mealInsulinReq = ' + mealInsulinReq);
        this.s6_1.e('profile.maxUAMSMBBasalMinutes: ' + profile.maxUAMSMBBasalMinutes + ' profile.current_basal: ' + profile.current_basal);
        maxBolus = this.w6(smb_max_range * profile.current_basal * profile.maxUAMSMBBasalMinutes / 60, 1);
      } else {
        this.s6_1.e('profile.maxSMBBasalMinutes: ' + profile.maxSMBBasalMinutes + ' profile.current_basal: ' + profile.current_basal);
        maxBolus = this.w6(smb_max_range * profile.current_basal * profile.maxSMBBasalMinutes / 60, 1);
      }
      var roundSMBTo = 1 / profile.bolus_increment;
      // Inline function 'kotlin.math.floor' call
      // Inline function 'kotlin.math.min' call
      var a_22 = insulinReq_0 / 2;
      var b_52 = maxBolus;
      var x = Math.min(a_22, b_52) * roundSMBTo;
      var microBolus = Math.floor(x) / roundSMBTo;
      if (autoIsfMode) {
        // Inline function 'kotlin.math.min' call
        var a_23 = insulinReq_0 * smb_ratio;
        var b_53 = maxBolus;
        microBolus = Math.min(a_23, b_53);
        if (microBolus > iobTHvirtual - iob_data.m8_1 && (loop_wanted_smb === 'fullLoop' || loop_wanted_smb === 'enforced')) {
          microBolus = iobTHvirtual - iob_data.m8_1;
          this.s6_1.e('Full loop capped SMB at ' + this.w6(microBolus, 2) + ' to not exceed ' + iobTHtolerance + '% of effective iobTH ' + this.w6(iobTHvirtual / iobTHtolerance * 100, 2) + 'U');
        }
        // Inline function 'kotlin.math.floor' call
        var x_0 = microBolus * roundSMBTo;
        microBolus = Math.floor(x_0) / roundSMBTo;
      }
      var smbTarget = target_bg;
      var worstCaseInsulinReq_1 = (smbTarget - (naive_eventualBG + minIOBPredBG) / 2.0) / sens;
      var durationReq_1 = this.y6(60 * worstCaseInsulinReq_1 / profile.current_basal);
      if (insulinReq_0 > 0 && microBolus < profile.bolus_increment) {
        durationReq_1 = 0;
      }
      var smbLowTempReq = 0.0;
      if (durationReq_1 <= 0) {
        durationReq_1 = 0;
      } else if (durationReq_1 >= 30) {
        durationReq_1 = imul(this.y6(durationReq_1 / 30.0), 30);
        // Inline function 'kotlin.math.min' call
        // Inline function 'kotlin.math.max' call
        var b_54 = durationReq_1;
        var b_55 = Math.max(0, b_54);
        durationReq_1 = Math.min(60, b_55);
      } else {
        smbLowTempReq = this.w6(basal * durationReq_1 / 30.0, 2);
        durationReq_1 = 30;
      }
      rT.b8_1.h4(' insulinReq ' + insulinReq_0);
      if (microBolus >= maxBolus) {
        rT.b8_1.h4('; maxBolus ' + maxBolus);
      }
      if (durationReq_1 > 0) {
        rT.b8_1.h4('; setting ' + durationReq_1 + 'm low temp of ' + smbLowTempReq + 'U/h');
      }
      rT.b8_1.h4('. ');
      // Inline function 'kotlin.Long.div' call
      var lastBolusAge = systemTime.e1(iob_data.p8_1).k1() / 1000.0;
      // Inline function 'kotlin.math.min' call
      // Inline function 'kotlin.math.max' call
      var b_56 = profile.SMBInterval;
      var b_57 = Math.max(1, b_56);
      var SMBInterval = Math.min(10, b_57) * 60.0;
      this.s6_1.e('naive_eventualBG ' + naive_eventualBG + ',' + durationReq_1 + 'm ' + smbLowTempReq + 'U/h temp needed; last bolus ' + this.w6(lastBolusAge / 60.0, 1) + 'm ago; maxBolus: ' + maxBolus);
      if (lastBolusAge > SMBInterval - 6.0) {
        if (microBolus > 0) {
          rT.q7_1 = microBolus;
          rT.b8_1.h4('Microbolusing ' + microBolus + 'U. ');
        }
      } else {
        var nextBolusMins = (SMBInterval - lastBolusAge) / 60.0;
        var nextBolusSeconds = (SMBInterval - lastBolusAge) % 60;
        var waitingSeconds = this.w6(nextBolusSeconds, 0) % 60;
        var waitingMins = this.w6(nextBolusMins - waitingSeconds / 60.0, 0);
        rT.b8_1.h4('Waiting ' + this.x6(waitingMins) + 'm ' + this.x6(waitingSeconds) + 's to microbolus again.');
      }
      if (durationReq_1 > 0) {
        rT.u7_1 = smbLowTempReq;
        rT.t7_1 = durationReq_1;
        return rT;
      }
    }
    var maxSafeBasal = getMaxSafeBasal(this, profile);
    if (rate_0 > maxSafeBasal) {
      rT.b8_1.h4('adj. req. rate: ' + this.w6(rate_0, 2) + ' to maxSafeBasal: ' + this.x6(maxSafeBasal) + ', ');
      rate_0 = this.v6(maxSafeBasal);
    }
    var insulinScheduled_0 = currenttemp.duration * (currenttemp.rate - basal) / 60;
    if (insulinScheduled_0 >= insulinReq_0 * 2) {
      rT.b8_1.h4('' + currenttemp.duration + 'm@' + toFixed2(currenttemp.rate, this) + ' > 2 * insulinReq. Setting temp basal of ' + this.w6(rate_0, 2) + 'U/hr. ');
      return this.c8(rate_0, 30, profile, rT, currenttemp);
    }
    if (currenttemp.duration === 0) {
      rT.b8_1.h4('no temp, setting ' + this.x6(this.w6(rate_0, 2)) + 'U/hr. ');
      return this.c8(rate_0, 30, profile, rT, currenttemp);
    }
    if (currenttemp.duration > 5 && this.v6(rate_0) <= this.v6(currenttemp.rate)) {
      rT.b8_1.h4('temp ' + toFixed2(currenttemp.rate, this) + ' >~ req ' + this.x6(this.w6(rate_0, 2)) + 'U/hr. ');
      return rT;
    }
    rT.b8_1.h4('temp ' + toFixed2(currenttemp.rate, this) + ' < ' + this.x6(this.w6(rate_0, 2)) + 'U/hr. ');
    return this.c8(rate_0, 30, profile, rT, currenttemp);
  }
};
function computeDetermineBasalAutoIsf(input) {
  var insulinConfig = resolveInsulinConfig_0(input.profile);
  var predictionPeakMinutes = predictionPeakDelayMinutes(insulinConfig);
  var tmp = AutoIsfEngine_instance;
  var tmp_0 = new AutoIsfProfileInput(input.profile.min_bg, input.profile.max_bg, input.profile.target_bg, input.profile.sens, input.profile.max_iob, input.profile.temptargetSet, input.profile.out_units, input.profile.enable_autoISF, input.profile.enableSMB_EvenOn_OddOff_always, input.profile.iob_threshold_percent, input.profile.profile_percentage, input.profile.high_temptarget_raises_sensitivity, input.profile.low_temptarget_lowers_sensitivity, input.profile.sensitivity_raises_target, input.profile.resistance_lowers_target, input.profile.exercise_mode, input.profile.autosens_max, input.profile.half_basal_exercise_target, input.profile.activity_detection, input.profile.recentSteps5Minutes, input.profile.recentSteps10Minutes, input.profile.recentSteps15Minutes, input.profile.recentSteps30Minutes, input.profile.recentSteps60Minutes, input.profile.phone_moved, input.profile.time_since_start, input.profile.activity_scale_factor, input.profile.inactivity_scale_factor, input.profile.ignore_inactivity_overnight, input.profile.inactivity_idle_start, input.profile.inactivity_idle_end, input.profile.autoISF_version, input.profile.autoISF_max, input.profile.autoISF_min, input.profile.bgAccel_ISF_weight, input.profile.bgBrake_ISF_weight, input.profile.pp_ISF_weight, input.profile.lower_ISFrange_weight, input.profile.higher_ISFrange_weight, input.profile.dura_ISF_weight, input.profile.smb_delivery_ratio, input.profile.smb_delivery_ratio_min, input.profile.smb_delivery_ratio_max, input.profile.smb_delivery_ratio_bg_range);
  var tmp_1 = new AutoIsfGlucoseStatusInput(input.glucose_status.glucose, input.glucose_status.delta, input.glucose_status.short_avgdelta, input.glucose_status.long_avgdelta, input.glucose_status.dura_ISF_minutes, input.glucose_status.dura_ISF_average, input.glucose_status.parabola_fit_correlation, input.glucose_status.parabola_fit_a0, input.glucose_status.parabola_fit_a1, input.glucose_status.parabola_fit_a2, input.glucose_status.bg_acceleration);
  var tmp_2 = new AutoIsfMealDataInput(input.meal_data.carbs, input.meal_data.mealCOB);
  var tmp0_safe_receiver = firstOrNull(input.iob_data_array);
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.iob;
  var overlay = tmp.n6(new AutoIsfOverlayInput(tmp_0, tmp_1, tmp_2, input.autosens_data.ratio, input.microBolusAllowed, tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs, input.currentHour));
  var profile = input.profile.copy(VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, overlay.variable_sens);
  // Inline function 'kotlin.apply' call
  var this_0 = new DetermineBasalAutoISF(new ProfileUtil(profile.out_units));
  // Inline function 'kotlin.contracts.contract' call
  // Inline function 'app.aaps.calc.computeDetermineBasalAutoIsf.<anonymous>' call
  this_0.q6_1 = new CalcEnginePreferences(overlay.activity_ratio, overlay.activity_ratio < 1.0, overlay.activity_ratio > 1.0);
  this_0.r6_1 = input.currentMinute;
  var determineBasal = this_0;
  var tmp_3 = toCompat(input.glucose_status);
  // Inline function 'kotlin.collections.toTypedArray' call
  // Inline function 'kotlin.collections.map' call
  var this_1 = input.iob_data_array;
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList_init_$Create$_0(this_1.length);
  var inductionVariable = 0;
  var last = this_1.length;
  while (inductionVariable < last) {
    var item = this_1[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    // Inline function 'app.aaps.calc.computeDetermineBasalAutoIsf.<anonymous>' call
    var tmp$ret$1 = toCompat_0(item);
    destination.e(tmp$ret$1);
  }
  var tmp_4 = copyToArray(destination);
  var tmp_5 = numberToLong(input.currentTime);
  // Inline function 'kotlin.collections.mutableListOf' call
  var tmp_6 = ArrayList_init_$Create$();
  // Inline function 'kotlin.collections.filter' call
  // Inline function 'kotlin.collections.filterTo' call
  var this_2 = lines(overlay.autoISF_msg);
  var destination_0 = ArrayList_init_$Create$();
  var tmp0_iterator = this_2.f();
  while (tmp0_iterator.g()) {
    var element = tmp0_iterator.h();
    // Inline function 'app.aaps.calc.computeDetermineBasalAutoIsf.<anonymous>' call
    // Inline function 'kotlin.text.isNotBlank' call
    if (!isBlank(element)) {
      destination_0.e(element);
    }
  }
  var result = determineBasal.d8(tmp_3, input.currenttemp, tmp_4, profile, input.autosens_data, input.meal_data, input.microBolusAllowed, tmp_5, input.flatBGsDetected, profile.enable_autoISF, overlay.loop_wanted_smb, profile.profile_percentage, overlay.smb_ratio, predictionPeakMinutes, profile.smb_max_range_extension, profile.iob_threshold_percent, '', tmp_6, toMutableList(destination_0));
  return toDetermineBasalResult(result, overlay.autoISF_msg);
}
function toCompat(_this__u8e3s4) {
  return new GlucoseStatus(_this__u8e3s4.glucose, _this__u8e3s4.noise, _this__u8e3s4.delta, _this__u8e3s4.short_avgdelta, _this__u8e3s4.long_avgdelta, numberToLong(_this__u8e3s4.date));
}
function toCompat_0(_this__u8e3s4) {
  var tmp0_safe_receiver = _this__u8e3s4.iobWithZeroTemp;
  return new IobTotal(_this__u8e3s4.iob, _this__u8e3s4.activity, tmp0_safe_receiver == null ? null : toCompat_1(tmp0_safe_receiver), numberToLong(_this__u8e3s4.lastBolusTime));
}
function toCompat_1(_this__u8e3s4) {
  return new IobTotal(_this__u8e3s4.iob, _this__u8e3s4.activity, VOID, numberToLong(_this__u8e3s4.lastBolusTime));
}
function toDetermineBasalResult(_this__u8e3s4, autoIsfMessage) {
  var tmp = _this__u8e3s4.i7_1;
  var tmp_0 = _this__u8e3s4.j7_1;
  var tmp_1 = _this__u8e3s4.k7_1;
  var tmp_2 = _this__u8e3s4.l7_1;
  var tmp_3 = _this__u8e3s4.m7_1;
  var tmp_4 = _this__u8e3s4.n7_1;
  var tmp_5 = _this__u8e3s4.o7_1;
  var tmp_6 = _this__u8e3s4.p7_1;
  var tmp_7 = _this__u8e3s4.q7_1;
  var tmp0_safe_receiver = _this__u8e3s4.r7_1;
  var tmp_8 = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.k1();
  var tmp_9 = _this__u8e3s4.s7_1;
  var tmp_10 = _this__u8e3s4.t7_1;
  var tmp_11 = _this__u8e3s4.u7_1;
  var tmp1_safe_receiver = _this__u8e3s4.v7_1;
  var tmp_12 = tmp1_safe_receiver == null ? null : toDetermineBasalPredictions(tmp1_safe_receiver);
  var tmp_13 = _this__u8e3s4.w7_1;
  var tmp_14 = _this__u8e3s4.x7_1;
  var tmp_15 = _this__u8e3s4.y7_1;
  var tmp_16 = _this__u8e3s4.b8_1.toString();
  // Inline function 'kotlin.collections.toTypedArray' call
  // Inline function 'kotlin.collections.filter' call
  // Inline function 'kotlin.collections.filterTo' call
  var this_0 = _this__u8e3s4.z7_1;
  var destination = ArrayList_init_$Create$();
  var tmp0_iterator = this_0.f();
  while (tmp0_iterator.g()) {
    var element = tmp0_iterator.h();
    // Inline function 'app.aaps.calc.toDetermineBasalResult.<anonymous>' call
    // Inline function 'kotlin.text.isNotBlank' call
    if (!isBlank(element)) {
      destination.e(element);
    }
  }
  var tmp_17 = copyToArray(destination);
  // Inline function 'kotlin.collections.toTypedArray' call
  // Inline function 'kotlin.collections.filter' call
  // Inline function 'kotlin.collections.filterTo' call
  var this_1 = _this__u8e3s4.a8_1;
  var destination_0 = ArrayList_init_$Create$();
  var tmp0_iterator_0 = this_1.f();
  while (tmp0_iterator_0.g()) {
    var element_0 = tmp0_iterator_0.h();
    // Inline function 'app.aaps.calc.toDetermineBasalResult.<anonymous>' call
    // Inline function 'kotlin.text.isNotBlank' call
    if (!isBlank(element_0)) {
      destination_0.e(element_0);
    }
  }
  var tmp$ret$9 = copyToArray(destination_0);
  return new DetermineBasalResult(_this__u8e3s4.f7_1.v_1, tmp, tmp_0, tmp_1, tmp_2, tmp_3, tmp_4, tmp_5, tmp_6, tmp_7, tmp_8, tmp_9, tmp_10, tmp_11, tmp_12, tmp_13, tmp_14, tmp_15, tmp_16, autoIsfMessage, tmp_17, tmp$ret$9);
}
function toDetermineBasalPredictions(_this__u8e3s4) {
  var tmp0_safe_receiver = _this__u8e3s4.q8_1;
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    // Inline function 'kotlin.collections.toTypedArray' call
    tmp = copyToArray(tmp0_safe_receiver);
  }
  var tmp_0 = tmp;
  var tmp1_safe_receiver = _this__u8e3s4.r8_1;
  var tmp_1;
  if (tmp1_safe_receiver == null) {
    tmp_1 = null;
  } else {
    // Inline function 'kotlin.collections.toTypedArray' call
    tmp_1 = copyToArray(tmp1_safe_receiver);
  }
  var tmp_2 = tmp_1;
  var tmp2_safe_receiver = _this__u8e3s4.s8_1;
  var tmp_3;
  if (tmp2_safe_receiver == null) {
    tmp_3 = null;
  } else {
    // Inline function 'kotlin.collections.toTypedArray' call
    tmp_3 = copyToArray(tmp2_safe_receiver);
  }
  var tmp_4 = tmp_3;
  var tmp3_safe_receiver = _this__u8e3s4.t8_1;
  var tmp_5;
  if (tmp3_safe_receiver == null) {
    tmp_5 = null;
  } else {
    // Inline function 'kotlin.collections.toTypedArray' call
    tmp_5 = copyToArray(tmp3_safe_receiver);
  }
  return new DetermineBasalPredictions(tmp_0, tmp_2, tmp_4, tmp_5);
}
function DetermineBasalProfileInput(max_iob, max_daily_basal, max_basal, min_bg, max_bg, target_bg, carb_ratio, sens, max_daily_safety_multiplier, current_basal_safety_multiplier, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, adv_target_adjustments, exercise_mode, half_basal_exercise_target, maxCOB, skip_neutral_temps, remainingCarbsCap, enableUAM, A52_risk_enable, SMBInterval, enableSMB_with_COB, enableSMB_with_temptarget, allowSMB_with_high_temptarget, enableSMB_always, enableSMB_after_carbs, maxSMBBasalMinutes, maxUAMSMBBasalMinutes, bolus_increment, carbsReqThreshold, current_basal, temptargetSet, autosens_max, out_units, variable_sens, autoISF_version, enable_autoISF, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range, smb_max_range_extension, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, dia, insulinModel, insulinPeakTime, useCustomPeakTime) {
  dia = dia === VOID ? 9.0 : dia;
  insulinModel = insulinModel === VOID ? 'rapid-acting' : insulinModel;
  insulinPeakTime = insulinPeakTime === VOID ? 0 : insulinPeakTime;
  useCustomPeakTime = useCustomPeakTime === VOID ? false : useCustomPeakTime;
  this.max_iob = max_iob;
  this.max_daily_basal = max_daily_basal;
  this.max_basal = max_basal;
  this.min_bg = min_bg;
  this.max_bg = max_bg;
  this.target_bg = target_bg;
  this.carb_ratio = carb_ratio;
  this.sens = sens;
  this.max_daily_safety_multiplier = max_daily_safety_multiplier;
  this.current_basal_safety_multiplier = current_basal_safety_multiplier;
  this.high_temptarget_raises_sensitivity = high_temptarget_raises_sensitivity;
  this.low_temptarget_lowers_sensitivity = low_temptarget_lowers_sensitivity;
  this.sensitivity_raises_target = sensitivity_raises_target;
  this.resistance_lowers_target = resistance_lowers_target;
  this.adv_target_adjustments = adv_target_adjustments;
  this.exercise_mode = exercise_mode;
  this.half_basal_exercise_target = half_basal_exercise_target;
  this.maxCOB = maxCOB;
  this.skip_neutral_temps = skip_neutral_temps;
  this.remainingCarbsCap = remainingCarbsCap;
  this.enableUAM = enableUAM;
  this.A52_risk_enable = A52_risk_enable;
  this.SMBInterval = SMBInterval;
  this.enableSMB_with_COB = enableSMB_with_COB;
  this.enableSMB_with_temptarget = enableSMB_with_temptarget;
  this.allowSMB_with_high_temptarget = allowSMB_with_high_temptarget;
  this.enableSMB_always = enableSMB_always;
  this.enableSMB_after_carbs = enableSMB_after_carbs;
  this.maxSMBBasalMinutes = maxSMBBasalMinutes;
  this.maxUAMSMBBasalMinutes = maxUAMSMBBasalMinutes;
  this.bolus_increment = bolus_increment;
  this.carbsReqThreshold = carbsReqThreshold;
  this.current_basal = current_basal;
  this.temptargetSet = temptargetSet;
  this.autosens_max = autosens_max;
  this.out_units = out_units;
  this.variable_sens = variable_sens;
  this.autoISF_version = autoISF_version;
  this.enable_autoISF = enable_autoISF;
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
  this.smb_max_range_extension = smb_max_range_extension;
  this.enableSMB_EvenOn_OddOff_always = enableSMB_EvenOn_OddOff_always;
  this.iob_threshold_percent = iob_threshold_percent;
  this.profile_percentage = profile_percentage;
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
  this.dia = dia;
  this.insulinModel = insulinModel;
  this.insulinPeakTime = insulinPeakTime;
  this.useCustomPeakTime = useCustomPeakTime;
}
protoOf(DetermineBasalProfileInput).u8 = function () {
  return this.max_iob;
};
protoOf(DetermineBasalProfileInput).v8 = function () {
  return this.max_daily_basal;
};
protoOf(DetermineBasalProfileInput).w8 = function () {
  return this.max_basal;
};
protoOf(DetermineBasalProfileInput).x8 = function () {
  return this.min_bg;
};
protoOf(DetermineBasalProfileInput).y8 = function () {
  return this.max_bg;
};
protoOf(DetermineBasalProfileInput).z8 = function () {
  return this.target_bg;
};
protoOf(DetermineBasalProfileInput).a9 = function () {
  return this.carb_ratio;
};
protoOf(DetermineBasalProfileInput).b9 = function () {
  return this.sens;
};
protoOf(DetermineBasalProfileInput).c9 = function () {
  return this.max_daily_safety_multiplier;
};
protoOf(DetermineBasalProfileInput).d9 = function () {
  return this.current_basal_safety_multiplier;
};
protoOf(DetermineBasalProfileInput).e9 = function () {
  return this.high_temptarget_raises_sensitivity;
};
protoOf(DetermineBasalProfileInput).f9 = function () {
  return this.low_temptarget_lowers_sensitivity;
};
protoOf(DetermineBasalProfileInput).g9 = function () {
  return this.sensitivity_raises_target;
};
protoOf(DetermineBasalProfileInput).h9 = function () {
  return this.resistance_lowers_target;
};
protoOf(DetermineBasalProfileInput).i9 = function () {
  return this.adv_target_adjustments;
};
protoOf(DetermineBasalProfileInput).j9 = function () {
  return this.exercise_mode;
};
protoOf(DetermineBasalProfileInput).k9 = function () {
  return this.half_basal_exercise_target;
};
protoOf(DetermineBasalProfileInput).l9 = function () {
  return this.maxCOB;
};
protoOf(DetermineBasalProfileInput).m9 = function () {
  return this.skip_neutral_temps;
};
protoOf(DetermineBasalProfileInput).n9 = function () {
  return this.remainingCarbsCap;
};
protoOf(DetermineBasalProfileInput).o9 = function () {
  return this.enableUAM;
};
protoOf(DetermineBasalProfileInput).p9 = function () {
  return this.A52_risk_enable;
};
protoOf(DetermineBasalProfileInput).q9 = function () {
  return this.SMBInterval;
};
protoOf(DetermineBasalProfileInput).r9 = function () {
  return this.enableSMB_with_COB;
};
protoOf(DetermineBasalProfileInput).s9 = function () {
  return this.enableSMB_with_temptarget;
};
protoOf(DetermineBasalProfileInput).t9 = function () {
  return this.allowSMB_with_high_temptarget;
};
protoOf(DetermineBasalProfileInput).u9 = function () {
  return this.enableSMB_always;
};
protoOf(DetermineBasalProfileInput).v9 = function () {
  return this.enableSMB_after_carbs;
};
protoOf(DetermineBasalProfileInput).w9 = function () {
  return this.maxSMBBasalMinutes;
};
protoOf(DetermineBasalProfileInput).x9 = function () {
  return this.maxUAMSMBBasalMinutes;
};
protoOf(DetermineBasalProfileInput).y9 = function () {
  return this.bolus_increment;
};
protoOf(DetermineBasalProfileInput).z9 = function () {
  return this.carbsReqThreshold;
};
protoOf(DetermineBasalProfileInput).aa = function () {
  return this.current_basal;
};
protoOf(DetermineBasalProfileInput).ba = function () {
  return this.temptargetSet;
};
protoOf(DetermineBasalProfileInput).ca = function () {
  return this.autosens_max;
};
protoOf(DetermineBasalProfileInput).da = function () {
  return this.out_units;
};
protoOf(DetermineBasalProfileInput).ea = function () {
  return this.variable_sens;
};
protoOf(DetermineBasalProfileInput).fa = function () {
  return this.autoISF_version;
};
protoOf(DetermineBasalProfileInput).ga = function () {
  return this.enable_autoISF;
};
protoOf(DetermineBasalProfileInput).ha = function () {
  return this.autoISF_max;
};
protoOf(DetermineBasalProfileInput).ia = function () {
  return this.autoISF_min;
};
protoOf(DetermineBasalProfileInput).ja = function () {
  return this.bgAccel_ISF_weight;
};
protoOf(DetermineBasalProfileInput).ka = function () {
  return this.bgBrake_ISF_weight;
};
protoOf(DetermineBasalProfileInput).la = function () {
  return this.pp_ISF_weight;
};
protoOf(DetermineBasalProfileInput).ma = function () {
  return this.lower_ISFrange_weight;
};
protoOf(DetermineBasalProfileInput).na = function () {
  return this.higher_ISFrange_weight;
};
protoOf(DetermineBasalProfileInput).oa = function () {
  return this.dura_ISF_weight;
};
protoOf(DetermineBasalProfileInput).pa = function () {
  return this.smb_delivery_ratio;
};
protoOf(DetermineBasalProfileInput).qa = function () {
  return this.smb_delivery_ratio_min;
};
protoOf(DetermineBasalProfileInput).ra = function () {
  return this.smb_delivery_ratio_max;
};
protoOf(DetermineBasalProfileInput).sa = function () {
  return this.smb_delivery_ratio_bg_range;
};
protoOf(DetermineBasalProfileInput).ta = function () {
  return this.smb_max_range_extension;
};
protoOf(DetermineBasalProfileInput).ua = function () {
  return this.enableSMB_EvenOn_OddOff_always;
};
protoOf(DetermineBasalProfileInput).va = function () {
  return this.iob_threshold_percent;
};
protoOf(DetermineBasalProfileInput).wa = function () {
  return this.profile_percentage;
};
protoOf(DetermineBasalProfileInput).xa = function () {
  return this.activity_detection;
};
protoOf(DetermineBasalProfileInput).ya = function () {
  return this.recentSteps5Minutes;
};
protoOf(DetermineBasalProfileInput).za = function () {
  return this.recentSteps10Minutes;
};
protoOf(DetermineBasalProfileInput).ab = function () {
  return this.recentSteps15Minutes;
};
protoOf(DetermineBasalProfileInput).bb = function () {
  return this.recentSteps30Minutes;
};
protoOf(DetermineBasalProfileInput).cb = function () {
  return this.recentSteps60Minutes;
};
protoOf(DetermineBasalProfileInput).db = function () {
  return this.phone_moved;
};
protoOf(DetermineBasalProfileInput).eb = function () {
  return this.time_since_start;
};
protoOf(DetermineBasalProfileInput).fb = function () {
  return this.activity_scale_factor;
};
protoOf(DetermineBasalProfileInput).gb = function () {
  return this.inactivity_scale_factor;
};
protoOf(DetermineBasalProfileInput).hb = function () {
  return this.ignore_inactivity_overnight;
};
protoOf(DetermineBasalProfileInput).ib = function () {
  return this.inactivity_idle_start;
};
protoOf(DetermineBasalProfileInput).jb = function () {
  return this.inactivity_idle_end;
};
protoOf(DetermineBasalProfileInput).kb = function () {
  return this.dia;
};
protoOf(DetermineBasalProfileInput).lb = function () {
  return this.insulinModel;
};
protoOf(DetermineBasalProfileInput).mb = function () {
  return this.insulinPeakTime;
};
protoOf(DetermineBasalProfileInput).nb = function () {
  return this.useCustomPeakTime;
};
protoOf(DetermineBasalProfileInput).j6 = function () {
  return this.max_iob;
};
protoOf(DetermineBasalProfileInput).k6 = function () {
  return this.max_daily_basal;
};
protoOf(DetermineBasalProfileInput).ob = function () {
  return this.max_basal;
};
protoOf(DetermineBasalProfileInput).pb = function () {
  return this.min_bg;
};
protoOf(DetermineBasalProfileInput).qb = function () {
  return this.max_bg;
};
protoOf(DetermineBasalProfileInput).rb = function () {
  return this.target_bg;
};
protoOf(DetermineBasalProfileInput).sb = function () {
  return this.carb_ratio;
};
protoOf(DetermineBasalProfileInput).tb = function () {
  return this.sens;
};
protoOf(DetermineBasalProfileInput).ub = function () {
  return this.max_daily_safety_multiplier;
};
protoOf(DetermineBasalProfileInput).vb = function () {
  return this.current_basal_safety_multiplier;
};
protoOf(DetermineBasalProfileInput).wb = function () {
  return this.high_temptarget_raises_sensitivity;
};
protoOf(DetermineBasalProfileInput).xb = function () {
  return this.low_temptarget_lowers_sensitivity;
};
protoOf(DetermineBasalProfileInput).yb = function () {
  return this.sensitivity_raises_target;
};
protoOf(DetermineBasalProfileInput).zb = function () {
  return this.resistance_lowers_target;
};
protoOf(DetermineBasalProfileInput).ac = function () {
  return this.adv_target_adjustments;
};
protoOf(DetermineBasalProfileInput).bc = function () {
  return this.exercise_mode;
};
protoOf(DetermineBasalProfileInput).cc = function () {
  return this.half_basal_exercise_target;
};
protoOf(DetermineBasalProfileInput).dc = function () {
  return this.maxCOB;
};
protoOf(DetermineBasalProfileInput).ec = function () {
  return this.skip_neutral_temps;
};
protoOf(DetermineBasalProfileInput).fc = function () {
  return this.remainingCarbsCap;
};
protoOf(DetermineBasalProfileInput).gc = function () {
  return this.enableUAM;
};
protoOf(DetermineBasalProfileInput).hc = function () {
  return this.A52_risk_enable;
};
protoOf(DetermineBasalProfileInput).ic = function () {
  return this.SMBInterval;
};
protoOf(DetermineBasalProfileInput).jc = function () {
  return this.enableSMB_with_COB;
};
protoOf(DetermineBasalProfileInput).kc = function () {
  return this.enableSMB_with_temptarget;
};
protoOf(DetermineBasalProfileInput).lc = function () {
  return this.allowSMB_with_high_temptarget;
};
protoOf(DetermineBasalProfileInput).mc = function () {
  return this.enableSMB_always;
};
protoOf(DetermineBasalProfileInput).nc = function () {
  return this.enableSMB_after_carbs;
};
protoOf(DetermineBasalProfileInput).oc = function () {
  return this.maxSMBBasalMinutes;
};
protoOf(DetermineBasalProfileInput).pc = function () {
  return this.maxUAMSMBBasalMinutes;
};
protoOf(DetermineBasalProfileInput).qc = function () {
  return this.bolus_increment;
};
protoOf(DetermineBasalProfileInput).rc = function () {
  return this.carbsReqThreshold;
};
protoOf(DetermineBasalProfileInput).sc = function () {
  return this.current_basal;
};
protoOf(DetermineBasalProfileInput).tc = function () {
  return this.temptargetSet;
};
protoOf(DetermineBasalProfileInput).uc = function () {
  return this.autosens_max;
};
protoOf(DetermineBasalProfileInput).vc = function () {
  return this.out_units;
};
protoOf(DetermineBasalProfileInput).wc = function () {
  return this.variable_sens;
};
protoOf(DetermineBasalProfileInput).xc = function () {
  return this.autoISF_version;
};
protoOf(DetermineBasalProfileInput).yc = function () {
  return this.enable_autoISF;
};
protoOf(DetermineBasalProfileInput).zc = function () {
  return this.autoISF_max;
};
protoOf(DetermineBasalProfileInput).ad = function () {
  return this.autoISF_min;
};
protoOf(DetermineBasalProfileInput).bd = function () {
  return this.bgAccel_ISF_weight;
};
protoOf(DetermineBasalProfileInput).cd = function () {
  return this.bgBrake_ISF_weight;
};
protoOf(DetermineBasalProfileInput).dd = function () {
  return this.pp_ISF_weight;
};
protoOf(DetermineBasalProfileInput).ed = function () {
  return this.lower_ISFrange_weight;
};
protoOf(DetermineBasalProfileInput).fd = function () {
  return this.higher_ISFrange_weight;
};
protoOf(DetermineBasalProfileInput).gd = function () {
  return this.dura_ISF_weight;
};
protoOf(DetermineBasalProfileInput).hd = function () {
  return this.smb_delivery_ratio;
};
protoOf(DetermineBasalProfileInput).id = function () {
  return this.smb_delivery_ratio_min;
};
protoOf(DetermineBasalProfileInput).jd = function () {
  return this.smb_delivery_ratio_max;
};
protoOf(DetermineBasalProfileInput).kd = function () {
  return this.smb_delivery_ratio_bg_range;
};
protoOf(DetermineBasalProfileInput).ld = function () {
  return this.smb_max_range_extension;
};
protoOf(DetermineBasalProfileInput).md = function () {
  return this.enableSMB_EvenOn_OddOff_always;
};
protoOf(DetermineBasalProfileInput).nd = function () {
  return this.iob_threshold_percent;
};
protoOf(DetermineBasalProfileInput).od = function () {
  return this.profile_percentage;
};
protoOf(DetermineBasalProfileInput).pd = function () {
  return this.activity_detection;
};
protoOf(DetermineBasalProfileInput).qd = function () {
  return this.recentSteps5Minutes;
};
protoOf(DetermineBasalProfileInput).rd = function () {
  return this.recentSteps10Minutes;
};
protoOf(DetermineBasalProfileInput).sd = function () {
  return this.recentSteps15Minutes;
};
protoOf(DetermineBasalProfileInput).td = function () {
  return this.recentSteps30Minutes;
};
protoOf(DetermineBasalProfileInput).ud = function () {
  return this.recentSteps60Minutes;
};
protoOf(DetermineBasalProfileInput).vd = function () {
  return this.phone_moved;
};
protoOf(DetermineBasalProfileInput).wd = function () {
  return this.time_since_start;
};
protoOf(DetermineBasalProfileInput).xd = function () {
  return this.activity_scale_factor;
};
protoOf(DetermineBasalProfileInput).yd = function () {
  return this.inactivity_scale_factor;
};
protoOf(DetermineBasalProfileInput).zd = function () {
  return this.ignore_inactivity_overnight;
};
protoOf(DetermineBasalProfileInput).ae = function () {
  return this.inactivity_idle_start;
};
protoOf(DetermineBasalProfileInput).be = function () {
  return this.inactivity_idle_end;
};
protoOf(DetermineBasalProfileInput).ce = function () {
  return this.dia;
};
protoOf(DetermineBasalProfileInput).de = function () {
  return this.insulinModel;
};
protoOf(DetermineBasalProfileInput).ee = function () {
  return this.insulinPeakTime;
};
protoOf(DetermineBasalProfileInput).fe = function () {
  return this.useCustomPeakTime;
};
protoOf(DetermineBasalProfileInput).ge = function (max_iob, max_daily_basal, max_basal, min_bg, max_bg, target_bg, carb_ratio, sens, max_daily_safety_multiplier, current_basal_safety_multiplier, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, adv_target_adjustments, exercise_mode, half_basal_exercise_target, maxCOB, skip_neutral_temps, remainingCarbsCap, enableUAM, A52_risk_enable, SMBInterval, enableSMB_with_COB, enableSMB_with_temptarget, allowSMB_with_high_temptarget, enableSMB_always, enableSMB_after_carbs, maxSMBBasalMinutes, maxUAMSMBBasalMinutes, bolus_increment, carbsReqThreshold, current_basal, temptargetSet, autosens_max, out_units, variable_sens, autoISF_version, enable_autoISF, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range, smb_max_range_extension, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, dia, insulinModel, insulinPeakTime, useCustomPeakTime) {
  return new DetermineBasalProfileInput(max_iob, max_daily_basal, max_basal, min_bg, max_bg, target_bg, carb_ratio, sens, max_daily_safety_multiplier, current_basal_safety_multiplier, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, adv_target_adjustments, exercise_mode, half_basal_exercise_target, maxCOB, skip_neutral_temps, remainingCarbsCap, enableUAM, A52_risk_enable, SMBInterval, enableSMB_with_COB, enableSMB_with_temptarget, allowSMB_with_high_temptarget, enableSMB_always, enableSMB_after_carbs, maxSMBBasalMinutes, maxUAMSMBBasalMinutes, bolus_increment, carbsReqThreshold, current_basal, temptargetSet, autosens_max, out_units, variable_sens, autoISF_version, enable_autoISF, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range, smb_max_range_extension, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, dia, insulinModel, insulinPeakTime, useCustomPeakTime);
};
protoOf(DetermineBasalProfileInput).copy = function (max_iob, max_daily_basal, max_basal, min_bg, max_bg, target_bg, carb_ratio, sens, max_daily_safety_multiplier, current_basal_safety_multiplier, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, adv_target_adjustments, exercise_mode, half_basal_exercise_target, maxCOB, skip_neutral_temps, remainingCarbsCap, enableUAM, A52_risk_enable, SMBInterval, enableSMB_with_COB, enableSMB_with_temptarget, allowSMB_with_high_temptarget, enableSMB_always, enableSMB_after_carbs, maxSMBBasalMinutes, maxUAMSMBBasalMinutes, bolus_increment, carbsReqThreshold, current_basal, temptargetSet, autosens_max, out_units, variable_sens, autoISF_version, enable_autoISF, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range, smb_max_range_extension, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, dia, insulinModel, insulinPeakTime, useCustomPeakTime, $super) {
  max_iob = max_iob === VOID ? this.max_iob : max_iob;
  max_daily_basal = max_daily_basal === VOID ? this.max_daily_basal : max_daily_basal;
  max_basal = max_basal === VOID ? this.max_basal : max_basal;
  min_bg = min_bg === VOID ? this.min_bg : min_bg;
  max_bg = max_bg === VOID ? this.max_bg : max_bg;
  target_bg = target_bg === VOID ? this.target_bg : target_bg;
  carb_ratio = carb_ratio === VOID ? this.carb_ratio : carb_ratio;
  sens = sens === VOID ? this.sens : sens;
  max_daily_safety_multiplier = max_daily_safety_multiplier === VOID ? this.max_daily_safety_multiplier : max_daily_safety_multiplier;
  current_basal_safety_multiplier = current_basal_safety_multiplier === VOID ? this.current_basal_safety_multiplier : current_basal_safety_multiplier;
  high_temptarget_raises_sensitivity = high_temptarget_raises_sensitivity === VOID ? this.high_temptarget_raises_sensitivity : high_temptarget_raises_sensitivity;
  low_temptarget_lowers_sensitivity = low_temptarget_lowers_sensitivity === VOID ? this.low_temptarget_lowers_sensitivity : low_temptarget_lowers_sensitivity;
  sensitivity_raises_target = sensitivity_raises_target === VOID ? this.sensitivity_raises_target : sensitivity_raises_target;
  resistance_lowers_target = resistance_lowers_target === VOID ? this.resistance_lowers_target : resistance_lowers_target;
  adv_target_adjustments = adv_target_adjustments === VOID ? this.adv_target_adjustments : adv_target_adjustments;
  exercise_mode = exercise_mode === VOID ? this.exercise_mode : exercise_mode;
  half_basal_exercise_target = half_basal_exercise_target === VOID ? this.half_basal_exercise_target : half_basal_exercise_target;
  maxCOB = maxCOB === VOID ? this.maxCOB : maxCOB;
  skip_neutral_temps = skip_neutral_temps === VOID ? this.skip_neutral_temps : skip_neutral_temps;
  remainingCarbsCap = remainingCarbsCap === VOID ? this.remainingCarbsCap : remainingCarbsCap;
  enableUAM = enableUAM === VOID ? this.enableUAM : enableUAM;
  A52_risk_enable = A52_risk_enable === VOID ? this.A52_risk_enable : A52_risk_enable;
  SMBInterval = SMBInterval === VOID ? this.SMBInterval : SMBInterval;
  enableSMB_with_COB = enableSMB_with_COB === VOID ? this.enableSMB_with_COB : enableSMB_with_COB;
  enableSMB_with_temptarget = enableSMB_with_temptarget === VOID ? this.enableSMB_with_temptarget : enableSMB_with_temptarget;
  allowSMB_with_high_temptarget = allowSMB_with_high_temptarget === VOID ? this.allowSMB_with_high_temptarget : allowSMB_with_high_temptarget;
  enableSMB_always = enableSMB_always === VOID ? this.enableSMB_always : enableSMB_always;
  enableSMB_after_carbs = enableSMB_after_carbs === VOID ? this.enableSMB_after_carbs : enableSMB_after_carbs;
  maxSMBBasalMinutes = maxSMBBasalMinutes === VOID ? this.maxSMBBasalMinutes : maxSMBBasalMinutes;
  maxUAMSMBBasalMinutes = maxUAMSMBBasalMinutes === VOID ? this.maxUAMSMBBasalMinutes : maxUAMSMBBasalMinutes;
  bolus_increment = bolus_increment === VOID ? this.bolus_increment : bolus_increment;
  carbsReqThreshold = carbsReqThreshold === VOID ? this.carbsReqThreshold : carbsReqThreshold;
  current_basal = current_basal === VOID ? this.current_basal : current_basal;
  temptargetSet = temptargetSet === VOID ? this.temptargetSet : temptargetSet;
  autosens_max = autosens_max === VOID ? this.autosens_max : autosens_max;
  out_units = out_units === VOID ? this.out_units : out_units;
  variable_sens = variable_sens === VOID ? this.variable_sens : variable_sens;
  autoISF_version = autoISF_version === VOID ? this.autoISF_version : autoISF_version;
  enable_autoISF = enable_autoISF === VOID ? this.enable_autoISF : enable_autoISF;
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
  smb_max_range_extension = smb_max_range_extension === VOID ? this.smb_max_range_extension : smb_max_range_extension;
  enableSMB_EvenOn_OddOff_always = enableSMB_EvenOn_OddOff_always === VOID ? this.enableSMB_EvenOn_OddOff_always : enableSMB_EvenOn_OddOff_always;
  iob_threshold_percent = iob_threshold_percent === VOID ? this.iob_threshold_percent : iob_threshold_percent;
  profile_percentage = profile_percentage === VOID ? this.profile_percentage : profile_percentage;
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
  dia = dia === VOID ? this.dia : dia;
  insulinModel = insulinModel === VOID ? this.insulinModel : insulinModel;
  insulinPeakTime = insulinPeakTime === VOID ? this.insulinPeakTime : insulinPeakTime;
  useCustomPeakTime = useCustomPeakTime === VOID ? this.useCustomPeakTime : useCustomPeakTime;
  return this.ge(max_iob, max_daily_basal, max_basal, min_bg, max_bg, target_bg, carb_ratio, sens, max_daily_safety_multiplier, current_basal_safety_multiplier, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, adv_target_adjustments, exercise_mode, half_basal_exercise_target, maxCOB, skip_neutral_temps, remainingCarbsCap, enableUAM, A52_risk_enable, SMBInterval, enableSMB_with_COB, enableSMB_with_temptarget, allowSMB_with_high_temptarget, enableSMB_always, enableSMB_after_carbs, maxSMBBasalMinutes, maxUAMSMBBasalMinutes, bolus_increment, carbsReqThreshold, current_basal, temptargetSet, autosens_max, out_units, variable_sens, autoISF_version, enable_autoISF, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range, smb_max_range_extension, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, dia, insulinModel, insulinPeakTime, useCustomPeakTime);
};
protoOf(DetermineBasalProfileInput).toString = function () {
  return 'DetermineBasalProfileInput(max_iob=' + this.max_iob + ', max_daily_basal=' + this.max_daily_basal + ', max_basal=' + this.max_basal + ', min_bg=' + this.min_bg + ', max_bg=' + this.max_bg + ', target_bg=' + this.target_bg + ', carb_ratio=' + this.carb_ratio + ', sens=' + this.sens + ', max_daily_safety_multiplier=' + this.max_daily_safety_multiplier + ', current_basal_safety_multiplier=' + this.current_basal_safety_multiplier + ', high_temptarget_raises_sensitivity=' + this.high_temptarget_raises_sensitivity + ', low_temptarget_lowers_sensitivity=' + this.low_temptarget_lowers_sensitivity + ', sensitivity_raises_target=' + this.sensitivity_raises_target + ', resistance_lowers_target=' + this.resistance_lowers_target + ', adv_target_adjustments=' + this.adv_target_adjustments + ', exercise_mode=' + this.exercise_mode + ', half_basal_exercise_target=' + this.half_basal_exercise_target + ', maxCOB=' + this.maxCOB + ', skip_neutral_temps=' + this.skip_neutral_temps + ', remainingCarbsCap=' + this.remainingCarbsCap + ', enableUAM=' + this.enableUAM + ', A52_risk_enable=' + this.A52_risk_enable + ', SMBInterval=' + this.SMBInterval + ', enableSMB_with_COB=' + this.enableSMB_with_COB + ', enableSMB_with_temptarget=' + this.enableSMB_with_temptarget + ', allowSMB_with_high_temptarget=' + this.allowSMB_with_high_temptarget + ', enableSMB_always=' + this.enableSMB_always + ', enableSMB_after_carbs=' + this.enableSMB_after_carbs + ', maxSMBBasalMinutes=' + this.maxSMBBasalMinutes + ', maxUAMSMBBasalMinutes=' + this.maxUAMSMBBasalMinutes + ', bolus_increment=' + this.bolus_increment + ', carbsReqThreshold=' + this.carbsReqThreshold + ', current_basal=' + this.current_basal + ', temptargetSet=' + this.temptargetSet + ', autosens_max=' + this.autosens_max + ', out_units=' + this.out_units + ', variable_sens=' + this.variable_sens + ', autoISF_version=' + this.autoISF_version + ', enable_autoISF=' + this.enable_autoISF + ', autoISF_max=' + this.autoISF_max + ', autoISF_min=' + this.autoISF_min + ', bgAccel_ISF_weight=' + this.bgAccel_ISF_weight + ', bgBrake_ISF_weight=' + this.bgBrake_ISF_weight + ', pp_ISF_weight=' + this.pp_ISF_weight + ', lower_ISFrange_weight=' + this.lower_ISFrange_weight + ', higher_ISFrange_weight=' + this.higher_ISFrange_weight + ', dura_ISF_weight=' + this.dura_ISF_weight + ', smb_delivery_ratio=' + this.smb_delivery_ratio + ', smb_delivery_ratio_min=' + this.smb_delivery_ratio_min + ', smb_delivery_ratio_max=' + this.smb_delivery_ratio_max + ', smb_delivery_ratio_bg_range=' + this.smb_delivery_ratio_bg_range + ', smb_max_range_extension=' + this.smb_max_range_extension + ', enableSMB_EvenOn_OddOff_always=' + this.enableSMB_EvenOn_OddOff_always + ', iob_threshold_percent=' + this.iob_threshold_percent + ', profile_percentage=' + this.profile_percentage + ', activity_detection=' + this.activity_detection + ', recentSteps5Minutes=' + this.recentSteps5Minutes + ', recentSteps10Minutes=' + this.recentSteps10Minutes + ', recentSteps15Minutes=' + this.recentSteps15Minutes + ', recentSteps30Minutes=' + this.recentSteps30Minutes + ', recentSteps60Minutes=' + this.recentSteps60Minutes + ', phone_moved=' + this.phone_moved + ', time_since_start=' + this.time_since_start + ', activity_scale_factor=' + this.activity_scale_factor + ', inactivity_scale_factor=' + this.inactivity_scale_factor + ', ignore_inactivity_overnight=' + this.ignore_inactivity_overnight + ', inactivity_idle_start=' + this.inactivity_idle_start + ', inactivity_idle_end=' + this.inactivity_idle_end + ', dia=' + this.dia + ', insulinModel=' + this.insulinModel + ', insulinPeakTime=' + this.insulinPeakTime + ', useCustomPeakTime=' + this.useCustomPeakTime + ')';
};
protoOf(DetermineBasalProfileInput).hashCode = function () {
  var result = getNumberHashCode(this.max_iob);
  result = imul(result, 31) + getNumberHashCode(this.max_daily_basal) | 0;
  result = imul(result, 31) + getNumberHashCode(this.max_basal) | 0;
  result = imul(result, 31) + getNumberHashCode(this.min_bg) | 0;
  result = imul(result, 31) + getNumberHashCode(this.max_bg) | 0;
  result = imul(result, 31) + getNumberHashCode(this.target_bg) | 0;
  result = imul(result, 31) + getNumberHashCode(this.carb_ratio) | 0;
  result = imul(result, 31) + getNumberHashCode(this.sens) | 0;
  result = imul(result, 31) + getNumberHashCode(this.max_daily_safety_multiplier) | 0;
  result = imul(result, 31) + getNumberHashCode(this.current_basal_safety_multiplier) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.high_temptarget_raises_sensitivity) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.low_temptarget_lowers_sensitivity) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.sensitivity_raises_target) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.resistance_lowers_target) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.adv_target_adjustments) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.exercise_mode) | 0;
  result = imul(result, 31) + getNumberHashCode(this.half_basal_exercise_target) | 0;
  result = imul(result, 31) + this.maxCOB | 0;
  result = imul(result, 31) + getBooleanHashCode(this.skip_neutral_temps) | 0;
  result = imul(result, 31) + this.remainingCarbsCap | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enableUAM) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.A52_risk_enable) | 0;
  result = imul(result, 31) + this.SMBInterval | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enableSMB_with_COB) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enableSMB_with_temptarget) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.allowSMB_with_high_temptarget) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enableSMB_always) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enableSMB_after_carbs) | 0;
  result = imul(result, 31) + this.maxSMBBasalMinutes | 0;
  result = imul(result, 31) + this.maxUAMSMBBasalMinutes | 0;
  result = imul(result, 31) + getNumberHashCode(this.bolus_increment) | 0;
  result = imul(result, 31) + this.carbsReqThreshold | 0;
  result = imul(result, 31) + getNumberHashCode(this.current_basal) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.temptargetSet) | 0;
  result = imul(result, 31) + getNumberHashCode(this.autosens_max) | 0;
  result = imul(result, 31) + getStringHashCode(this.out_units) | 0;
  result = imul(result, 31) + getNumberHashCode(this.variable_sens) | 0;
  result = imul(result, 31) + getStringHashCode(this.autoISF_version) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enable_autoISF) | 0;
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
  result = imul(result, 31) + getNumberHashCode(this.smb_max_range_extension) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.enableSMB_EvenOn_OddOff_always) | 0;
  result = imul(result, 31) + this.iob_threshold_percent | 0;
  result = imul(result, 31) + this.profile_percentage | 0;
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
  result = imul(result, 31) + getNumberHashCode(this.dia) | 0;
  result = imul(result, 31) + getStringHashCode(this.insulinModel) | 0;
  result = imul(result, 31) + this.insulinPeakTime | 0;
  result = imul(result, 31) + getBooleanHashCode(this.useCustomPeakTime) | 0;
  return result;
};
protoOf(DetermineBasalProfileInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalProfileInput))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalProfileInput ? other : THROW_CCE();
  if (!equals(this.max_iob, tmp0_other_with_cast.max_iob))
    return false;
  if (!equals(this.max_daily_basal, tmp0_other_with_cast.max_daily_basal))
    return false;
  if (!equals(this.max_basal, tmp0_other_with_cast.max_basal))
    return false;
  if (!equals(this.min_bg, tmp0_other_with_cast.min_bg))
    return false;
  if (!equals(this.max_bg, tmp0_other_with_cast.max_bg))
    return false;
  if (!equals(this.target_bg, tmp0_other_with_cast.target_bg))
    return false;
  if (!equals(this.carb_ratio, tmp0_other_with_cast.carb_ratio))
    return false;
  if (!equals(this.sens, tmp0_other_with_cast.sens))
    return false;
  if (!equals(this.max_daily_safety_multiplier, tmp0_other_with_cast.max_daily_safety_multiplier))
    return false;
  if (!equals(this.current_basal_safety_multiplier, tmp0_other_with_cast.current_basal_safety_multiplier))
    return false;
  if (!(this.high_temptarget_raises_sensitivity === tmp0_other_with_cast.high_temptarget_raises_sensitivity))
    return false;
  if (!(this.low_temptarget_lowers_sensitivity === tmp0_other_with_cast.low_temptarget_lowers_sensitivity))
    return false;
  if (!(this.sensitivity_raises_target === tmp0_other_with_cast.sensitivity_raises_target))
    return false;
  if (!(this.resistance_lowers_target === tmp0_other_with_cast.resistance_lowers_target))
    return false;
  if (!(this.adv_target_adjustments === tmp0_other_with_cast.adv_target_adjustments))
    return false;
  if (!(this.exercise_mode === tmp0_other_with_cast.exercise_mode))
    return false;
  if (!equals(this.half_basal_exercise_target, tmp0_other_with_cast.half_basal_exercise_target))
    return false;
  if (!(this.maxCOB === tmp0_other_with_cast.maxCOB))
    return false;
  if (!(this.skip_neutral_temps === tmp0_other_with_cast.skip_neutral_temps))
    return false;
  if (!(this.remainingCarbsCap === tmp0_other_with_cast.remainingCarbsCap))
    return false;
  if (!(this.enableUAM === tmp0_other_with_cast.enableUAM))
    return false;
  if (!(this.A52_risk_enable === tmp0_other_with_cast.A52_risk_enable))
    return false;
  if (!(this.SMBInterval === tmp0_other_with_cast.SMBInterval))
    return false;
  if (!(this.enableSMB_with_COB === tmp0_other_with_cast.enableSMB_with_COB))
    return false;
  if (!(this.enableSMB_with_temptarget === tmp0_other_with_cast.enableSMB_with_temptarget))
    return false;
  if (!(this.allowSMB_with_high_temptarget === tmp0_other_with_cast.allowSMB_with_high_temptarget))
    return false;
  if (!(this.enableSMB_always === tmp0_other_with_cast.enableSMB_always))
    return false;
  if (!(this.enableSMB_after_carbs === tmp0_other_with_cast.enableSMB_after_carbs))
    return false;
  if (!(this.maxSMBBasalMinutes === tmp0_other_with_cast.maxSMBBasalMinutes))
    return false;
  if (!(this.maxUAMSMBBasalMinutes === tmp0_other_with_cast.maxUAMSMBBasalMinutes))
    return false;
  if (!equals(this.bolus_increment, tmp0_other_with_cast.bolus_increment))
    return false;
  if (!(this.carbsReqThreshold === tmp0_other_with_cast.carbsReqThreshold))
    return false;
  if (!equals(this.current_basal, tmp0_other_with_cast.current_basal))
    return false;
  if (!(this.temptargetSet === tmp0_other_with_cast.temptargetSet))
    return false;
  if (!equals(this.autosens_max, tmp0_other_with_cast.autosens_max))
    return false;
  if (!(this.out_units === tmp0_other_with_cast.out_units))
    return false;
  if (!equals(this.variable_sens, tmp0_other_with_cast.variable_sens))
    return false;
  if (!(this.autoISF_version === tmp0_other_with_cast.autoISF_version))
    return false;
  if (!(this.enable_autoISF === tmp0_other_with_cast.enable_autoISF))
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
  if (!equals(this.smb_max_range_extension, tmp0_other_with_cast.smb_max_range_extension))
    return false;
  if (!(this.enableSMB_EvenOn_OddOff_always === tmp0_other_with_cast.enableSMB_EvenOn_OddOff_always))
    return false;
  if (!(this.iob_threshold_percent === tmp0_other_with_cast.iob_threshold_percent))
    return false;
  if (!(this.profile_percentage === tmp0_other_with_cast.profile_percentage))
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
  if (!equals(this.dia, tmp0_other_with_cast.dia))
    return false;
  if (!(this.insulinModel === tmp0_other_with_cast.insulinModel))
    return false;
  if (!(this.insulinPeakTime === tmp0_other_with_cast.insulinPeakTime))
    return false;
  if (!(this.useCustomPeakTime === tmp0_other_with_cast.useCustomPeakTime))
    return false;
  return true;
};
function DetermineBasalGlucoseStatusInput(glucose, noise, delta, short_avgdelta, long_avgdelta, date, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration) {
  this.glucose = glucose;
  this.noise = noise;
  this.delta = delta;
  this.short_avgdelta = short_avgdelta;
  this.long_avgdelta = long_avgdelta;
  this.date = date;
  this.dura_ISF_minutes = dura_ISF_minutes;
  this.dura_ISF_average = dura_ISF_average;
  this.parabola_fit_correlation = parabola_fit_correlation;
  this.parabola_fit_a0 = parabola_fit_a0;
  this.parabola_fit_a1 = parabola_fit_a1;
  this.parabola_fit_a2 = parabola_fit_a2;
  this.bg_acceleration = bg_acceleration;
}
protoOf(DetermineBasalGlucoseStatusInput).he = function () {
  return this.glucose;
};
protoOf(DetermineBasalGlucoseStatusInput).ie = function () {
  return this.noise;
};
protoOf(DetermineBasalGlucoseStatusInput).je = function () {
  return this.delta;
};
protoOf(DetermineBasalGlucoseStatusInput).ke = function () {
  return this.short_avgdelta;
};
protoOf(DetermineBasalGlucoseStatusInput).le = function () {
  return this.long_avgdelta;
};
protoOf(DetermineBasalGlucoseStatusInput).me = function () {
  return this.date;
};
protoOf(DetermineBasalGlucoseStatusInput).ne = function () {
  return this.dura_ISF_minutes;
};
protoOf(DetermineBasalGlucoseStatusInput).oe = function () {
  return this.dura_ISF_average;
};
protoOf(DetermineBasalGlucoseStatusInput).pe = function () {
  return this.parabola_fit_correlation;
};
protoOf(DetermineBasalGlucoseStatusInput).qe = function () {
  return this.parabola_fit_a0;
};
protoOf(DetermineBasalGlucoseStatusInput).re = function () {
  return this.parabola_fit_a1;
};
protoOf(DetermineBasalGlucoseStatusInput).se = function () {
  return this.parabola_fit_a2;
};
protoOf(DetermineBasalGlucoseStatusInput).te = function () {
  return this.bg_acceleration;
};
protoOf(DetermineBasalGlucoseStatusInput).j6 = function () {
  return this.glucose;
};
protoOf(DetermineBasalGlucoseStatusInput).k6 = function () {
  return this.noise;
};
protoOf(DetermineBasalGlucoseStatusInput).ob = function () {
  return this.delta;
};
protoOf(DetermineBasalGlucoseStatusInput).pb = function () {
  return this.short_avgdelta;
};
protoOf(DetermineBasalGlucoseStatusInput).qb = function () {
  return this.long_avgdelta;
};
protoOf(DetermineBasalGlucoseStatusInput).rb = function () {
  return this.date;
};
protoOf(DetermineBasalGlucoseStatusInput).sb = function () {
  return this.dura_ISF_minutes;
};
protoOf(DetermineBasalGlucoseStatusInput).tb = function () {
  return this.dura_ISF_average;
};
protoOf(DetermineBasalGlucoseStatusInput).ub = function () {
  return this.parabola_fit_correlation;
};
protoOf(DetermineBasalGlucoseStatusInput).vb = function () {
  return this.parabola_fit_a0;
};
protoOf(DetermineBasalGlucoseStatusInput).wb = function () {
  return this.parabola_fit_a1;
};
protoOf(DetermineBasalGlucoseStatusInput).xb = function () {
  return this.parabola_fit_a2;
};
protoOf(DetermineBasalGlucoseStatusInput).yb = function () {
  return this.bg_acceleration;
};
protoOf(DetermineBasalGlucoseStatusInput).ue = function (glucose, noise, delta, short_avgdelta, long_avgdelta, date, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration) {
  return new DetermineBasalGlucoseStatusInput(glucose, noise, delta, short_avgdelta, long_avgdelta, date, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration);
};
protoOf(DetermineBasalGlucoseStatusInput).copy = function (glucose, noise, delta, short_avgdelta, long_avgdelta, date, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration, $super) {
  glucose = glucose === VOID ? this.glucose : glucose;
  noise = noise === VOID ? this.noise : noise;
  delta = delta === VOID ? this.delta : delta;
  short_avgdelta = short_avgdelta === VOID ? this.short_avgdelta : short_avgdelta;
  long_avgdelta = long_avgdelta === VOID ? this.long_avgdelta : long_avgdelta;
  date = date === VOID ? this.date : date;
  dura_ISF_minutes = dura_ISF_minutes === VOID ? this.dura_ISF_minutes : dura_ISF_minutes;
  dura_ISF_average = dura_ISF_average === VOID ? this.dura_ISF_average : dura_ISF_average;
  parabola_fit_correlation = parabola_fit_correlation === VOID ? this.parabola_fit_correlation : parabola_fit_correlation;
  parabola_fit_a0 = parabola_fit_a0 === VOID ? this.parabola_fit_a0 : parabola_fit_a0;
  parabola_fit_a1 = parabola_fit_a1 === VOID ? this.parabola_fit_a1 : parabola_fit_a1;
  parabola_fit_a2 = parabola_fit_a2 === VOID ? this.parabola_fit_a2 : parabola_fit_a2;
  bg_acceleration = bg_acceleration === VOID ? this.bg_acceleration : bg_acceleration;
  return this.ue(glucose, noise, delta, short_avgdelta, long_avgdelta, date, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration);
};
protoOf(DetermineBasalGlucoseStatusInput).toString = function () {
  return 'DetermineBasalGlucoseStatusInput(glucose=' + this.glucose + ', noise=' + this.noise + ', delta=' + this.delta + ', short_avgdelta=' + this.short_avgdelta + ', long_avgdelta=' + this.long_avgdelta + ', date=' + this.date + ', dura_ISF_minutes=' + this.dura_ISF_minutes + ', dura_ISF_average=' + this.dura_ISF_average + ', parabola_fit_correlation=' + this.parabola_fit_correlation + ', parabola_fit_a0=' + this.parabola_fit_a0 + ', parabola_fit_a1=' + this.parabola_fit_a1 + ', parabola_fit_a2=' + this.parabola_fit_a2 + ', bg_acceleration=' + this.bg_acceleration + ')';
};
protoOf(DetermineBasalGlucoseStatusInput).hashCode = function () {
  var result = getNumberHashCode(this.glucose);
  result = imul(result, 31) + getNumberHashCode(this.noise) | 0;
  result = imul(result, 31) + getNumberHashCode(this.delta) | 0;
  result = imul(result, 31) + getNumberHashCode(this.short_avgdelta) | 0;
  result = imul(result, 31) + getNumberHashCode(this.long_avgdelta) | 0;
  result = imul(result, 31) + getNumberHashCode(this.date) | 0;
  result = imul(result, 31) + getNumberHashCode(this.dura_ISF_minutes) | 0;
  result = imul(result, 31) + getNumberHashCode(this.dura_ISF_average) | 0;
  result = imul(result, 31) + getNumberHashCode(this.parabola_fit_correlation) | 0;
  result = imul(result, 31) + getNumberHashCode(this.parabola_fit_a0) | 0;
  result = imul(result, 31) + getNumberHashCode(this.parabola_fit_a1) | 0;
  result = imul(result, 31) + getNumberHashCode(this.parabola_fit_a2) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bg_acceleration) | 0;
  return result;
};
protoOf(DetermineBasalGlucoseStatusInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalGlucoseStatusInput))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalGlucoseStatusInput ? other : THROW_CCE();
  if (!equals(this.glucose, tmp0_other_with_cast.glucose))
    return false;
  if (!equals(this.noise, tmp0_other_with_cast.noise))
    return false;
  if (!equals(this.delta, tmp0_other_with_cast.delta))
    return false;
  if (!equals(this.short_avgdelta, tmp0_other_with_cast.short_avgdelta))
    return false;
  if (!equals(this.long_avgdelta, tmp0_other_with_cast.long_avgdelta))
    return false;
  if (!equals(this.date, tmp0_other_with_cast.date))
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
function DetermineBasalCurrentTempInput(duration, rate, minutesrunning, temp) {
  temp = temp === VOID ? 'absolute' : temp;
  this.duration = duration;
  this.rate = rate;
  this.minutesrunning = minutesrunning;
  this.temp = temp;
}
protoOf(DetermineBasalCurrentTempInput).ve = function () {
  return this.duration;
};
protoOf(DetermineBasalCurrentTempInput).we = function () {
  return this.rate;
};
protoOf(DetermineBasalCurrentTempInput).xe = function () {
  return this.minutesrunning;
};
protoOf(DetermineBasalCurrentTempInput).ye = function () {
  return this.temp;
};
protoOf(DetermineBasalCurrentTempInput).j6 = function () {
  return this.duration;
};
protoOf(DetermineBasalCurrentTempInput).k6 = function () {
  return this.rate;
};
protoOf(DetermineBasalCurrentTempInput).ob = function () {
  return this.minutesrunning;
};
protoOf(DetermineBasalCurrentTempInput).pb = function () {
  return this.temp;
};
protoOf(DetermineBasalCurrentTempInput).ze = function (duration, rate, minutesrunning, temp) {
  return new DetermineBasalCurrentTempInput(duration, rate, minutesrunning, temp);
};
protoOf(DetermineBasalCurrentTempInput).copy = function (duration, rate, minutesrunning, temp, $super) {
  duration = duration === VOID ? this.duration : duration;
  rate = rate === VOID ? this.rate : rate;
  minutesrunning = minutesrunning === VOID ? this.minutesrunning : minutesrunning;
  temp = temp === VOID ? this.temp : temp;
  return this.ze(duration, rate, minutesrunning, temp);
};
protoOf(DetermineBasalCurrentTempInput).toString = function () {
  return 'DetermineBasalCurrentTempInput(duration=' + this.duration + ', rate=' + this.rate + ', minutesrunning=' + this.minutesrunning + ', temp=' + this.temp + ')';
};
protoOf(DetermineBasalCurrentTempInput).hashCode = function () {
  var result = this.duration;
  result = imul(result, 31) + getNumberHashCode(this.rate) | 0;
  result = imul(result, 31) + this.minutesrunning | 0;
  result = imul(result, 31) + getStringHashCode(this.temp) | 0;
  return result;
};
protoOf(DetermineBasalCurrentTempInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalCurrentTempInput))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalCurrentTempInput ? other : THROW_CCE();
  if (!(this.duration === tmp0_other_with_cast.duration))
    return false;
  if (!equals(this.rate, tmp0_other_with_cast.rate))
    return false;
  if (!(this.minutesrunning === tmp0_other_with_cast.minutesrunning))
    return false;
  if (!(this.temp === tmp0_other_with_cast.temp))
    return false;
  return true;
};
function DetermineBasalIobZeroTempInput(iob, basaliob, bolussnooze, activity, lastBolusTime, time) {
  this.iob = iob;
  this.basaliob = basaliob;
  this.bolussnooze = bolussnooze;
  this.activity = activity;
  this.lastBolusTime = lastBolusTime;
  this.time = time;
}
protoOf(DetermineBasalIobZeroTempInput).af = function () {
  return this.iob;
};
protoOf(DetermineBasalIobZeroTempInput).bf = function () {
  return this.basaliob;
};
protoOf(DetermineBasalIobZeroTempInput).cf = function () {
  return this.bolussnooze;
};
protoOf(DetermineBasalIobZeroTempInput).df = function () {
  return this.activity;
};
protoOf(DetermineBasalIobZeroTempInput).ef = function () {
  return this.lastBolusTime;
};
protoOf(DetermineBasalIobZeroTempInput).ff = function () {
  return this.time;
};
protoOf(DetermineBasalIobZeroTempInput).j6 = function () {
  return this.iob;
};
protoOf(DetermineBasalIobZeroTempInput).k6 = function () {
  return this.basaliob;
};
protoOf(DetermineBasalIobZeroTempInput).ob = function () {
  return this.bolussnooze;
};
protoOf(DetermineBasalIobZeroTempInput).pb = function () {
  return this.activity;
};
protoOf(DetermineBasalIobZeroTempInput).qb = function () {
  return this.lastBolusTime;
};
protoOf(DetermineBasalIobZeroTempInput).rb = function () {
  return this.time;
};
protoOf(DetermineBasalIobZeroTempInput).gf = function (iob, basaliob, bolussnooze, activity, lastBolusTime, time) {
  return new DetermineBasalIobZeroTempInput(iob, basaliob, bolussnooze, activity, lastBolusTime, time);
};
protoOf(DetermineBasalIobZeroTempInput).copy = function (iob, basaliob, bolussnooze, activity, lastBolusTime, time, $super) {
  iob = iob === VOID ? this.iob : iob;
  basaliob = basaliob === VOID ? this.basaliob : basaliob;
  bolussnooze = bolussnooze === VOID ? this.bolussnooze : bolussnooze;
  activity = activity === VOID ? this.activity : activity;
  lastBolusTime = lastBolusTime === VOID ? this.lastBolusTime : lastBolusTime;
  time = time === VOID ? this.time : time;
  return this.gf(iob, basaliob, bolussnooze, activity, lastBolusTime, time);
};
protoOf(DetermineBasalIobZeroTempInput).toString = function () {
  return 'DetermineBasalIobZeroTempInput(iob=' + this.iob + ', basaliob=' + this.basaliob + ', bolussnooze=' + this.bolussnooze + ', activity=' + this.activity + ', lastBolusTime=' + this.lastBolusTime + ', time=' + this.time + ')';
};
protoOf(DetermineBasalIobZeroTempInput).hashCode = function () {
  var result = getNumberHashCode(this.iob);
  result = imul(result, 31) + getNumberHashCode(this.basaliob) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bolussnooze) | 0;
  result = imul(result, 31) + getNumberHashCode(this.activity) | 0;
  result = imul(result, 31) + getNumberHashCode(this.lastBolusTime) | 0;
  result = imul(result, 31) + getNumberHashCode(this.time) | 0;
  return result;
};
protoOf(DetermineBasalIobZeroTempInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalIobZeroTempInput))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalIobZeroTempInput ? other : THROW_CCE();
  if (!equals(this.iob, tmp0_other_with_cast.iob))
    return false;
  if (!equals(this.basaliob, tmp0_other_with_cast.basaliob))
    return false;
  if (!equals(this.bolussnooze, tmp0_other_with_cast.bolussnooze))
    return false;
  if (!equals(this.activity, tmp0_other_with_cast.activity))
    return false;
  if (!equals(this.lastBolusTime, tmp0_other_with_cast.lastBolusTime))
    return false;
  if (!equals(this.time, tmp0_other_with_cast.time))
    return false;
  return true;
};
function DetermineBasalIobValueInput(iob, basaliob, bolussnooze, activity, lastBolusTime, time, iobWithZeroTemp) {
  iobWithZeroTemp = iobWithZeroTemp === VOID ? null : iobWithZeroTemp;
  this.iob = iob;
  this.basaliob = basaliob;
  this.bolussnooze = bolussnooze;
  this.activity = activity;
  this.lastBolusTime = lastBolusTime;
  this.time = time;
  this.iobWithZeroTemp = iobWithZeroTemp;
}
protoOf(DetermineBasalIobValueInput).af = function () {
  return this.iob;
};
protoOf(DetermineBasalIobValueInput).bf = function () {
  return this.basaliob;
};
protoOf(DetermineBasalIobValueInput).cf = function () {
  return this.bolussnooze;
};
protoOf(DetermineBasalIobValueInput).df = function () {
  return this.activity;
};
protoOf(DetermineBasalIobValueInput).ef = function () {
  return this.lastBolusTime;
};
protoOf(DetermineBasalIobValueInput).ff = function () {
  return this.time;
};
protoOf(DetermineBasalIobValueInput).hf = function () {
  return this.iobWithZeroTemp;
};
protoOf(DetermineBasalIobValueInput).j6 = function () {
  return this.iob;
};
protoOf(DetermineBasalIobValueInput).k6 = function () {
  return this.basaliob;
};
protoOf(DetermineBasalIobValueInput).ob = function () {
  return this.bolussnooze;
};
protoOf(DetermineBasalIobValueInput).pb = function () {
  return this.activity;
};
protoOf(DetermineBasalIobValueInput).qb = function () {
  return this.lastBolusTime;
};
protoOf(DetermineBasalIobValueInput).rb = function () {
  return this.time;
};
protoOf(DetermineBasalIobValueInput).sb = function () {
  return this.iobWithZeroTemp;
};
protoOf(DetermineBasalIobValueInput).if = function (iob, basaliob, bolussnooze, activity, lastBolusTime, time, iobWithZeroTemp) {
  return new DetermineBasalIobValueInput(iob, basaliob, bolussnooze, activity, lastBolusTime, time, iobWithZeroTemp);
};
protoOf(DetermineBasalIobValueInput).copy = function (iob, basaliob, bolussnooze, activity, lastBolusTime, time, iobWithZeroTemp, $super) {
  iob = iob === VOID ? this.iob : iob;
  basaliob = basaliob === VOID ? this.basaliob : basaliob;
  bolussnooze = bolussnooze === VOID ? this.bolussnooze : bolussnooze;
  activity = activity === VOID ? this.activity : activity;
  lastBolusTime = lastBolusTime === VOID ? this.lastBolusTime : lastBolusTime;
  time = time === VOID ? this.time : time;
  iobWithZeroTemp = iobWithZeroTemp === VOID ? this.iobWithZeroTemp : iobWithZeroTemp;
  return this.if(iob, basaliob, bolussnooze, activity, lastBolusTime, time, iobWithZeroTemp);
};
protoOf(DetermineBasalIobValueInput).toString = function () {
  return 'DetermineBasalIobValueInput(iob=' + this.iob + ', basaliob=' + this.basaliob + ', bolussnooze=' + this.bolussnooze + ', activity=' + this.activity + ', lastBolusTime=' + this.lastBolusTime + ', time=' + this.time + ', iobWithZeroTemp=' + toString_0(this.iobWithZeroTemp) + ')';
};
protoOf(DetermineBasalIobValueInput).hashCode = function () {
  var result = getNumberHashCode(this.iob);
  result = imul(result, 31) + getNumberHashCode(this.basaliob) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bolussnooze) | 0;
  result = imul(result, 31) + getNumberHashCode(this.activity) | 0;
  result = imul(result, 31) + getNumberHashCode(this.lastBolusTime) | 0;
  result = imul(result, 31) + getNumberHashCode(this.time) | 0;
  result = imul(result, 31) + (this.iobWithZeroTemp == null ? 0 : this.iobWithZeroTemp.hashCode()) | 0;
  return result;
};
protoOf(DetermineBasalIobValueInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalIobValueInput))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalIobValueInput ? other : THROW_CCE();
  if (!equals(this.iob, tmp0_other_with_cast.iob))
    return false;
  if (!equals(this.basaliob, tmp0_other_with_cast.basaliob))
    return false;
  if (!equals(this.bolussnooze, tmp0_other_with_cast.bolussnooze))
    return false;
  if (!equals(this.activity, tmp0_other_with_cast.activity))
    return false;
  if (!equals(this.lastBolusTime, tmp0_other_with_cast.lastBolusTime))
    return false;
  if (!equals(this.time, tmp0_other_with_cast.time))
    return false;
  if (!equals(this.iobWithZeroTemp, tmp0_other_with_cast.iobWithZeroTemp))
    return false;
  return true;
};
function DetermineBasalMealDataInput(carbs, mealCOB, slopeFromMaxDeviation, slopeFromMinDeviation, lastBolusTime, lastCarbTime, bwFound, bwCarbs, usedMinCarbsImpact) {
  usedMinCarbsImpact = usedMinCarbsImpact === VOID ? 0.0 : usedMinCarbsImpact;
  this.carbs = carbs;
  this.mealCOB = mealCOB;
  this.slopeFromMaxDeviation = slopeFromMaxDeviation;
  this.slopeFromMinDeviation = slopeFromMinDeviation;
  this.lastBolusTime = lastBolusTime;
  this.lastCarbTime = lastCarbTime;
  this.bwFound = bwFound;
  this.bwCarbs = bwCarbs;
  this.usedMinCarbsImpact = usedMinCarbsImpact;
}
protoOf(DetermineBasalMealDataInput).jf = function () {
  return this.carbs;
};
protoOf(DetermineBasalMealDataInput).kf = function () {
  return this.mealCOB;
};
protoOf(DetermineBasalMealDataInput).lf = function () {
  return this.slopeFromMaxDeviation;
};
protoOf(DetermineBasalMealDataInput).mf = function () {
  return this.slopeFromMinDeviation;
};
protoOf(DetermineBasalMealDataInput).ef = function () {
  return this.lastBolusTime;
};
protoOf(DetermineBasalMealDataInput).nf = function () {
  return this.lastCarbTime;
};
protoOf(DetermineBasalMealDataInput).of = function () {
  return this.bwFound;
};
protoOf(DetermineBasalMealDataInput).pf = function () {
  return this.bwCarbs;
};
protoOf(DetermineBasalMealDataInput).qf = function () {
  return this.usedMinCarbsImpact;
};
protoOf(DetermineBasalMealDataInput).j6 = function () {
  return this.carbs;
};
protoOf(DetermineBasalMealDataInput).k6 = function () {
  return this.mealCOB;
};
protoOf(DetermineBasalMealDataInput).ob = function () {
  return this.slopeFromMaxDeviation;
};
protoOf(DetermineBasalMealDataInput).pb = function () {
  return this.slopeFromMinDeviation;
};
protoOf(DetermineBasalMealDataInput).qb = function () {
  return this.lastBolusTime;
};
protoOf(DetermineBasalMealDataInput).rb = function () {
  return this.lastCarbTime;
};
protoOf(DetermineBasalMealDataInput).sb = function () {
  return this.bwFound;
};
protoOf(DetermineBasalMealDataInput).tb = function () {
  return this.bwCarbs;
};
protoOf(DetermineBasalMealDataInput).ub = function () {
  return this.usedMinCarbsImpact;
};
protoOf(DetermineBasalMealDataInput).rf = function (carbs, mealCOB, slopeFromMaxDeviation, slopeFromMinDeviation, lastBolusTime, lastCarbTime, bwFound, bwCarbs, usedMinCarbsImpact) {
  return new DetermineBasalMealDataInput(carbs, mealCOB, slopeFromMaxDeviation, slopeFromMinDeviation, lastBolusTime, lastCarbTime, bwFound, bwCarbs, usedMinCarbsImpact);
};
protoOf(DetermineBasalMealDataInput).copy = function (carbs, mealCOB, slopeFromMaxDeviation, slopeFromMinDeviation, lastBolusTime, lastCarbTime, bwFound, bwCarbs, usedMinCarbsImpact, $super) {
  carbs = carbs === VOID ? this.carbs : carbs;
  mealCOB = mealCOB === VOID ? this.mealCOB : mealCOB;
  slopeFromMaxDeviation = slopeFromMaxDeviation === VOID ? this.slopeFromMaxDeviation : slopeFromMaxDeviation;
  slopeFromMinDeviation = slopeFromMinDeviation === VOID ? this.slopeFromMinDeviation : slopeFromMinDeviation;
  lastBolusTime = lastBolusTime === VOID ? this.lastBolusTime : lastBolusTime;
  lastCarbTime = lastCarbTime === VOID ? this.lastCarbTime : lastCarbTime;
  bwFound = bwFound === VOID ? this.bwFound : bwFound;
  bwCarbs = bwCarbs === VOID ? this.bwCarbs : bwCarbs;
  usedMinCarbsImpact = usedMinCarbsImpact === VOID ? this.usedMinCarbsImpact : usedMinCarbsImpact;
  return this.rf(carbs, mealCOB, slopeFromMaxDeviation, slopeFromMinDeviation, lastBolusTime, lastCarbTime, bwFound, bwCarbs, usedMinCarbsImpact);
};
protoOf(DetermineBasalMealDataInput).toString = function () {
  return 'DetermineBasalMealDataInput(carbs=' + this.carbs + ', mealCOB=' + this.mealCOB + ', slopeFromMaxDeviation=' + this.slopeFromMaxDeviation + ', slopeFromMinDeviation=' + this.slopeFromMinDeviation + ', lastBolusTime=' + this.lastBolusTime + ', lastCarbTime=' + this.lastCarbTime + ', bwFound=' + this.bwFound + ', bwCarbs=' + this.bwCarbs + ', usedMinCarbsImpact=' + this.usedMinCarbsImpact + ')';
};
protoOf(DetermineBasalMealDataInput).hashCode = function () {
  var result = getNumberHashCode(this.carbs);
  result = imul(result, 31) + getNumberHashCode(this.mealCOB) | 0;
  result = imul(result, 31) + getNumberHashCode(this.slopeFromMaxDeviation) | 0;
  result = imul(result, 31) + getNumberHashCode(this.slopeFromMinDeviation) | 0;
  result = imul(result, 31) + getNumberHashCode(this.lastBolusTime) | 0;
  result = imul(result, 31) + getNumberHashCode(this.lastCarbTime) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.bwFound) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.bwCarbs) | 0;
  result = imul(result, 31) + getNumberHashCode(this.usedMinCarbsImpact) | 0;
  return result;
};
protoOf(DetermineBasalMealDataInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalMealDataInput))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalMealDataInput ? other : THROW_CCE();
  if (!equals(this.carbs, tmp0_other_with_cast.carbs))
    return false;
  if (!equals(this.mealCOB, tmp0_other_with_cast.mealCOB))
    return false;
  if (!equals(this.slopeFromMaxDeviation, tmp0_other_with_cast.slopeFromMaxDeviation))
    return false;
  if (!equals(this.slopeFromMinDeviation, tmp0_other_with_cast.slopeFromMinDeviation))
    return false;
  if (!equals(this.lastBolusTime, tmp0_other_with_cast.lastBolusTime))
    return false;
  if (!equals(this.lastCarbTime, tmp0_other_with_cast.lastCarbTime))
    return false;
  if (!(this.bwFound === tmp0_other_with_cast.bwFound))
    return false;
  if (!(this.bwCarbs === tmp0_other_with_cast.bwCarbs))
    return false;
  if (!equals(this.usedMinCarbsImpact, tmp0_other_with_cast.usedMinCarbsImpact))
    return false;
  return true;
};
function DetermineBasalAutosensInput(ratio) {
  this.ratio = ratio;
}
protoOf(DetermineBasalAutosensInput).sf = function () {
  return this.ratio;
};
protoOf(DetermineBasalAutosensInput).j6 = function () {
  return this.ratio;
};
protoOf(DetermineBasalAutosensInput).tf = function (ratio) {
  return new DetermineBasalAutosensInput(ratio);
};
protoOf(DetermineBasalAutosensInput).copy = function (ratio, $super) {
  ratio = ratio === VOID ? this.ratio : ratio;
  return this.tf(ratio);
};
protoOf(DetermineBasalAutosensInput).toString = function () {
  return 'DetermineBasalAutosensInput(ratio=' + this.ratio + ')';
};
protoOf(DetermineBasalAutosensInput).hashCode = function () {
  return getNumberHashCode(this.ratio);
};
protoOf(DetermineBasalAutosensInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalAutosensInput))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalAutosensInput ? other : THROW_CCE();
  if (!equals(this.ratio, tmp0_other_with_cast.ratio))
    return false;
  return true;
};
function DetermineBasalPredictions(IOB, ZT, COB, UAM) {
  IOB = IOB === VOID ? null : IOB;
  ZT = ZT === VOID ? null : ZT;
  COB = COB === VOID ? null : COB;
  UAM = UAM === VOID ? null : UAM;
  this.IOB = IOB;
  this.ZT = ZT;
  this.COB = COB;
  this.UAM = UAM;
}
protoOf(DetermineBasalPredictions).uf = function (_set____db54di) {
  this.IOB = _set____db54di;
};
protoOf(DetermineBasalPredictions).vf = function () {
  return this.IOB;
};
protoOf(DetermineBasalPredictions).wf = function (_set____db54di) {
  this.ZT = _set____db54di;
};
protoOf(DetermineBasalPredictions).xf = function () {
  return this.ZT;
};
protoOf(DetermineBasalPredictions).yf = function (_set____db54di) {
  this.COB = _set____db54di;
};
protoOf(DetermineBasalPredictions).zf = function () {
  return this.COB;
};
protoOf(DetermineBasalPredictions).ag = function (_set____db54di) {
  this.UAM = _set____db54di;
};
protoOf(DetermineBasalPredictions).bg = function () {
  return this.UAM;
};
protoOf(DetermineBasalPredictions).j6 = function () {
  return this.IOB;
};
protoOf(DetermineBasalPredictions).k6 = function () {
  return this.ZT;
};
protoOf(DetermineBasalPredictions).ob = function () {
  return this.COB;
};
protoOf(DetermineBasalPredictions).pb = function () {
  return this.UAM;
};
protoOf(DetermineBasalPredictions).cg = function (IOB, ZT, COB, UAM) {
  return new DetermineBasalPredictions(IOB, ZT, COB, UAM);
};
protoOf(DetermineBasalPredictions).copy = function (IOB, ZT, COB, UAM, $super) {
  IOB = IOB === VOID ? this.IOB : IOB;
  ZT = ZT === VOID ? this.ZT : ZT;
  COB = COB === VOID ? this.COB : COB;
  UAM = UAM === VOID ? this.UAM : UAM;
  return this.cg(IOB, ZT, COB, UAM);
};
protoOf(DetermineBasalPredictions).toString = function () {
  return 'DetermineBasalPredictions(IOB=' + toString(this.IOB) + ', ZT=' + toString(this.ZT) + ', COB=' + toString(this.COB) + ', UAM=' + toString(this.UAM) + ')';
};
protoOf(DetermineBasalPredictions).hashCode = function () {
  var result = this.IOB == null ? 0 : hashCode(this.IOB);
  result = imul(result, 31) + (this.ZT == null ? 0 : hashCode(this.ZT)) | 0;
  result = imul(result, 31) + (this.COB == null ? 0 : hashCode(this.COB)) | 0;
  result = imul(result, 31) + (this.UAM == null ? 0 : hashCode(this.UAM)) | 0;
  return result;
};
protoOf(DetermineBasalPredictions).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalPredictions))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalPredictions ? other : THROW_CCE();
  if (!equals(this.IOB, tmp0_other_with_cast.IOB))
    return false;
  if (!equals(this.ZT, tmp0_other_with_cast.ZT))
    return false;
  if (!equals(this.COB, tmp0_other_with_cast.COB))
    return false;
  if (!equals(this.UAM, tmp0_other_with_cast.UAM))
    return false;
  return true;
};
function DetermineBasalResult(algorithm, temp, bg, tick, eventualBG, targetBG, insulinReq, carbsReq, carbsReqWithin, units, deliverAt, sensitivityRatio, duration, rate, predBGs, COB, IOB, variable_sens, reason, autoISF_msg, consoleLog, consoleError) {
  algorithm = algorithm === VOID ? 'AUTO_ISF' : algorithm;
  temp = temp === VOID ? 'absolute' : temp;
  bg = bg === VOID ? null : bg;
  tick = tick === VOID ? null : tick;
  eventualBG = eventualBG === VOID ? null : eventualBG;
  targetBG = targetBG === VOID ? null : targetBG;
  insulinReq = insulinReq === VOID ? null : insulinReq;
  carbsReq = carbsReq === VOID ? null : carbsReq;
  carbsReqWithin = carbsReqWithin === VOID ? null : carbsReqWithin;
  units = units === VOID ? null : units;
  deliverAt = deliverAt === VOID ? null : deliverAt;
  sensitivityRatio = sensitivityRatio === VOID ? null : sensitivityRatio;
  duration = duration === VOID ? null : duration;
  rate = rate === VOID ? null : rate;
  predBGs = predBGs === VOID ? null : predBGs;
  COB = COB === VOID ? null : COB;
  IOB = IOB === VOID ? null : IOB;
  variable_sens = variable_sens === VOID ? null : variable_sens;
  reason = reason === VOID ? '' : reason;
  autoISF_msg = autoISF_msg === VOID ? '' : autoISF_msg;
  var tmp;
  if (consoleLog === VOID) {
    // Inline function 'kotlin.emptyArray' call
    tmp = [];
  } else {
    tmp = consoleLog;
  }
  consoleLog = tmp;
  var tmp_0;
  if (consoleError === VOID) {
    // Inline function 'kotlin.emptyArray' call
    tmp_0 = [];
  } else {
    tmp_0 = consoleError;
  }
  consoleError = tmp_0;
  this.algorithm = algorithm;
  this.temp = temp;
  this.bg = bg;
  this.tick = tick;
  this.eventualBG = eventualBG;
  this.targetBG = targetBG;
  this.insulinReq = insulinReq;
  this.carbsReq = carbsReq;
  this.carbsReqWithin = carbsReqWithin;
  this.units = units;
  this.deliverAt = deliverAt;
  this.sensitivityRatio = sensitivityRatio;
  this.duration = duration;
  this.rate = rate;
  this.predBGs = predBGs;
  this.COB = COB;
  this.IOB = IOB;
  this.variable_sens = variable_sens;
  this.reason = reason;
  this.autoISF_msg = autoISF_msg;
  this.consoleLog = consoleLog;
  this.consoleError = consoleError;
}
protoOf(DetermineBasalResult).dg = function (_set____db54di) {
  this.algorithm = _set____db54di;
};
protoOf(DetermineBasalResult).eg = function () {
  return this.algorithm;
};
protoOf(DetermineBasalResult).fg = function (_set____db54di) {
  this.temp = _set____db54di;
};
protoOf(DetermineBasalResult).ye = function () {
  return this.temp;
};
protoOf(DetermineBasalResult).gg = function (_set____db54di) {
  this.bg = _set____db54di;
};
protoOf(DetermineBasalResult).hg = function () {
  return this.bg;
};
protoOf(DetermineBasalResult).ig = function (_set____db54di) {
  this.tick = _set____db54di;
};
protoOf(DetermineBasalResult).jg = function () {
  return this.tick;
};
protoOf(DetermineBasalResult).kg = function (_set____db54di) {
  this.eventualBG = _set____db54di;
};
protoOf(DetermineBasalResult).lg = function () {
  return this.eventualBG;
};
protoOf(DetermineBasalResult).mg = function (_set____db54di) {
  this.targetBG = _set____db54di;
};
protoOf(DetermineBasalResult).ng = function () {
  return this.targetBG;
};
protoOf(DetermineBasalResult).og = function (_set____db54di) {
  this.insulinReq = _set____db54di;
};
protoOf(DetermineBasalResult).pg = function () {
  return this.insulinReq;
};
protoOf(DetermineBasalResult).qg = function (_set____db54di) {
  this.carbsReq = _set____db54di;
};
protoOf(DetermineBasalResult).rg = function () {
  return this.carbsReq;
};
protoOf(DetermineBasalResult).sg = function (_set____db54di) {
  this.carbsReqWithin = _set____db54di;
};
protoOf(DetermineBasalResult).tg = function () {
  return this.carbsReqWithin;
};
protoOf(DetermineBasalResult).ug = function (_set____db54di) {
  this.units = _set____db54di;
};
protoOf(DetermineBasalResult).vg = function () {
  return this.units;
};
protoOf(DetermineBasalResult).wg = function (_set____db54di) {
  this.deliverAt = _set____db54di;
};
protoOf(DetermineBasalResult).xg = function () {
  return this.deliverAt;
};
protoOf(DetermineBasalResult).yg = function (_set____db54di) {
  this.sensitivityRatio = _set____db54di;
};
protoOf(DetermineBasalResult).zg = function () {
  return this.sensitivityRatio;
};
protoOf(DetermineBasalResult).ah = function (_set____db54di) {
  this.duration = _set____db54di;
};
protoOf(DetermineBasalResult).ve = function () {
  return this.duration;
};
protoOf(DetermineBasalResult).bh = function (_set____db54di) {
  this.rate = _set____db54di;
};
protoOf(DetermineBasalResult).we = function () {
  return this.rate;
};
protoOf(DetermineBasalResult).ch = function (_set____db54di) {
  this.predBGs = _set____db54di;
};
protoOf(DetermineBasalResult).dh = function () {
  return this.predBGs;
};
protoOf(DetermineBasalResult).eh = function (_set____db54di) {
  this.COB = _set____db54di;
};
protoOf(DetermineBasalResult).zf = function () {
  return this.COB;
};
protoOf(DetermineBasalResult).fh = function (_set____db54di) {
  this.IOB = _set____db54di;
};
protoOf(DetermineBasalResult).vf = function () {
  return this.IOB;
};
protoOf(DetermineBasalResult).gh = function (_set____db54di) {
  this.variable_sens = _set____db54di;
};
protoOf(DetermineBasalResult).ea = function () {
  return this.variable_sens;
};
protoOf(DetermineBasalResult).hh = function (_set____db54di) {
  this.reason = _set____db54di;
};
protoOf(DetermineBasalResult).ih = function () {
  return this.reason;
};
protoOf(DetermineBasalResult).jh = function (_set____db54di) {
  this.autoISF_msg = _set____db54di;
};
protoOf(DetermineBasalResult).kh = function () {
  return this.autoISF_msg;
};
protoOf(DetermineBasalResult).lh = function (_set____db54di) {
  this.consoleLog = _set____db54di;
};
protoOf(DetermineBasalResult).mh = function () {
  return this.consoleLog;
};
protoOf(DetermineBasalResult).nh = function (_set____db54di) {
  this.consoleError = _set____db54di;
};
protoOf(DetermineBasalResult).oh = function () {
  return this.consoleError;
};
protoOf(DetermineBasalResult).j6 = function () {
  return this.algorithm;
};
protoOf(DetermineBasalResult).k6 = function () {
  return this.temp;
};
protoOf(DetermineBasalResult).ob = function () {
  return this.bg;
};
protoOf(DetermineBasalResult).pb = function () {
  return this.tick;
};
protoOf(DetermineBasalResult).qb = function () {
  return this.eventualBG;
};
protoOf(DetermineBasalResult).rb = function () {
  return this.targetBG;
};
protoOf(DetermineBasalResult).sb = function () {
  return this.insulinReq;
};
protoOf(DetermineBasalResult).tb = function () {
  return this.carbsReq;
};
protoOf(DetermineBasalResult).ub = function () {
  return this.carbsReqWithin;
};
protoOf(DetermineBasalResult).vb = function () {
  return this.units;
};
protoOf(DetermineBasalResult).wb = function () {
  return this.deliverAt;
};
protoOf(DetermineBasalResult).xb = function () {
  return this.sensitivityRatio;
};
protoOf(DetermineBasalResult).yb = function () {
  return this.duration;
};
protoOf(DetermineBasalResult).zb = function () {
  return this.rate;
};
protoOf(DetermineBasalResult).ac = function () {
  return this.predBGs;
};
protoOf(DetermineBasalResult).bc = function () {
  return this.COB;
};
protoOf(DetermineBasalResult).cc = function () {
  return this.IOB;
};
protoOf(DetermineBasalResult).dc = function () {
  return this.variable_sens;
};
protoOf(DetermineBasalResult).ec = function () {
  return this.reason;
};
protoOf(DetermineBasalResult).fc = function () {
  return this.autoISF_msg;
};
protoOf(DetermineBasalResult).gc = function () {
  return this.consoleLog;
};
protoOf(DetermineBasalResult).hc = function () {
  return this.consoleError;
};
protoOf(DetermineBasalResult).ph = function (algorithm, temp, bg, tick, eventualBG, targetBG, insulinReq, carbsReq, carbsReqWithin, units, deliverAt, sensitivityRatio, duration, rate, predBGs, COB, IOB, variable_sens, reason, autoISF_msg, consoleLog, consoleError) {
  return new DetermineBasalResult(algorithm, temp, bg, tick, eventualBG, targetBG, insulinReq, carbsReq, carbsReqWithin, units, deliverAt, sensitivityRatio, duration, rate, predBGs, COB, IOB, variable_sens, reason, autoISF_msg, consoleLog, consoleError);
};
protoOf(DetermineBasalResult).copy = function (algorithm, temp, bg, tick, eventualBG, targetBG, insulinReq, carbsReq, carbsReqWithin, units, deliverAt, sensitivityRatio, duration, rate, predBGs, COB, IOB, variable_sens, reason, autoISF_msg, consoleLog, consoleError, $super) {
  algorithm = algorithm === VOID ? this.algorithm : algorithm;
  temp = temp === VOID ? this.temp : temp;
  bg = bg === VOID ? this.bg : bg;
  tick = tick === VOID ? this.tick : tick;
  eventualBG = eventualBG === VOID ? this.eventualBG : eventualBG;
  targetBG = targetBG === VOID ? this.targetBG : targetBG;
  insulinReq = insulinReq === VOID ? this.insulinReq : insulinReq;
  carbsReq = carbsReq === VOID ? this.carbsReq : carbsReq;
  carbsReqWithin = carbsReqWithin === VOID ? this.carbsReqWithin : carbsReqWithin;
  units = units === VOID ? this.units : units;
  deliverAt = deliverAt === VOID ? this.deliverAt : deliverAt;
  sensitivityRatio = sensitivityRatio === VOID ? this.sensitivityRatio : sensitivityRatio;
  duration = duration === VOID ? this.duration : duration;
  rate = rate === VOID ? this.rate : rate;
  predBGs = predBGs === VOID ? this.predBGs : predBGs;
  COB = COB === VOID ? this.COB : COB;
  IOB = IOB === VOID ? this.IOB : IOB;
  variable_sens = variable_sens === VOID ? this.variable_sens : variable_sens;
  reason = reason === VOID ? this.reason : reason;
  autoISF_msg = autoISF_msg === VOID ? this.autoISF_msg : autoISF_msg;
  consoleLog = consoleLog === VOID ? this.consoleLog : consoleLog;
  consoleError = consoleError === VOID ? this.consoleError : consoleError;
  return this.ph(algorithm, temp, bg, tick, eventualBG, targetBG, insulinReq, carbsReq, carbsReqWithin, units, deliverAt, sensitivityRatio, duration, rate, predBGs, COB, IOB, variable_sens, reason, autoISF_msg, consoleLog, consoleError);
};
protoOf(DetermineBasalResult).toString = function () {
  return 'DetermineBasalResult(algorithm=' + this.algorithm + ', temp=' + this.temp + ', bg=' + this.bg + ', tick=' + this.tick + ', eventualBG=' + this.eventualBG + ', targetBG=' + this.targetBG + ', insulinReq=' + this.insulinReq + ', carbsReq=' + this.carbsReq + ', carbsReqWithin=' + this.carbsReqWithin + ', units=' + this.units + ', deliverAt=' + this.deliverAt + ', sensitivityRatio=' + this.sensitivityRatio + ', duration=' + this.duration + ', rate=' + this.rate + ', predBGs=' + toString_0(this.predBGs) + ', COB=' + this.COB + ', IOB=' + this.IOB + ', variable_sens=' + this.variable_sens + ', reason=' + this.reason + ', autoISF_msg=' + this.autoISF_msg + ', consoleLog=' + toString(this.consoleLog) + ', consoleError=' + toString(this.consoleError) + ')';
};
protoOf(DetermineBasalResult).hashCode = function () {
  var result = getStringHashCode(this.algorithm);
  result = imul(result, 31) + getStringHashCode(this.temp) | 0;
  result = imul(result, 31) + (this.bg == null ? 0 : getNumberHashCode(this.bg)) | 0;
  result = imul(result, 31) + (this.tick == null ? 0 : getStringHashCode(this.tick)) | 0;
  result = imul(result, 31) + (this.eventualBG == null ? 0 : getNumberHashCode(this.eventualBG)) | 0;
  result = imul(result, 31) + (this.targetBG == null ? 0 : getNumberHashCode(this.targetBG)) | 0;
  result = imul(result, 31) + (this.insulinReq == null ? 0 : getNumberHashCode(this.insulinReq)) | 0;
  result = imul(result, 31) + (this.carbsReq == null ? 0 : this.carbsReq) | 0;
  result = imul(result, 31) + (this.carbsReqWithin == null ? 0 : this.carbsReqWithin) | 0;
  result = imul(result, 31) + (this.units == null ? 0 : getNumberHashCode(this.units)) | 0;
  result = imul(result, 31) + (this.deliverAt == null ? 0 : getNumberHashCode(this.deliverAt)) | 0;
  result = imul(result, 31) + (this.sensitivityRatio == null ? 0 : getNumberHashCode(this.sensitivityRatio)) | 0;
  result = imul(result, 31) + (this.duration == null ? 0 : this.duration) | 0;
  result = imul(result, 31) + (this.rate == null ? 0 : getNumberHashCode(this.rate)) | 0;
  result = imul(result, 31) + (this.predBGs == null ? 0 : this.predBGs.hashCode()) | 0;
  result = imul(result, 31) + (this.COB == null ? 0 : getNumberHashCode(this.COB)) | 0;
  result = imul(result, 31) + (this.IOB == null ? 0 : getNumberHashCode(this.IOB)) | 0;
  result = imul(result, 31) + (this.variable_sens == null ? 0 : getNumberHashCode(this.variable_sens)) | 0;
  result = imul(result, 31) + getStringHashCode(this.reason) | 0;
  result = imul(result, 31) + getStringHashCode(this.autoISF_msg) | 0;
  result = imul(result, 31) + hashCode(this.consoleLog) | 0;
  result = imul(result, 31) + hashCode(this.consoleError) | 0;
  return result;
};
protoOf(DetermineBasalResult).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalResult))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalResult ? other : THROW_CCE();
  if (!(this.algorithm === tmp0_other_with_cast.algorithm))
    return false;
  if (!(this.temp === tmp0_other_with_cast.temp))
    return false;
  if (!equals(this.bg, tmp0_other_with_cast.bg))
    return false;
  if (!(this.tick == tmp0_other_with_cast.tick))
    return false;
  if (!equals(this.eventualBG, tmp0_other_with_cast.eventualBG))
    return false;
  if (!equals(this.targetBG, tmp0_other_with_cast.targetBG))
    return false;
  if (!equals(this.insulinReq, tmp0_other_with_cast.insulinReq))
    return false;
  if (!(this.carbsReq == tmp0_other_with_cast.carbsReq))
    return false;
  if (!(this.carbsReqWithin == tmp0_other_with_cast.carbsReqWithin))
    return false;
  if (!equals(this.units, tmp0_other_with_cast.units))
    return false;
  if (!equals(this.deliverAt, tmp0_other_with_cast.deliverAt))
    return false;
  if (!equals(this.sensitivityRatio, tmp0_other_with_cast.sensitivityRatio))
    return false;
  if (!(this.duration == tmp0_other_with_cast.duration))
    return false;
  if (!equals(this.rate, tmp0_other_with_cast.rate))
    return false;
  if (!equals(this.predBGs, tmp0_other_with_cast.predBGs))
    return false;
  if (!equals(this.COB, tmp0_other_with_cast.COB))
    return false;
  if (!equals(this.IOB, tmp0_other_with_cast.IOB))
    return false;
  if (!equals(this.variable_sens, tmp0_other_with_cast.variable_sens))
    return false;
  if (!(this.reason === tmp0_other_with_cast.reason))
    return false;
  if (!(this.autoISF_msg === tmp0_other_with_cast.autoISF_msg))
    return false;
  if (!equals(this.consoleLog, tmp0_other_with_cast.consoleLog))
    return false;
  if (!equals(this.consoleError, tmp0_other_with_cast.consoleError))
    return false;
  return true;
};
function DetermineBasalInput(profile, glucose_status, currenttemp, iob_data_array, meal_data, autosens_data, microBolusAllowed, currentTime, currentHour, currentMinute, flatBGsDetected) {
  this.profile = profile;
  this.glucose_status = glucose_status;
  this.currenttemp = currenttemp;
  this.iob_data_array = iob_data_array;
  this.meal_data = meal_data;
  this.autosens_data = autosens_data;
  this.microBolusAllowed = microBolusAllowed;
  this.currentTime = currentTime;
  this.currentHour = currentHour;
  this.currentMinute = currentMinute;
  this.flatBGsDetected = flatBGsDetected;
}
protoOf(DetermineBasalInput).qh = function () {
  return this.profile;
};
protoOf(DetermineBasalInput).rh = function () {
  return this.glucose_status;
};
protoOf(DetermineBasalInput).sh = function () {
  return this.currenttemp;
};
protoOf(DetermineBasalInput).th = function () {
  return this.iob_data_array;
};
protoOf(DetermineBasalInput).uh = function () {
  return this.meal_data;
};
protoOf(DetermineBasalInput).vh = function () {
  return this.autosens_data;
};
protoOf(DetermineBasalInput).wh = function () {
  return this.microBolusAllowed;
};
protoOf(DetermineBasalInput).xh = function () {
  return this.currentTime;
};
protoOf(DetermineBasalInput).yh = function () {
  return this.currentHour;
};
protoOf(DetermineBasalInput).zh = function () {
  return this.currentMinute;
};
protoOf(DetermineBasalInput).ai = function () {
  return this.flatBGsDetected;
};
protoOf(DetermineBasalInput).j6 = function () {
  return this.profile;
};
protoOf(DetermineBasalInput).k6 = function () {
  return this.glucose_status;
};
protoOf(DetermineBasalInput).ob = function () {
  return this.currenttemp;
};
protoOf(DetermineBasalInput).pb = function () {
  return this.iob_data_array;
};
protoOf(DetermineBasalInput).qb = function () {
  return this.meal_data;
};
protoOf(DetermineBasalInput).rb = function () {
  return this.autosens_data;
};
protoOf(DetermineBasalInput).sb = function () {
  return this.microBolusAllowed;
};
protoOf(DetermineBasalInput).tb = function () {
  return this.currentTime;
};
protoOf(DetermineBasalInput).ub = function () {
  return this.currentHour;
};
protoOf(DetermineBasalInput).vb = function () {
  return this.currentMinute;
};
protoOf(DetermineBasalInput).wb = function () {
  return this.flatBGsDetected;
};
protoOf(DetermineBasalInput).bi = function (profile, glucose_status, currenttemp, iob_data_array, meal_data, autosens_data, microBolusAllowed, currentTime, currentHour, currentMinute, flatBGsDetected) {
  return new DetermineBasalInput(profile, glucose_status, currenttemp, iob_data_array, meal_data, autosens_data, microBolusAllowed, currentTime, currentHour, currentMinute, flatBGsDetected);
};
protoOf(DetermineBasalInput).copy = function (profile, glucose_status, currenttemp, iob_data_array, meal_data, autosens_data, microBolusAllowed, currentTime, currentHour, currentMinute, flatBGsDetected, $super) {
  profile = profile === VOID ? this.profile : profile;
  glucose_status = glucose_status === VOID ? this.glucose_status : glucose_status;
  currenttemp = currenttemp === VOID ? this.currenttemp : currenttemp;
  iob_data_array = iob_data_array === VOID ? this.iob_data_array : iob_data_array;
  meal_data = meal_data === VOID ? this.meal_data : meal_data;
  autosens_data = autosens_data === VOID ? this.autosens_data : autosens_data;
  microBolusAllowed = microBolusAllowed === VOID ? this.microBolusAllowed : microBolusAllowed;
  currentTime = currentTime === VOID ? this.currentTime : currentTime;
  currentHour = currentHour === VOID ? this.currentHour : currentHour;
  currentMinute = currentMinute === VOID ? this.currentMinute : currentMinute;
  flatBGsDetected = flatBGsDetected === VOID ? this.flatBGsDetected : flatBGsDetected;
  return this.bi(profile, glucose_status, currenttemp, iob_data_array, meal_data, autosens_data, microBolusAllowed, currentTime, currentHour, currentMinute, flatBGsDetected);
};
protoOf(DetermineBasalInput).toString = function () {
  return 'DetermineBasalInput(profile=' + this.profile.toString() + ', glucose_status=' + this.glucose_status.toString() + ', currenttemp=' + this.currenttemp.toString() + ', iob_data_array=' + toString(this.iob_data_array) + ', meal_data=' + this.meal_data.toString() + ', autosens_data=' + this.autosens_data.toString() + ', microBolusAllowed=' + this.microBolusAllowed + ', currentTime=' + this.currentTime + ', currentHour=' + this.currentHour + ', currentMinute=' + this.currentMinute + ', flatBGsDetected=' + this.flatBGsDetected + ')';
};
protoOf(DetermineBasalInput).hashCode = function () {
  var result = this.profile.hashCode();
  result = imul(result, 31) + this.glucose_status.hashCode() | 0;
  result = imul(result, 31) + this.currenttemp.hashCode() | 0;
  result = imul(result, 31) + hashCode(this.iob_data_array) | 0;
  result = imul(result, 31) + this.meal_data.hashCode() | 0;
  result = imul(result, 31) + this.autosens_data.hashCode() | 0;
  result = imul(result, 31) + getBooleanHashCode(this.microBolusAllowed) | 0;
  result = imul(result, 31) + getNumberHashCode(this.currentTime) | 0;
  result = imul(result, 31) + this.currentHour | 0;
  result = imul(result, 31) + this.currentMinute | 0;
  result = imul(result, 31) + getBooleanHashCode(this.flatBGsDetected) | 0;
  return result;
};
protoOf(DetermineBasalInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof DetermineBasalInput))
    return false;
  var tmp0_other_with_cast = other instanceof DetermineBasalInput ? other : THROW_CCE();
  if (!this.profile.equals(tmp0_other_with_cast.profile))
    return false;
  if (!this.glucose_status.equals(tmp0_other_with_cast.glucose_status))
    return false;
  if (!this.currenttemp.equals(tmp0_other_with_cast.currenttemp))
    return false;
  if (!equals(this.iob_data_array, tmp0_other_with_cast.iob_data_array))
    return false;
  if (!this.meal_data.equals(tmp0_other_with_cast.meal_data))
    return false;
  if (!this.autosens_data.equals(tmp0_other_with_cast.autosens_data))
    return false;
  if (!(this.microBolusAllowed === tmp0_other_with_cast.microBolusAllowed))
    return false;
  if (!equals(this.currentTime, tmp0_other_with_cast.currentTime))
    return false;
  if (!(this.currentHour === tmp0_other_with_cast.currentHour))
    return false;
  if (!(this.currentMinute === tmp0_other_with_cast.currentMinute))
    return false;
  if (!(this.flatBGsDetected === tmp0_other_with_cast.flatBGsDetected))
    return false;
  return true;
};
function get_RAPID_MODEL_NAMES() {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  return RAPID_MODEL_NAMES;
}
var RAPID_MODEL_NAMES;
function get_ULTRA_RAPID_MODEL_NAMES() {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  return ULTRA_RAPID_MODEL_NAMES;
}
var ULTRA_RAPID_MODEL_NAMES;
function get_FREE_PEAK_MODEL_NAMES() {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  return FREE_PEAK_MODEL_NAMES;
}
var FREE_PEAK_MODEL_NAMES;
function get_LYUMJEV_MODEL_NAMES() {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  return LYUMJEV_MODEL_NAMES;
}
var LYUMJEV_MODEL_NAMES;
var ResolvedInsulinType_UNKNOWN_instance;
var ResolvedInsulinType_OREF_RAPID_ACTING_instance;
var ResolvedInsulinType_OREF_ULTRA_RAPID_ACTING_instance;
var ResolvedInsulinType_OREF_FREE_PEAK_instance;
var ResolvedInsulinType_OREF_LYUMJEV_instance;
var ResolvedInsulinType_entriesInitialized;
function ResolvedInsulinType_initEntries() {
  if (ResolvedInsulinType_entriesInitialized)
    return Unit_instance;
  ResolvedInsulinType_entriesInitialized = true;
  ResolvedInsulinType_UNKNOWN_instance = new ResolvedInsulinType('UNKNOWN', 0);
  ResolvedInsulinType_OREF_RAPID_ACTING_instance = new ResolvedInsulinType('OREF_RAPID_ACTING', 1);
  ResolvedInsulinType_OREF_ULTRA_RAPID_ACTING_instance = new ResolvedInsulinType('OREF_ULTRA_RAPID_ACTING', 2);
  ResolvedInsulinType_OREF_FREE_PEAK_instance = new ResolvedInsulinType('OREF_FREE_PEAK', 3);
  ResolvedInsulinType_OREF_LYUMJEV_instance = new ResolvedInsulinType('OREF_LYUMJEV', 4);
}
function ResolvedInsulinType(name, ordinal) {
  Enum.call(this, name, ordinal);
}
function ResolvedInsulinConfig(type, label, diaHours, peakMinutes, insulinEndTimeMs, sourceModelString, usedCustomPeak, wasDiaClamped) {
  this.ci_1 = type;
  this.di_1 = label;
  this.ei_1 = diaHours;
  this.fi_1 = peakMinutes;
  this.gi_1 = insulinEndTimeMs;
  this.hi_1 = sourceModelString;
  this.ii_1 = usedCustomPeak;
  this.ji_1 = wasDiaClamped;
}
protoOf(ResolvedInsulinConfig).toString = function () {
  return 'ResolvedInsulinConfig(type=' + this.ci_1.toString() + ', label=' + this.di_1 + ', diaHours=' + this.ei_1 + ', peakMinutes=' + this.fi_1 + ', insulinEndTimeMs=' + this.gi_1.toString() + ', sourceModelString=' + this.hi_1 + ', usedCustomPeak=' + this.ii_1 + ', wasDiaClamped=' + this.ji_1 + ')';
};
protoOf(ResolvedInsulinConfig).hashCode = function () {
  var result = this.ci_1.hashCode();
  result = imul(result, 31) + getStringHashCode(this.di_1) | 0;
  result = imul(result, 31) + getNumberHashCode(this.ei_1) | 0;
  result = imul(result, 31) + this.fi_1 | 0;
  result = imul(result, 31) + this.gi_1.hashCode() | 0;
  result = imul(result, 31) + getStringHashCode(this.hi_1) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.ii_1) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.ji_1) | 0;
  return result;
};
protoOf(ResolvedInsulinConfig).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof ResolvedInsulinConfig))
    return false;
  var tmp0_other_with_cast = other instanceof ResolvedInsulinConfig ? other : THROW_CCE();
  if (!this.ci_1.equals(tmp0_other_with_cast.ci_1))
    return false;
  if (!(this.di_1 === tmp0_other_with_cast.di_1))
    return false;
  if (!equals(this.ei_1, tmp0_other_with_cast.ei_1))
    return false;
  if (!(this.fi_1 === tmp0_other_with_cast.fi_1))
    return false;
  if (!this.gi_1.equals(tmp0_other_with_cast.gi_1))
    return false;
  if (!(this.hi_1 === tmp0_other_with_cast.hi_1))
    return false;
  if (!(this.ii_1 === tmp0_other_with_cast.ii_1))
    return false;
  if (!(this.ji_1 === tmp0_other_with_cast.ji_1))
    return false;
  return true;
};
function resolveInsulinConfig(profile) {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  return resolveInsulinConfig_1(profile.dia, profile.insulinModel, profile.insulinPeakTime, profile.useCustomPeakTime);
}
function resolveInsulinConfig_0(profile) {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  return resolveInsulinConfig_1(profile.dia, profile.insulinModel, profile.insulinPeakTime, profile.useCustomPeakTime);
}
function resolveInsulinConfig_1(diaHours, insulinModel, insulinPeakTime, useCustomPeakTime) {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  // Inline function 'kotlin.text.lowercase' call
  // Inline function 'kotlin.text.trim' call
  // Inline function 'kotlin.js.asDynamic' call
  var normalizedModel = toString(trim(isCharSequence(insulinModel) ? insulinModel : THROW_CCE())).toLowerCase();
  var resolvedType = get_LYUMJEV_MODEL_NAMES().q(normalizedModel) ? ResolvedInsulinType_OREF_LYUMJEV_getInstance() : get_FREE_PEAK_MODEL_NAMES().q(normalizedModel) ? ResolvedInsulinType_OREF_FREE_PEAK_getInstance() : useCustomPeakTime ? ResolvedInsulinType_OREF_FREE_PEAK_getInstance() : get_ULTRA_RAPID_MODEL_NAMES().q(normalizedModel) ? ResolvedInsulinType_OREF_ULTRA_RAPID_ACTING_getInstance() : get_RAPID_MODEL_NAMES().q(normalizedModel) ? ResolvedInsulinType_OREF_RAPID_ACTING_getInstance() : ResolvedInsulinType_UNKNOWN_getInstance();
  var clampedDia = coerceAtLeast(diaHours, 5.0);
  var tmp;
  switch (resolvedType.w_1) {
    case 1:
    case 0:
      tmp = 75;
      break;
    case 2:
      tmp = 55;
      break;
    case 4:
      tmp = 45;
      break;
    case 3:
      tmp = clampFreePeak(insulinPeakTime);
      break;
    default:
      noWhenBranchMatchedException();
      break;
  }
  var peakMinutes = tmp;
  var tmp_0;
  switch (resolvedType.w_1) {
    case 0:
      tmp_0 = 'Unknown';
      break;
    case 1:
      tmp_0 = 'Rapid-Acting';
      break;
    case 2:
      tmp_0 = 'Ultra-Rapid';
      break;
    case 3:
      tmp_0 = 'Free-Peak';
      break;
    case 4:
      tmp_0 = 'Lyumjev';
      break;
    default:
      noWhenBranchMatchedException();
      break;
  }
  return new ResolvedInsulinConfig(resolvedType, tmp_0, clampedDia, peakMinutes, numberToLong(clampedDia * 60.0 * 60000.0), insulinModel, resolvedType.equals(ResolvedInsulinType_OREF_FREE_PEAK_getInstance()), !(clampedDia === diaHours));
}
function predictionPeakDelayMinutes(insulinConfig) {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  return insulinConfig.fi_1 + 30 | 0;
}
function clampFreePeak(insulinPeakTime) {
  _init_properties_InsulinModelResolver_kt__ktj89x();
  var requestedPeak = insulinPeakTime > 0 ? insulinPeakTime : 75;
  return coerceIn(requestedPeak, 35, 120);
}
function ResolvedInsulinType_UNKNOWN_getInstance() {
  ResolvedInsulinType_initEntries();
  return ResolvedInsulinType_UNKNOWN_instance;
}
function ResolvedInsulinType_OREF_RAPID_ACTING_getInstance() {
  ResolvedInsulinType_initEntries();
  return ResolvedInsulinType_OREF_RAPID_ACTING_instance;
}
function ResolvedInsulinType_OREF_ULTRA_RAPID_ACTING_getInstance() {
  ResolvedInsulinType_initEntries();
  return ResolvedInsulinType_OREF_ULTRA_RAPID_ACTING_instance;
}
function ResolvedInsulinType_OREF_FREE_PEAK_getInstance() {
  ResolvedInsulinType_initEntries();
  return ResolvedInsulinType_OREF_FREE_PEAK_instance;
}
function ResolvedInsulinType_OREF_LYUMJEV_getInstance() {
  ResolvedInsulinType_initEntries();
  return ResolvedInsulinType_OREF_LYUMJEV_instance;
}
var properties_initialized_InsulinModelResolver_kt_ftzlnr;
function _init_properties_InsulinModelResolver_kt__ktj89x() {
  if (!properties_initialized_InsulinModelResolver_kt_ftzlnr) {
    properties_initialized_InsulinModelResolver_kt_ftzlnr = true;
    RAPID_MODEL_NAMES = setOf(['', 'rapid', 'rapid-acting', 'rapid_acting', 'rapid/novolog/humalog', 'novolog', 'novorapid', 'humalog', 'apidra', 'oref_rapid_acting', 'oref-rapid-acting']);
    ULTRA_RAPID_MODEL_NAMES = setOf(['ultra-rapid', 'ultra_rapid', 'ultra rapid', 'ultra-rapid/fiasp', 'fiasp', 'oref_ultra_rapid_acting', 'oref-ultra-rapid-acting']);
    FREE_PEAK_MODEL_NAMES = setOf(['free-peak', 'free_peak', 'free peak', 'custom', 'oref_free_peak', 'oref-free-peak']);
    LYUMJEV_MODEL_NAMES = setOf(['lyumjev', 'oref_lyumjev', 'oref-lyumjev']);
  }
}
function calculateBolusIob($this, input, atTime, insulinConfig) {
  var total = new IobResult(atTime);
  // Inline function 'kotlin.collections.forEach' call
  var indexedObject = input.boluses;
  var inductionVariable = 0;
  var last = indexedObject.length;
  while (inductionVariable < last) {
    var element = indexedObject[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    $l$block: {
      // Inline function 'app.aaps.calc.IobEngine.calculateBolusIob.<anonymous>' call
      if (!element.isValid || element.timestamp >= atTime || element.type === 'PRIMING') {
        break $l$block;
      }
      var contribution = calculateBolusContribution(IobEngine_instance, element, atTime, insulinConfig);
      total = plus(total, IobEngine_instance, contribution);
      if (element.amount > 0 && element.timestamp > total.lastBolusTime) {
        total = total.copy(VOID, VOID, VOID, VOID, VOID, VOID, VOID, element.timestamp);
      }
      if (!(element.type === 'SMB')) {
        var timeSinceTreatment = atTime - element.timestamp;
        var snoozeTime = element.timestamp + timeSinceTreatment * input.bolusSnoozeDivisor;
        var snoozeContribution = calculateBolusContribution(IobEngine_instance, element, snoozeTime, insulinConfig);
        total = total.copy(VOID, VOID, VOID, total.bolussnooze + snoozeContribution.iob);
      }
    }
  }
  if (!input.pumpFakingTempsByExtendedBoluses) {
    total = plus(total, $this, calculateExtendedBolusIob($this, input, atTime, insulinConfig));
  }
  return total;
}
function calculateBasalIob($this, input, atTime, insulinConfig) {
  var total = new IobResult(atTime);
  // Inline function 'kotlin.collections.forEach' call
  var indexedObject = input.tempBasals;
  var inductionVariable = 0;
  var last = indexedObject.length;
  while (inductionVariable < last) {
    var element = indexedObject[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    // Inline function 'app.aaps.calc.IobEngine.calculateBasalIob.<anonymous>' call
    total = plus(total, IobEngine_instance, calculateTempBasalIob(IobEngine_instance, truncateTempBasalToNow(IobEngine_instance, element, input.now), atTime, input.profile, insulinConfig, input.autosens, input.exerciseMode, input.halfBasalExerciseTarget, input.isTempTarget));
  }
  if (input.pumpFakingTempsByExtendedBoluses) {
    total = plus(total, $this, calculateExtendedBolusAsBasalIob($this, input, atTime, insulinConfig));
  }
  return total;
}
function calculateExtendedBolusIob($this, input, atTime, insulinConfig) {
  var total = new IobResult(atTime);
  // Inline function 'kotlin.collections.forEach' call
  var indexedObject = input.extendedBoluses;
  var inductionVariable = 0;
  var last = indexedObject.length;
  while (inductionVariable < last) {
    var element = indexedObject[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    // Inline function 'app.aaps.calc.IobEngine.calculateExtendedBolusIob.<anonymous>' call
    total = plus(total, IobEngine_instance, calculateExtendedBolusContribution(IobEngine_instance, truncateExtendedBolusToNow(IobEngine_instance, element, input.now), atTime, input.profile, insulinConfig, input.autosens, input.exerciseMode, input.halfBasalExerciseTarget, input.isTempTarget));
  }
  return total;
}
function calculateExtendedBolusAsBasalIob($this, input, atTime, insulinConfig) {
  var total = new IobResult(atTime);
  // Inline function 'kotlin.collections.forEach' call
  var indexedObject = input.extendedBoluses;
  var inductionVariable = 0;
  var last = indexedObject.length;
  while (inductionVariable < last) {
    var element = indexedObject[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    // Inline function 'app.aaps.calc.IobEngine.calculateExtendedBolusAsBasalIob.<anonymous>' call
    var contribution = calculateExtendedBolusContribution(IobEngine_instance, truncateExtendedBolusToNow(IobEngine_instance, element, input.now), atTime, input.profile, insulinConfig, input.autosens, input.exerciseMode, input.halfBasalExerciseTarget, input.isTempTarget);
    total = plus(total, IobEngine_instance, contribution.copy(VOID, 0.0, VOID, VOID, contribution.iob, contribution.extendedBolusInsulin, contribution.extendedBolusInsulin));
  }
  return total;
}
function calculateBolusContribution($this, bolus, atTime, insulinConfig) {
  var minutesAgo = (atTime - bolus.timestamp) / 60000.0;
  var _destruct__k2r9zo = exponentialIob(bolus.amount, minutesAgo, insulinConfig.ei_1, insulinConfig.fi_1);
  var iob = _destruct__k2r9zo.j6();
  var activity = _destruct__k2r9zo.k6();
  return new IobResult(atTime, iob, activity);
}
function calculateTempBasalIob($this, tempBasal, atTime, profile, insulinConfig, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget) {
  if (!tempBasal.isValid)
    return new IobResult(atTime);
  var realDuration = getPassedDurationToTimeInMinutes($this, tempBasal.timestamp, tempBasal.timestamp + tempBasal.duration, atTime);
  var netBasalAmount = 0.0;
  var result = new IobResult(atTime);
  if (realDuration <= 0)
    return result;
  var sensitivityRatio = autosensAdjustedRatio($this, profile, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget);
  var diaAgo = atTime - insulinConfig.gi_1.k1();
  // Inline function 'kotlin.math.ceil' call
  var x = realDuration / 5.0;
  var tmp$ret$0 = Math.ceil(x);
  var aboutFiveMinIntervals = numberToInt(tmp$ret$0);
  var tempBolusSpacing = realDuration / aboutFiveMinIntervals;
  var total = result;
  var inductionVariable = 0;
  if (inductionVariable < aboutFiveMinIntervals)
    do {
      var j = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var calcDate = tempBasal.timestamp + j * tempBolusSpacing * 60000.0 + 0.5 * tempBolusSpacing * 60000.0;
      var basalRate = basalRateAt($this, profile, calcDate);
      basalRate = basalRate * sensitivityRatio;
      var tmp;
      if (tempBasal.isAbsolute) {
        tmp = tempBasal.rate - basalRate;
      } else {
        var abs = tempBasal.rate / 100.0 * basalRateAt($this, profile, calcDate);
        tmp = abs - basalRate;
      }
      var netBasalRate = tmp;
      if (calcDate > diaAgo && calcDate <= atTime) {
        var tempBolusSize = netBasalRate * tempBolusSpacing / 60.0;
        netBasalAmount = netBasalAmount + tempBolusSize;
        var tempBolusPart = new IobBolus(calcDate, tempBolusSize, 'NORMAL', true);
        var contribution = calculateBolusContribution($this, tempBolusPart, atTime, insulinConfig);
        var tmp0_$this = total;
        var tmp1_basaliob = total.basaliob + contribution.iob;
        var tmp2_activity = total.activity + contribution.activity;
        var tmp3_netbasalinsulin = total.netbasalinsulin + tempBolusPart.amount;
        var tmp_0 = total.hightempinsulin;
        // Inline function 'kotlin.math.max' call
        var b = tempBolusPart.amount;
        var tmp4_hightempinsulin = tmp_0 + Math.max(0.0, b);
        total = tmp0_$this.copy(VOID, VOID, tmp2_activity, VOID, tmp1_basaliob, tmp3_netbasalinsulin, tmp4_hightempinsulin);
      }
    }
     while (inductionVariable < aboutFiveMinIntervals);
  return total.copy(VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, netBasalAmount);
}
function calculateExtendedBolusContribution($this, extendedBolus, atTime, profile, insulinConfig, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget) {
  if (!extendedBolus.isValid || extendedBolus.timestamp >= atTime)
    return new IobResult(atTime);
  var realDuration = getPassedDurationToTimeInMinutes($this, extendedBolus.timestamp, extendedBolus.timestamp + extendedBolus.duration, atTime);
  if (realDuration <= 0)
    return new IobResult(atTime);
  var sensitivityRatio = autosensAdjustedRatio($this, profile, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget);
  var diaAgo = atTime - insulinConfig.gi_1.k1();
  // Inline function 'kotlin.math.ceil' call
  var x = realDuration / 5.0;
  var tmp$ret$0 = Math.ceil(x);
  var aboutFiveMinIntervals = numberToInt(tmp$ret$0);
  var spacing = realDuration / aboutFiveMinIntervals;
  var total = new IobResult(atTime);
  var inductionVariable = 0;
  if (inductionVariable < aboutFiveMinIntervals)
    do {
      var j = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var calcDate = extendedBolus.timestamp + j * spacing * 60000.0 + 0.5 * spacing * 60000.0;
      if (calcDate > diaAgo && calcDate <= atTime) {
        var basalRate = basalRateAt($this, profile, calcDate);
        var basalRateCorrection = basalRate * (sensitivityRatio - 1.0);
        var rate = extendedBolus.amount * (60.0 * 60000.0) / extendedBolus.duration;
        var netBasalRate = autosens == null ? rate : rate - basalRateCorrection;
        var tempBolusSize = netBasalRate * spacing / 60.0;
        var tempBolusPart = new IobBolus(calcDate, tempBolusSize, 'NORMAL', true);
        var contribution = calculateBolusContribution($this, tempBolusPart, atTime, insulinConfig);
        total = total.copy(VOID, total.iob + contribution.iob, total.activity + contribution.activity, VOID, VOID, VOID, VOID, VOID, VOID, VOID, total.extendedBolusInsulin + tempBolusPart.amount);
      }
    }
     while (inductionVariable < aboutFiveMinIntervals);
  return total;
}
function truncateTempBasalToNow($this, tempBasal, now) {
  var end = tempBasal.timestamp + tempBasal.duration;
  if (end <= now)
    return tempBasal;
  var newDuration = now - tempBasal.timestamp;
  return newDuration <= 0.0 ? tempBasal.copy(VOID, 0.0) : tempBasal.copy(VOID, newDuration);
}
function truncateExtendedBolusToNow($this, extendedBolus, now) {
  var end = extendedBolus.timestamp + extendedBolus.duration;
  if (end <= now)
    return extendedBolus;
  var newDuration = now - extendedBolus.timestamp;
  if (newDuration <= 0.0)
    return extendedBolus.copy(VOID, 0.0, 0.0);
  var newAmount = extendedBolus.amount * (newDuration / extendedBolus.duration);
  return extendedBolus.copy(VOID, newDuration, newAmount);
}
function combine($this, bolusIob, basalIob) {
  return new IobResult(bolusIob.time, bolusIob.iob + basalIob.basaliob, bolusIob.activity + basalIob.activity, bolusIob.bolussnooze, bolusIob.basaliob + basalIob.basaliob, bolusIob.netbasalinsulin + basalIob.netbasalinsulin, basalIob.hightempinsulin + bolusIob.hightempinsulin, bolusIob.lastBolusTime, basalIob.iobWithZeroTemp, basalIob.netInsulin + bolusIob.netInsulin, basalIob.extendedBolusInsulin + bolusIob.extendedBolusInsulin);
}
function plus(_this__u8e3s4, $this, other) {
  var tmp = _this__u8e3s4.iob + other.iob;
  var tmp_0 = _this__u8e3s4.activity + other.activity;
  var tmp_1 = _this__u8e3s4.bolussnooze + other.bolussnooze;
  var tmp_2 = _this__u8e3s4.basaliob + other.basaliob;
  var tmp_3 = _this__u8e3s4.netbasalinsulin + other.netbasalinsulin;
  var tmp_4 = _this__u8e3s4.hightempinsulin + other.hightempinsulin;
  // Inline function 'kotlin.math.max' call
  var a = _this__u8e3s4.lastBolusTime;
  var b = other.lastBolusTime;
  var tmp$ret$0 = Math.max(a, b);
  return _this__u8e3s4.copy(VOID, tmp, tmp_0, tmp_1, tmp_2, tmp_3, tmp_4, tmp$ret$0, VOID, _this__u8e3s4.netInsulin + other.netInsulin, _this__u8e3s4.extendedBolusInsulin + other.extendedBolusInsulin);
}
function round_0(_this__u8e3s4, $this) {
  var tmp1_iob = jsRound_0(_this__u8e3s4.iob, 3);
  var tmp2_activity = jsRound_0(_this__u8e3s4.activity, 4);
  var tmp3_bolussnooze = jsRound_0(_this__u8e3s4.bolussnooze, 4);
  var tmp4_basaliob = jsRound_0(_this__u8e3s4.basaliob, 3);
  var tmp5_netbasalinsulin = jsRound_0(_this__u8e3s4.netbasalinsulin, 3);
  var tmp6_hightempinsulin = jsRound_0(_this__u8e3s4.hightempinsulin, 3);
  var tmp7_netInsulin = jsRound_0(_this__u8e3s4.netInsulin, 3);
  var tmp8_extendedBolusInsulin = jsRound_0(_this__u8e3s4.extendedBolusInsulin, 3);
  var tmp0_safe_receiver = _this__u8e3s4.iobWithZeroTemp;
  var tmp9_iobWithZeroTemp = tmp0_safe_receiver == null ? null : round_0(tmp0_safe_receiver, $this);
  return _this__u8e3s4.copy(VOID, tmp1_iob, tmp2_activity, tmp3_bolussnooze, tmp4_basaliob, tmp5_netbasalinsulin, tmp6_hightempinsulin, VOID, tmp9_iobWithZeroTemp, tmp7_netInsulin, tmp8_extendedBolusInsulin);
}
function copyWithoutZeroTemp(_this__u8e3s4, $this) {
  return _this__u8e3s4.copy(VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, null);
}
function basalRateAt($this, profile, timestamp) {
  var minuteOfDay = localMinuteOfDay(timestamp, profile.timezoneOffsetMinutes);
  var tmp0_safe_receiver = firstOrNull(profile.basalProfile);
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.rate;
  var selected = tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs;
  // Inline function 'kotlin.collections.forEach' call
  var indexedObject = profile.basalProfile;
  var inductionVariable = 0;
  var last = indexedObject.length;
  while (inductionVariable < last) {
    var element = indexedObject[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    // Inline function 'app.aaps.calc.IobEngine.basalRateAt.<anonymous>' call
    if (element.minutes <= minuteOfDay)
      selected = element.rate;
  }
  return selected;
}
function autosensAdjustedRatio($this, profile, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget) {
  var normalTarget = 100.0;
  var targetBg = profile.targetBg;
  var exerciseModeActive = (exerciseMode || profile.highTempTargetRaisesSensitivity) && isTempTarget && targetBg > normalTarget;
  var resistanceModeActive = profile.lowTempTargetLowersSensitivity && isTempTarget && targetBg < normalTarget;
  if (exerciseModeActive || resistanceModeActive) {
    var normalizedHalfBasalTarget = normalizeHalfBasalExerciseTarget($this, halfBasalExerciseTarget);
    var mgdlHalfBasalTarget = normalizedHalfBasalTarget * (profile.outUnits === 'mmol/L' ? 18.0 : 1.0);
    // Inline function 'kotlin.math.min' call
    var b = profile.autosensMax;
    var resistanceMax = Math.min(1.5, b);
    var c = mgdlHalfBasalTarget - normalTarget;
    if (c * (c + targetBg - normalTarget) <= 0.0) {
      return resistanceMax;
    }
    // Inline function 'kotlin.math.min' call
    var a = c / (c + targetBg - normalTarget);
    var tmp$ret$1 = Math.min(a, resistanceMax);
    return jsRound_0(tmp$ret$1, 2);
  }
  var tmp1_elvis_lhs = autosens == null ? null : autosens.ratio;
  return tmp1_elvis_lhs == null ? 1.0 : tmp1_elvis_lhs;
}
function normalizeHalfBasalExerciseTarget($this, value) {
  return value > 0.0 ? value : 160.0;
}
function zeroTempDurationMs($this, now, atTime) {
  var remainingMinutes = (atTime - now) / 60000.0 + 5.0;
  // Inline function 'kotlin.math.max' call
  return Math.max(5.0, remainingMinutes) * 60000.0;
}
function getPassedDurationToTimeInMinutes($this, start, end, time) {
  // Inline function 'kotlin.math.min' call
  var tmp$ret$0 = Math.min(time, end);
  return numberToInt(round((tmp$ret$0 - start) / 60.0 / 1000.0));
}
function IobEngine() {
  this.ki_1 = 160.0;
}
protoOf(IobEngine).li = function (input, atTime) {
  var insulinConfig = resolveInsulinConfig(input.profile);
  var bolusIob = round_0(calculateBolusIob(this, input, atTime, insulinConfig), this);
  var basalIob = round_0(calculateBasalIob(this, input, atTime, insulinConfig), this);
  var basalIobWithZeroTemp = copyWithoutZeroTemp(basalIob, this);
  var futureZeroTemp = new IobTempBasal(input.now + 60000.0, zeroTempDurationMs(this, input.now, atTime), 0.0, true, 'NORMAL', true);
  var tmp;
  if (input.includeZeroTemp) {
    var tmp_0;
    if (futureZeroTemp.timestamp < atTime) {
      tmp_0 = plus(basalIobWithZeroTemp, this, calculateTempBasalIob(this, futureZeroTemp, atTime, input.profile, insulinConfig, input.autosens, input.exerciseMode, input.halfBasalExerciseTarget, input.isTempTarget));
    } else {
      tmp_0 = basalIobWithZeroTemp;
    }
    var zeroTempBasalIob = tmp_0;
    tmp = round_0(combine(this, bolusIob, zeroTempBasalIob), this);
  } else {
    tmp = null;
  }
  var zeroTempBranch = tmp;
  return round_0(combine(this, bolusIob, basalIob.copy(VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, zeroTempBranch)), this);
};
protoOf(IobEngine).mi = function (input, atTime, $super) {
  atTime = atTime === VOID ? input.now : atTime;
  return $super === VOID ? this.li(input, atTime) : $super.li.call(this, input, atTime);
};
protoOf(IobEngine).ni = function (input) {
  // Inline function 'kotlin.math.max' call
  var b = input.horizonMinutes / input.stepMinutes | 0;
  var count = Math.max(1, b);
  var baseInput = new IobInput(input.now, input.profile, input.boluses, input.tempBasals, input.extendedBoluses, input.autosens, input.exerciseMode, input.halfBasalExerciseTarget, input.isTempTarget, input.pumpFakingTempsByExtendedBoluses, input.bolusSnoozeDivisor, input.includeZeroTemp);
  var tmp = 0;
  // Inline function 'kotlin.arrayOfNulls' call
  var tmp_0 = fillArrayVal(Array(count), null);
  while (tmp < count) {
    var tmp_1 = tmp;
    var atTime = input.startTime + imul(tmp_1, input.stepMinutes) * 60000.0;
    tmp_0[tmp_1] = IobEngine_instance.li(baseInput, atTime);
    tmp = tmp + 1 | 0;
  }
  return tmp_0;
};
var IobEngine_instance;
function IobEngine_getInstance() {
  return IobEngine_instance;
}
function BasalProfileEntry(minutes, rate) {
  this.minutes = minutes;
  this.rate = rate;
}
protoOf(BasalProfileEntry).oi = function () {
  return this.minutes;
};
protoOf(BasalProfileEntry).we = function () {
  return this.rate;
};
protoOf(BasalProfileEntry).j6 = function () {
  return this.minutes;
};
protoOf(BasalProfileEntry).k6 = function () {
  return this.rate;
};
protoOf(BasalProfileEntry).pi = function (minutes, rate) {
  return new BasalProfileEntry(minutes, rate);
};
protoOf(BasalProfileEntry).copy = function (minutes, rate, $super) {
  minutes = minutes === VOID ? this.minutes : minutes;
  rate = rate === VOID ? this.rate : rate;
  return this.pi(minutes, rate);
};
protoOf(BasalProfileEntry).toString = function () {
  return 'BasalProfileEntry(minutes=' + this.minutes + ', rate=' + this.rate + ')';
};
protoOf(BasalProfileEntry).hashCode = function () {
  var result = this.minutes;
  result = imul(result, 31) + getNumberHashCode(this.rate) | 0;
  return result;
};
protoOf(BasalProfileEntry).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof BasalProfileEntry))
    return false;
  var tmp0_other_with_cast = other instanceof BasalProfileEntry ? other : THROW_CCE();
  if (!(this.minutes === tmp0_other_with_cast.minutes))
    return false;
  if (!equals(this.rate, tmp0_other_with_cast.rate))
    return false;
  return true;
};
function IobProfile(dia, basalProfile, insulinModel, insulinPeakTime, useCustomPeakTime, timezoneOffsetMinutes, targetBg, outUnits, autosensMax, highTempTargetRaisesSensitivity, lowTempTargetLowersSensitivity) {
  insulinModel = insulinModel === VOID ? 'rapid-acting' : insulinModel;
  insulinPeakTime = insulinPeakTime === VOID ? 0 : insulinPeakTime;
  useCustomPeakTime = useCustomPeakTime === VOID ? false : useCustomPeakTime;
  timezoneOffsetMinutes = timezoneOffsetMinutes === VOID ? 0 : timezoneOffsetMinutes;
  targetBg = targetBg === VOID ? 100.0 : targetBg;
  outUnits = outUnits === VOID ? 'mg/dL' : outUnits;
  autosensMax = autosensMax === VOID ? 1.2 : autosensMax;
  highTempTargetRaisesSensitivity = highTempTargetRaisesSensitivity === VOID ? false : highTempTargetRaisesSensitivity;
  lowTempTargetLowersSensitivity = lowTempTargetLowersSensitivity === VOID ? false : lowTempTargetLowersSensitivity;
  this.dia = dia;
  this.basalProfile = basalProfile;
  this.insulinModel = insulinModel;
  this.insulinPeakTime = insulinPeakTime;
  this.useCustomPeakTime = useCustomPeakTime;
  this.timezoneOffsetMinutes = timezoneOffsetMinutes;
  this.targetBg = targetBg;
  this.outUnits = outUnits;
  this.autosensMax = autosensMax;
  this.highTempTargetRaisesSensitivity = highTempTargetRaisesSensitivity;
  this.lowTempTargetLowersSensitivity = lowTempTargetLowersSensitivity;
}
protoOf(IobProfile).kb = function () {
  return this.dia;
};
protoOf(IobProfile).qi = function () {
  return this.basalProfile;
};
protoOf(IobProfile).lb = function () {
  return this.insulinModel;
};
protoOf(IobProfile).mb = function () {
  return this.insulinPeakTime;
};
protoOf(IobProfile).nb = function () {
  return this.useCustomPeakTime;
};
protoOf(IobProfile).ri = function () {
  return this.timezoneOffsetMinutes;
};
protoOf(IobProfile).si = function () {
  return this.targetBg;
};
protoOf(IobProfile).ti = function () {
  return this.outUnits;
};
protoOf(IobProfile).ui = function () {
  return this.autosensMax;
};
protoOf(IobProfile).vi = function () {
  return this.highTempTargetRaisesSensitivity;
};
protoOf(IobProfile).wi = function () {
  return this.lowTempTargetLowersSensitivity;
};
protoOf(IobProfile).j6 = function () {
  return this.dia;
};
protoOf(IobProfile).k6 = function () {
  return this.basalProfile;
};
protoOf(IobProfile).ob = function () {
  return this.insulinModel;
};
protoOf(IobProfile).pb = function () {
  return this.insulinPeakTime;
};
protoOf(IobProfile).qb = function () {
  return this.useCustomPeakTime;
};
protoOf(IobProfile).rb = function () {
  return this.timezoneOffsetMinutes;
};
protoOf(IobProfile).sb = function () {
  return this.targetBg;
};
protoOf(IobProfile).tb = function () {
  return this.outUnits;
};
protoOf(IobProfile).ub = function () {
  return this.autosensMax;
};
protoOf(IobProfile).vb = function () {
  return this.highTempTargetRaisesSensitivity;
};
protoOf(IobProfile).wb = function () {
  return this.lowTempTargetLowersSensitivity;
};
protoOf(IobProfile).xi = function (dia, basalProfile, insulinModel, insulinPeakTime, useCustomPeakTime, timezoneOffsetMinutes, targetBg, outUnits, autosensMax, highTempTargetRaisesSensitivity, lowTempTargetLowersSensitivity) {
  return new IobProfile(dia, basalProfile, insulinModel, insulinPeakTime, useCustomPeakTime, timezoneOffsetMinutes, targetBg, outUnits, autosensMax, highTempTargetRaisesSensitivity, lowTempTargetLowersSensitivity);
};
protoOf(IobProfile).copy = function (dia, basalProfile, insulinModel, insulinPeakTime, useCustomPeakTime, timezoneOffsetMinutes, targetBg, outUnits, autosensMax, highTempTargetRaisesSensitivity, lowTempTargetLowersSensitivity, $super) {
  dia = dia === VOID ? this.dia : dia;
  basalProfile = basalProfile === VOID ? this.basalProfile : basalProfile;
  insulinModel = insulinModel === VOID ? this.insulinModel : insulinModel;
  insulinPeakTime = insulinPeakTime === VOID ? this.insulinPeakTime : insulinPeakTime;
  useCustomPeakTime = useCustomPeakTime === VOID ? this.useCustomPeakTime : useCustomPeakTime;
  timezoneOffsetMinutes = timezoneOffsetMinutes === VOID ? this.timezoneOffsetMinutes : timezoneOffsetMinutes;
  targetBg = targetBg === VOID ? this.targetBg : targetBg;
  outUnits = outUnits === VOID ? this.outUnits : outUnits;
  autosensMax = autosensMax === VOID ? this.autosensMax : autosensMax;
  highTempTargetRaisesSensitivity = highTempTargetRaisesSensitivity === VOID ? this.highTempTargetRaisesSensitivity : highTempTargetRaisesSensitivity;
  lowTempTargetLowersSensitivity = lowTempTargetLowersSensitivity === VOID ? this.lowTempTargetLowersSensitivity : lowTempTargetLowersSensitivity;
  return this.xi(dia, basalProfile, insulinModel, insulinPeakTime, useCustomPeakTime, timezoneOffsetMinutes, targetBg, outUnits, autosensMax, highTempTargetRaisesSensitivity, lowTempTargetLowersSensitivity);
};
protoOf(IobProfile).toString = function () {
  return 'IobProfile(dia=' + this.dia + ', basalProfile=' + toString(this.basalProfile) + ', insulinModel=' + this.insulinModel + ', insulinPeakTime=' + this.insulinPeakTime + ', useCustomPeakTime=' + this.useCustomPeakTime + ', timezoneOffsetMinutes=' + this.timezoneOffsetMinutes + ', targetBg=' + this.targetBg + ', outUnits=' + this.outUnits + ', autosensMax=' + this.autosensMax + ', highTempTargetRaisesSensitivity=' + this.highTempTargetRaisesSensitivity + ', lowTempTargetLowersSensitivity=' + this.lowTempTargetLowersSensitivity + ')';
};
protoOf(IobProfile).hashCode = function () {
  var result = getNumberHashCode(this.dia);
  result = imul(result, 31) + hashCode(this.basalProfile) | 0;
  result = imul(result, 31) + getStringHashCode(this.insulinModel) | 0;
  result = imul(result, 31) + this.insulinPeakTime | 0;
  result = imul(result, 31) + getBooleanHashCode(this.useCustomPeakTime) | 0;
  result = imul(result, 31) + this.timezoneOffsetMinutes | 0;
  result = imul(result, 31) + getNumberHashCode(this.targetBg) | 0;
  result = imul(result, 31) + getStringHashCode(this.outUnits) | 0;
  result = imul(result, 31) + getNumberHashCode(this.autosensMax) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.highTempTargetRaisesSensitivity) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.lowTempTargetLowersSensitivity) | 0;
  return result;
};
protoOf(IobProfile).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobProfile))
    return false;
  var tmp0_other_with_cast = other instanceof IobProfile ? other : THROW_CCE();
  if (!equals(this.dia, tmp0_other_with_cast.dia))
    return false;
  if (!equals(this.basalProfile, tmp0_other_with_cast.basalProfile))
    return false;
  if (!(this.insulinModel === tmp0_other_with_cast.insulinModel))
    return false;
  if (!(this.insulinPeakTime === tmp0_other_with_cast.insulinPeakTime))
    return false;
  if (!(this.useCustomPeakTime === tmp0_other_with_cast.useCustomPeakTime))
    return false;
  if (!(this.timezoneOffsetMinutes === tmp0_other_with_cast.timezoneOffsetMinutes))
    return false;
  if (!equals(this.targetBg, tmp0_other_with_cast.targetBg))
    return false;
  if (!(this.outUnits === tmp0_other_with_cast.outUnits))
    return false;
  if (!equals(this.autosensMax, tmp0_other_with_cast.autosensMax))
    return false;
  if (!(this.highTempTargetRaisesSensitivity === tmp0_other_with_cast.highTempTargetRaisesSensitivity))
    return false;
  if (!(this.lowTempTargetLowersSensitivity === tmp0_other_with_cast.lowTempTargetLowersSensitivity))
    return false;
  return true;
};
function IobBolus(timestamp, amount, type, isValid, isBasalInsulin) {
  type = type === VOID ? 'NORMAL' : type;
  isValid = isValid === VOID ? true : isValid;
  isBasalInsulin = isBasalInsulin === VOID ? false : isBasalInsulin;
  this.timestamp = timestamp;
  this.amount = amount;
  this.type = type;
  this.isValid = isValid;
  this.isBasalInsulin = isBasalInsulin;
}
protoOf(IobBolus).yi = function () {
  return this.timestamp;
};
protoOf(IobBolus).zi = function () {
  return this.amount;
};
protoOf(IobBolus).aj = function () {
  return this.type;
};
protoOf(IobBolus).bj = function () {
  return this.isValid;
};
protoOf(IobBolus).cj = function () {
  return this.isBasalInsulin;
};
protoOf(IobBolus).j6 = function () {
  return this.timestamp;
};
protoOf(IobBolus).k6 = function () {
  return this.amount;
};
protoOf(IobBolus).ob = function () {
  return this.type;
};
protoOf(IobBolus).pb = function () {
  return this.isValid;
};
protoOf(IobBolus).qb = function () {
  return this.isBasalInsulin;
};
protoOf(IobBolus).dj = function (timestamp, amount, type, isValid, isBasalInsulin) {
  return new IobBolus(timestamp, amount, type, isValid, isBasalInsulin);
};
protoOf(IobBolus).copy = function (timestamp, amount, type, isValid, isBasalInsulin, $super) {
  timestamp = timestamp === VOID ? this.timestamp : timestamp;
  amount = amount === VOID ? this.amount : amount;
  type = type === VOID ? this.type : type;
  isValid = isValid === VOID ? this.isValid : isValid;
  isBasalInsulin = isBasalInsulin === VOID ? this.isBasalInsulin : isBasalInsulin;
  return this.dj(timestamp, amount, type, isValid, isBasalInsulin);
};
protoOf(IobBolus).toString = function () {
  return 'IobBolus(timestamp=' + this.timestamp + ', amount=' + this.amount + ', type=' + this.type + ', isValid=' + this.isValid + ', isBasalInsulin=' + this.isBasalInsulin + ')';
};
protoOf(IobBolus).hashCode = function () {
  var result = getNumberHashCode(this.timestamp);
  result = imul(result, 31) + getNumberHashCode(this.amount) | 0;
  result = imul(result, 31) + getStringHashCode(this.type) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.isValid) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.isBasalInsulin) | 0;
  return result;
};
protoOf(IobBolus).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobBolus))
    return false;
  var tmp0_other_with_cast = other instanceof IobBolus ? other : THROW_CCE();
  if (!equals(this.timestamp, tmp0_other_with_cast.timestamp))
    return false;
  if (!equals(this.amount, tmp0_other_with_cast.amount))
    return false;
  if (!(this.type === tmp0_other_with_cast.type))
    return false;
  if (!(this.isValid === tmp0_other_with_cast.isValid))
    return false;
  if (!(this.isBasalInsulin === tmp0_other_with_cast.isBasalInsulin))
    return false;
  return true;
};
function IobTempBasal(timestamp, duration, rate, isAbsolute, type, isValid) {
  type = type === VOID ? 'NORMAL' : type;
  isValid = isValid === VOID ? true : isValid;
  this.timestamp = timestamp;
  this.duration = duration;
  this.rate = rate;
  this.isAbsolute = isAbsolute;
  this.type = type;
  this.isValid = isValid;
}
protoOf(IobTempBasal).yi = function () {
  return this.timestamp;
};
protoOf(IobTempBasal).ve = function () {
  return this.duration;
};
protoOf(IobTempBasal).we = function () {
  return this.rate;
};
protoOf(IobTempBasal).ej = function () {
  return this.isAbsolute;
};
protoOf(IobTempBasal).aj = function () {
  return this.type;
};
protoOf(IobTempBasal).bj = function () {
  return this.isValid;
};
protoOf(IobTempBasal).j6 = function () {
  return this.timestamp;
};
protoOf(IobTempBasal).k6 = function () {
  return this.duration;
};
protoOf(IobTempBasal).ob = function () {
  return this.rate;
};
protoOf(IobTempBasal).pb = function () {
  return this.isAbsolute;
};
protoOf(IobTempBasal).qb = function () {
  return this.type;
};
protoOf(IobTempBasal).rb = function () {
  return this.isValid;
};
protoOf(IobTempBasal).fj = function (timestamp, duration, rate, isAbsolute, type, isValid) {
  return new IobTempBasal(timestamp, duration, rate, isAbsolute, type, isValid);
};
protoOf(IobTempBasal).copy = function (timestamp, duration, rate, isAbsolute, type, isValid, $super) {
  timestamp = timestamp === VOID ? this.timestamp : timestamp;
  duration = duration === VOID ? this.duration : duration;
  rate = rate === VOID ? this.rate : rate;
  isAbsolute = isAbsolute === VOID ? this.isAbsolute : isAbsolute;
  type = type === VOID ? this.type : type;
  isValid = isValid === VOID ? this.isValid : isValid;
  return this.fj(timestamp, duration, rate, isAbsolute, type, isValid);
};
protoOf(IobTempBasal).toString = function () {
  return 'IobTempBasal(timestamp=' + this.timestamp + ', duration=' + this.duration + ', rate=' + this.rate + ', isAbsolute=' + this.isAbsolute + ', type=' + this.type + ', isValid=' + this.isValid + ')';
};
protoOf(IobTempBasal).hashCode = function () {
  var result = getNumberHashCode(this.timestamp);
  result = imul(result, 31) + getNumberHashCode(this.duration) | 0;
  result = imul(result, 31) + getNumberHashCode(this.rate) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.isAbsolute) | 0;
  result = imul(result, 31) + getStringHashCode(this.type) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.isValid) | 0;
  return result;
};
protoOf(IobTempBasal).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobTempBasal))
    return false;
  var tmp0_other_with_cast = other instanceof IobTempBasal ? other : THROW_CCE();
  if (!equals(this.timestamp, tmp0_other_with_cast.timestamp))
    return false;
  if (!equals(this.duration, tmp0_other_with_cast.duration))
    return false;
  if (!equals(this.rate, tmp0_other_with_cast.rate))
    return false;
  if (!(this.isAbsolute === tmp0_other_with_cast.isAbsolute))
    return false;
  if (!(this.type === tmp0_other_with_cast.type))
    return false;
  if (!(this.isValid === tmp0_other_with_cast.isValid))
    return false;
  return true;
};
function IobExtendedBolus(timestamp, duration, amount, isValid, isEmulatingTempBasal) {
  isValid = isValid === VOID ? true : isValid;
  isEmulatingTempBasal = isEmulatingTempBasal === VOID ? false : isEmulatingTempBasal;
  this.timestamp = timestamp;
  this.duration = duration;
  this.amount = amount;
  this.isValid = isValid;
  this.isEmulatingTempBasal = isEmulatingTempBasal;
}
protoOf(IobExtendedBolus).yi = function () {
  return this.timestamp;
};
protoOf(IobExtendedBolus).ve = function () {
  return this.duration;
};
protoOf(IobExtendedBolus).zi = function () {
  return this.amount;
};
protoOf(IobExtendedBolus).bj = function () {
  return this.isValid;
};
protoOf(IobExtendedBolus).gj = function () {
  return this.isEmulatingTempBasal;
};
protoOf(IobExtendedBolus).j6 = function () {
  return this.timestamp;
};
protoOf(IobExtendedBolus).k6 = function () {
  return this.duration;
};
protoOf(IobExtendedBolus).ob = function () {
  return this.amount;
};
protoOf(IobExtendedBolus).pb = function () {
  return this.isValid;
};
protoOf(IobExtendedBolus).qb = function () {
  return this.isEmulatingTempBasal;
};
protoOf(IobExtendedBolus).hj = function (timestamp, duration, amount, isValid, isEmulatingTempBasal) {
  return new IobExtendedBolus(timestamp, duration, amount, isValid, isEmulatingTempBasal);
};
protoOf(IobExtendedBolus).copy = function (timestamp, duration, amount, isValid, isEmulatingTempBasal, $super) {
  timestamp = timestamp === VOID ? this.timestamp : timestamp;
  duration = duration === VOID ? this.duration : duration;
  amount = amount === VOID ? this.amount : amount;
  isValid = isValid === VOID ? this.isValid : isValid;
  isEmulatingTempBasal = isEmulatingTempBasal === VOID ? this.isEmulatingTempBasal : isEmulatingTempBasal;
  return this.hj(timestamp, duration, amount, isValid, isEmulatingTempBasal);
};
protoOf(IobExtendedBolus).toString = function () {
  return 'IobExtendedBolus(timestamp=' + this.timestamp + ', duration=' + this.duration + ', amount=' + this.amount + ', isValid=' + this.isValid + ', isEmulatingTempBasal=' + this.isEmulatingTempBasal + ')';
};
protoOf(IobExtendedBolus).hashCode = function () {
  var result = getNumberHashCode(this.timestamp);
  result = imul(result, 31) + getNumberHashCode(this.duration) | 0;
  result = imul(result, 31) + getNumberHashCode(this.amount) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.isValid) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.isEmulatingTempBasal) | 0;
  return result;
};
protoOf(IobExtendedBolus).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobExtendedBolus))
    return false;
  var tmp0_other_with_cast = other instanceof IobExtendedBolus ? other : THROW_CCE();
  if (!equals(this.timestamp, tmp0_other_with_cast.timestamp))
    return false;
  if (!equals(this.duration, tmp0_other_with_cast.duration))
    return false;
  if (!equals(this.amount, tmp0_other_with_cast.amount))
    return false;
  if (!(this.isValid === tmp0_other_with_cast.isValid))
    return false;
  if (!(this.isEmulatingTempBasal === tmp0_other_with_cast.isEmulatingTempBasal))
    return false;
  return true;
};
function IobAutosens(ratio) {
  ratio = ratio === VOID ? 1.0 : ratio;
  this.ratio = ratio;
}
protoOf(IobAutosens).sf = function () {
  return this.ratio;
};
protoOf(IobAutosens).j6 = function () {
  return this.ratio;
};
protoOf(IobAutosens).tf = function (ratio) {
  return new IobAutosens(ratio);
};
protoOf(IobAutosens).copy = function (ratio, $super) {
  ratio = ratio === VOID ? this.ratio : ratio;
  return this.tf(ratio);
};
protoOf(IobAutosens).toString = function () {
  return 'IobAutosens(ratio=' + this.ratio + ')';
};
protoOf(IobAutosens).hashCode = function () {
  return getNumberHashCode(this.ratio);
};
protoOf(IobAutosens).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobAutosens))
    return false;
  var tmp0_other_with_cast = other instanceof IobAutosens ? other : THROW_CCE();
  if (!equals(this.ratio, tmp0_other_with_cast.ratio))
    return false;
  return true;
};
function IobResult(time, iob, activity, bolussnooze, basaliob, netbasalinsulin, hightempinsulin, lastBolusTime, iobWithZeroTemp, netInsulin, extendedBolusInsulin) {
  iob = iob === VOID ? 0.0 : iob;
  activity = activity === VOID ? 0.0 : activity;
  bolussnooze = bolussnooze === VOID ? 0.0 : bolussnooze;
  basaliob = basaliob === VOID ? 0.0 : basaliob;
  netbasalinsulin = netbasalinsulin === VOID ? 0.0 : netbasalinsulin;
  hightempinsulin = hightempinsulin === VOID ? 0.0 : hightempinsulin;
  lastBolusTime = lastBolusTime === VOID ? 0.0 : lastBolusTime;
  iobWithZeroTemp = iobWithZeroTemp === VOID ? null : iobWithZeroTemp;
  netInsulin = netInsulin === VOID ? 0.0 : netInsulin;
  extendedBolusInsulin = extendedBolusInsulin === VOID ? 0.0 : extendedBolusInsulin;
  this.time = time;
  this.iob = iob;
  this.activity = activity;
  this.bolussnooze = bolussnooze;
  this.basaliob = basaliob;
  this.netbasalinsulin = netbasalinsulin;
  this.hightempinsulin = hightempinsulin;
  this.lastBolusTime = lastBolusTime;
  this.iobWithZeroTemp = iobWithZeroTemp;
  this.netInsulin = netInsulin;
  this.extendedBolusInsulin = extendedBolusInsulin;
}
protoOf(IobResult).ff = function () {
  return this.time;
};
protoOf(IobResult).af = function () {
  return this.iob;
};
protoOf(IobResult).df = function () {
  return this.activity;
};
protoOf(IobResult).cf = function () {
  return this.bolussnooze;
};
protoOf(IobResult).bf = function () {
  return this.basaliob;
};
protoOf(IobResult).ij = function () {
  return this.netbasalinsulin;
};
protoOf(IobResult).jj = function () {
  return this.hightempinsulin;
};
protoOf(IobResult).ef = function () {
  return this.lastBolusTime;
};
protoOf(IobResult).hf = function () {
  return this.iobWithZeroTemp;
};
protoOf(IobResult).kj = function () {
  return this.netInsulin;
};
protoOf(IobResult).lj = function () {
  return this.extendedBolusInsulin;
};
protoOf(IobResult).j6 = function () {
  return this.time;
};
protoOf(IobResult).k6 = function () {
  return this.iob;
};
protoOf(IobResult).ob = function () {
  return this.activity;
};
protoOf(IobResult).pb = function () {
  return this.bolussnooze;
};
protoOf(IobResult).qb = function () {
  return this.basaliob;
};
protoOf(IobResult).rb = function () {
  return this.netbasalinsulin;
};
protoOf(IobResult).sb = function () {
  return this.hightempinsulin;
};
protoOf(IobResult).tb = function () {
  return this.lastBolusTime;
};
protoOf(IobResult).ub = function () {
  return this.iobWithZeroTemp;
};
protoOf(IobResult).vb = function () {
  return this.netInsulin;
};
protoOf(IobResult).wb = function () {
  return this.extendedBolusInsulin;
};
protoOf(IobResult).mj = function (time, iob, activity, bolussnooze, basaliob, netbasalinsulin, hightempinsulin, lastBolusTime, iobWithZeroTemp, netInsulin, extendedBolusInsulin) {
  return new IobResult(time, iob, activity, bolussnooze, basaliob, netbasalinsulin, hightempinsulin, lastBolusTime, iobWithZeroTemp, netInsulin, extendedBolusInsulin);
};
protoOf(IobResult).copy = function (time, iob, activity, bolussnooze, basaliob, netbasalinsulin, hightempinsulin, lastBolusTime, iobWithZeroTemp, netInsulin, extendedBolusInsulin, $super) {
  time = time === VOID ? this.time : time;
  iob = iob === VOID ? this.iob : iob;
  activity = activity === VOID ? this.activity : activity;
  bolussnooze = bolussnooze === VOID ? this.bolussnooze : bolussnooze;
  basaliob = basaliob === VOID ? this.basaliob : basaliob;
  netbasalinsulin = netbasalinsulin === VOID ? this.netbasalinsulin : netbasalinsulin;
  hightempinsulin = hightempinsulin === VOID ? this.hightempinsulin : hightempinsulin;
  lastBolusTime = lastBolusTime === VOID ? this.lastBolusTime : lastBolusTime;
  iobWithZeroTemp = iobWithZeroTemp === VOID ? this.iobWithZeroTemp : iobWithZeroTemp;
  netInsulin = netInsulin === VOID ? this.netInsulin : netInsulin;
  extendedBolusInsulin = extendedBolusInsulin === VOID ? this.extendedBolusInsulin : extendedBolusInsulin;
  return this.mj(time, iob, activity, bolussnooze, basaliob, netbasalinsulin, hightempinsulin, lastBolusTime, iobWithZeroTemp, netInsulin, extendedBolusInsulin);
};
protoOf(IobResult).toString = function () {
  return 'IobResult(time=' + this.time + ', iob=' + this.iob + ', activity=' + this.activity + ', bolussnooze=' + this.bolussnooze + ', basaliob=' + this.basaliob + ', netbasalinsulin=' + this.netbasalinsulin + ', hightempinsulin=' + this.hightempinsulin + ', lastBolusTime=' + this.lastBolusTime + ', iobWithZeroTemp=' + toString_0(this.iobWithZeroTemp) + ', netInsulin=' + this.netInsulin + ', extendedBolusInsulin=' + this.extendedBolusInsulin + ')';
};
protoOf(IobResult).hashCode = function () {
  var result = getNumberHashCode(this.time);
  result = imul(result, 31) + getNumberHashCode(this.iob) | 0;
  result = imul(result, 31) + getNumberHashCode(this.activity) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bolussnooze) | 0;
  result = imul(result, 31) + getNumberHashCode(this.basaliob) | 0;
  result = imul(result, 31) + getNumberHashCode(this.netbasalinsulin) | 0;
  result = imul(result, 31) + getNumberHashCode(this.hightempinsulin) | 0;
  result = imul(result, 31) + getNumberHashCode(this.lastBolusTime) | 0;
  result = imul(result, 31) + (this.iobWithZeroTemp == null ? 0 : this.iobWithZeroTemp.hashCode()) | 0;
  result = imul(result, 31) + getNumberHashCode(this.netInsulin) | 0;
  result = imul(result, 31) + getNumberHashCode(this.extendedBolusInsulin) | 0;
  return result;
};
protoOf(IobResult).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobResult))
    return false;
  var tmp0_other_with_cast = other instanceof IobResult ? other : THROW_CCE();
  if (!equals(this.time, tmp0_other_with_cast.time))
    return false;
  if (!equals(this.iob, tmp0_other_with_cast.iob))
    return false;
  if (!equals(this.activity, tmp0_other_with_cast.activity))
    return false;
  if (!equals(this.bolussnooze, tmp0_other_with_cast.bolussnooze))
    return false;
  if (!equals(this.basaliob, tmp0_other_with_cast.basaliob))
    return false;
  if (!equals(this.netbasalinsulin, tmp0_other_with_cast.netbasalinsulin))
    return false;
  if (!equals(this.hightempinsulin, tmp0_other_with_cast.hightempinsulin))
    return false;
  if (!equals(this.lastBolusTime, tmp0_other_with_cast.lastBolusTime))
    return false;
  if (!equals(this.iobWithZeroTemp, tmp0_other_with_cast.iobWithZeroTemp))
    return false;
  if (!equals(this.netInsulin, tmp0_other_with_cast.netInsulin))
    return false;
  if (!equals(this.extendedBolusInsulin, tmp0_other_with_cast.extendedBolusInsulin))
    return false;
  return true;
};
function IobInput(now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp) {
  var tmp;
  if (boluses === VOID) {
    // Inline function 'kotlin.emptyArray' call
    tmp = [];
  } else {
    tmp = boluses;
  }
  boluses = tmp;
  var tmp_0;
  if (tempBasals === VOID) {
    // Inline function 'kotlin.emptyArray' call
    tmp_0 = [];
  } else {
    tmp_0 = tempBasals;
  }
  tempBasals = tmp_0;
  var tmp_1;
  if (extendedBoluses === VOID) {
    // Inline function 'kotlin.emptyArray' call
    tmp_1 = [];
  } else {
    tmp_1 = extendedBoluses;
  }
  extendedBoluses = tmp_1;
  autosens = autosens === VOID ? null : autosens;
  exerciseMode = exerciseMode === VOID ? false : exerciseMode;
  halfBasalExerciseTarget = halfBasalExerciseTarget === VOID ? 160.0 : halfBasalExerciseTarget;
  isTempTarget = isTempTarget === VOID ? false : isTempTarget;
  pumpFakingTempsByExtendedBoluses = pumpFakingTempsByExtendedBoluses === VOID ? false : pumpFakingTempsByExtendedBoluses;
  bolusSnoozeDivisor = bolusSnoozeDivisor === VOID ? 2.0 : bolusSnoozeDivisor;
  includeZeroTemp = includeZeroTemp === VOID ? true : includeZeroTemp;
  this.now = now;
  this.profile = profile;
  this.boluses = boluses;
  this.tempBasals = tempBasals;
  this.extendedBoluses = extendedBoluses;
  this.autosens = autosens;
  this.exerciseMode = exerciseMode;
  this.halfBasalExerciseTarget = halfBasalExerciseTarget;
  this.isTempTarget = isTempTarget;
  this.pumpFakingTempsByExtendedBoluses = pumpFakingTempsByExtendedBoluses;
  this.bolusSnoozeDivisor = bolusSnoozeDivisor;
  this.includeZeroTemp = includeZeroTemp;
}
protoOf(IobInput).nj = function () {
  return this.now;
};
protoOf(IobInput).qh = function () {
  return this.profile;
};
protoOf(IobInput).oj = function () {
  return this.boluses;
};
protoOf(IobInput).pj = function () {
  return this.tempBasals;
};
protoOf(IobInput).qj = function () {
  return this.extendedBoluses;
};
protoOf(IobInput).rj = function () {
  return this.autosens;
};
protoOf(IobInput).sj = function () {
  return this.exerciseMode;
};
protoOf(IobInput).tj = function () {
  return this.halfBasalExerciseTarget;
};
protoOf(IobInput).uj = function () {
  return this.isTempTarget;
};
protoOf(IobInput).vj = function () {
  return this.pumpFakingTempsByExtendedBoluses;
};
protoOf(IobInput).wj = function () {
  return this.bolusSnoozeDivisor;
};
protoOf(IobInput).xj = function () {
  return this.includeZeroTemp;
};
protoOf(IobInput).j6 = function () {
  return this.now;
};
protoOf(IobInput).k6 = function () {
  return this.profile;
};
protoOf(IobInput).ob = function () {
  return this.boluses;
};
protoOf(IobInput).pb = function () {
  return this.tempBasals;
};
protoOf(IobInput).qb = function () {
  return this.extendedBoluses;
};
protoOf(IobInput).rb = function () {
  return this.autosens;
};
protoOf(IobInput).sb = function () {
  return this.exerciseMode;
};
protoOf(IobInput).tb = function () {
  return this.halfBasalExerciseTarget;
};
protoOf(IobInput).ub = function () {
  return this.isTempTarget;
};
protoOf(IobInput).vb = function () {
  return this.pumpFakingTempsByExtendedBoluses;
};
protoOf(IobInput).wb = function () {
  return this.bolusSnoozeDivisor;
};
protoOf(IobInput).xb = function () {
  return this.includeZeroTemp;
};
protoOf(IobInput).yj = function (now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp) {
  return new IobInput(now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp);
};
protoOf(IobInput).copy = function (now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp, $super) {
  now = now === VOID ? this.now : now;
  profile = profile === VOID ? this.profile : profile;
  boluses = boluses === VOID ? this.boluses : boluses;
  tempBasals = tempBasals === VOID ? this.tempBasals : tempBasals;
  extendedBoluses = extendedBoluses === VOID ? this.extendedBoluses : extendedBoluses;
  autosens = autosens === VOID ? this.autosens : autosens;
  exerciseMode = exerciseMode === VOID ? this.exerciseMode : exerciseMode;
  halfBasalExerciseTarget = halfBasalExerciseTarget === VOID ? this.halfBasalExerciseTarget : halfBasalExerciseTarget;
  isTempTarget = isTempTarget === VOID ? this.isTempTarget : isTempTarget;
  pumpFakingTempsByExtendedBoluses = pumpFakingTempsByExtendedBoluses === VOID ? this.pumpFakingTempsByExtendedBoluses : pumpFakingTempsByExtendedBoluses;
  bolusSnoozeDivisor = bolusSnoozeDivisor === VOID ? this.bolusSnoozeDivisor : bolusSnoozeDivisor;
  includeZeroTemp = includeZeroTemp === VOID ? this.includeZeroTemp : includeZeroTemp;
  return this.yj(now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp);
};
protoOf(IobInput).toString = function () {
  return 'IobInput(now=' + this.now + ', profile=' + this.profile.toString() + ', boluses=' + toString(this.boluses) + ', tempBasals=' + toString(this.tempBasals) + ', extendedBoluses=' + toString(this.extendedBoluses) + ', autosens=' + toString_0(this.autosens) + ', exerciseMode=' + this.exerciseMode + ', halfBasalExerciseTarget=' + this.halfBasalExerciseTarget + ', isTempTarget=' + this.isTempTarget + ', pumpFakingTempsByExtendedBoluses=' + this.pumpFakingTempsByExtendedBoluses + ', bolusSnoozeDivisor=' + this.bolusSnoozeDivisor + ', includeZeroTemp=' + this.includeZeroTemp + ')';
};
protoOf(IobInput).hashCode = function () {
  var result = getNumberHashCode(this.now);
  result = imul(result, 31) + this.profile.hashCode() | 0;
  result = imul(result, 31) + hashCode(this.boluses) | 0;
  result = imul(result, 31) + hashCode(this.tempBasals) | 0;
  result = imul(result, 31) + hashCode(this.extendedBoluses) | 0;
  result = imul(result, 31) + (this.autosens == null ? 0 : this.autosens.hashCode()) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.exerciseMode) | 0;
  result = imul(result, 31) + getNumberHashCode(this.halfBasalExerciseTarget) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.isTempTarget) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.pumpFakingTempsByExtendedBoluses) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bolusSnoozeDivisor) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.includeZeroTemp) | 0;
  return result;
};
protoOf(IobInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobInput))
    return false;
  var tmp0_other_with_cast = other instanceof IobInput ? other : THROW_CCE();
  if (!equals(this.now, tmp0_other_with_cast.now))
    return false;
  if (!this.profile.equals(tmp0_other_with_cast.profile))
    return false;
  if (!equals(this.boluses, tmp0_other_with_cast.boluses))
    return false;
  if (!equals(this.tempBasals, tmp0_other_with_cast.tempBasals))
    return false;
  if (!equals(this.extendedBoluses, tmp0_other_with_cast.extendedBoluses))
    return false;
  if (!equals(this.autosens, tmp0_other_with_cast.autosens))
    return false;
  if (!(this.exerciseMode === tmp0_other_with_cast.exerciseMode))
    return false;
  if (!equals(this.halfBasalExerciseTarget, tmp0_other_with_cast.halfBasalExerciseTarget))
    return false;
  if (!(this.isTempTarget === tmp0_other_with_cast.isTempTarget))
    return false;
  if (!(this.pumpFakingTempsByExtendedBoluses === tmp0_other_with_cast.pumpFakingTempsByExtendedBoluses))
    return false;
  if (!equals(this.bolusSnoozeDivisor, tmp0_other_with_cast.bolusSnoozeDivisor))
    return false;
  if (!(this.includeZeroTemp === tmp0_other_with_cast.includeZeroTemp))
    return false;
  return true;
};
function IobArrayInput(now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp, startTime, horizonMinutes, stepMinutes) {
  var tmp;
  if (boluses === VOID) {
    // Inline function 'kotlin.emptyArray' call
    tmp = [];
  } else {
    tmp = boluses;
  }
  boluses = tmp;
  var tmp_0;
  if (tempBasals === VOID) {
    // Inline function 'kotlin.emptyArray' call
    tmp_0 = [];
  } else {
    tmp_0 = tempBasals;
  }
  tempBasals = tmp_0;
  var tmp_1;
  if (extendedBoluses === VOID) {
    // Inline function 'kotlin.emptyArray' call
    tmp_1 = [];
  } else {
    tmp_1 = extendedBoluses;
  }
  extendedBoluses = tmp_1;
  autosens = autosens === VOID ? null : autosens;
  exerciseMode = exerciseMode === VOID ? false : exerciseMode;
  halfBasalExerciseTarget = halfBasalExerciseTarget === VOID ? 160.0 : halfBasalExerciseTarget;
  isTempTarget = isTempTarget === VOID ? false : isTempTarget;
  pumpFakingTempsByExtendedBoluses = pumpFakingTempsByExtendedBoluses === VOID ? false : pumpFakingTempsByExtendedBoluses;
  bolusSnoozeDivisor = bolusSnoozeDivisor === VOID ? 2.0 : bolusSnoozeDivisor;
  includeZeroTemp = includeZeroTemp === VOID ? true : includeZeroTemp;
  startTime = startTime === VOID ? now : startTime;
  horizonMinutes = horizonMinutes === VOID ? 240 : horizonMinutes;
  stepMinutes = stepMinutes === VOID ? 5 : stepMinutes;
  this.now = now;
  this.profile = profile;
  this.boluses = boluses;
  this.tempBasals = tempBasals;
  this.extendedBoluses = extendedBoluses;
  this.autosens = autosens;
  this.exerciseMode = exerciseMode;
  this.halfBasalExerciseTarget = halfBasalExerciseTarget;
  this.isTempTarget = isTempTarget;
  this.pumpFakingTempsByExtendedBoluses = pumpFakingTempsByExtendedBoluses;
  this.bolusSnoozeDivisor = bolusSnoozeDivisor;
  this.includeZeroTemp = includeZeroTemp;
  this.startTime = startTime;
  this.horizonMinutes = horizonMinutes;
  this.stepMinutes = stepMinutes;
}
protoOf(IobArrayInput).nj = function () {
  return this.now;
};
protoOf(IobArrayInput).qh = function () {
  return this.profile;
};
protoOf(IobArrayInput).oj = function () {
  return this.boluses;
};
protoOf(IobArrayInput).pj = function () {
  return this.tempBasals;
};
protoOf(IobArrayInput).qj = function () {
  return this.extendedBoluses;
};
protoOf(IobArrayInput).rj = function () {
  return this.autosens;
};
protoOf(IobArrayInput).sj = function () {
  return this.exerciseMode;
};
protoOf(IobArrayInput).tj = function () {
  return this.halfBasalExerciseTarget;
};
protoOf(IobArrayInput).uj = function () {
  return this.isTempTarget;
};
protoOf(IobArrayInput).vj = function () {
  return this.pumpFakingTempsByExtendedBoluses;
};
protoOf(IobArrayInput).wj = function () {
  return this.bolusSnoozeDivisor;
};
protoOf(IobArrayInput).xj = function () {
  return this.includeZeroTemp;
};
protoOf(IobArrayInput).zj = function () {
  return this.startTime;
};
protoOf(IobArrayInput).ak = function () {
  return this.horizonMinutes;
};
protoOf(IobArrayInput).bk = function () {
  return this.stepMinutes;
};
protoOf(IobArrayInput).j6 = function () {
  return this.now;
};
protoOf(IobArrayInput).k6 = function () {
  return this.profile;
};
protoOf(IobArrayInput).ob = function () {
  return this.boluses;
};
protoOf(IobArrayInput).pb = function () {
  return this.tempBasals;
};
protoOf(IobArrayInput).qb = function () {
  return this.extendedBoluses;
};
protoOf(IobArrayInput).rb = function () {
  return this.autosens;
};
protoOf(IobArrayInput).sb = function () {
  return this.exerciseMode;
};
protoOf(IobArrayInput).tb = function () {
  return this.halfBasalExerciseTarget;
};
protoOf(IobArrayInput).ub = function () {
  return this.isTempTarget;
};
protoOf(IobArrayInput).vb = function () {
  return this.pumpFakingTempsByExtendedBoluses;
};
protoOf(IobArrayInput).wb = function () {
  return this.bolusSnoozeDivisor;
};
protoOf(IobArrayInput).xb = function () {
  return this.includeZeroTemp;
};
protoOf(IobArrayInput).yb = function () {
  return this.startTime;
};
protoOf(IobArrayInput).zb = function () {
  return this.horizonMinutes;
};
protoOf(IobArrayInput).ac = function () {
  return this.stepMinutes;
};
protoOf(IobArrayInput).ck = function (now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp, startTime, horizonMinutes, stepMinutes) {
  return new IobArrayInput(now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp, startTime, horizonMinutes, stepMinutes);
};
protoOf(IobArrayInput).copy = function (now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp, startTime, horizonMinutes, stepMinutes, $super) {
  now = now === VOID ? this.now : now;
  profile = profile === VOID ? this.profile : profile;
  boluses = boluses === VOID ? this.boluses : boluses;
  tempBasals = tempBasals === VOID ? this.tempBasals : tempBasals;
  extendedBoluses = extendedBoluses === VOID ? this.extendedBoluses : extendedBoluses;
  autosens = autosens === VOID ? this.autosens : autosens;
  exerciseMode = exerciseMode === VOID ? this.exerciseMode : exerciseMode;
  halfBasalExerciseTarget = halfBasalExerciseTarget === VOID ? this.halfBasalExerciseTarget : halfBasalExerciseTarget;
  isTempTarget = isTempTarget === VOID ? this.isTempTarget : isTempTarget;
  pumpFakingTempsByExtendedBoluses = pumpFakingTempsByExtendedBoluses === VOID ? this.pumpFakingTempsByExtendedBoluses : pumpFakingTempsByExtendedBoluses;
  bolusSnoozeDivisor = bolusSnoozeDivisor === VOID ? this.bolusSnoozeDivisor : bolusSnoozeDivisor;
  includeZeroTemp = includeZeroTemp === VOID ? this.includeZeroTemp : includeZeroTemp;
  startTime = startTime === VOID ? this.startTime : startTime;
  horizonMinutes = horizonMinutes === VOID ? this.horizonMinutes : horizonMinutes;
  stepMinutes = stepMinutes === VOID ? this.stepMinutes : stepMinutes;
  return this.ck(now, profile, boluses, tempBasals, extendedBoluses, autosens, exerciseMode, halfBasalExerciseTarget, isTempTarget, pumpFakingTempsByExtendedBoluses, bolusSnoozeDivisor, includeZeroTemp, startTime, horizonMinutes, stepMinutes);
};
protoOf(IobArrayInput).toString = function () {
  return 'IobArrayInput(now=' + this.now + ', profile=' + this.profile.toString() + ', boluses=' + toString(this.boluses) + ', tempBasals=' + toString(this.tempBasals) + ', extendedBoluses=' + toString(this.extendedBoluses) + ', autosens=' + toString_0(this.autosens) + ', exerciseMode=' + this.exerciseMode + ', halfBasalExerciseTarget=' + this.halfBasalExerciseTarget + ', isTempTarget=' + this.isTempTarget + ', pumpFakingTempsByExtendedBoluses=' + this.pumpFakingTempsByExtendedBoluses + ', bolusSnoozeDivisor=' + this.bolusSnoozeDivisor + ', includeZeroTemp=' + this.includeZeroTemp + ', startTime=' + this.startTime + ', horizonMinutes=' + this.horizonMinutes + ', stepMinutes=' + this.stepMinutes + ')';
};
protoOf(IobArrayInput).hashCode = function () {
  var result = getNumberHashCode(this.now);
  result = imul(result, 31) + this.profile.hashCode() | 0;
  result = imul(result, 31) + hashCode(this.boluses) | 0;
  result = imul(result, 31) + hashCode(this.tempBasals) | 0;
  result = imul(result, 31) + hashCode(this.extendedBoluses) | 0;
  result = imul(result, 31) + (this.autosens == null ? 0 : this.autosens.hashCode()) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.exerciseMode) | 0;
  result = imul(result, 31) + getNumberHashCode(this.halfBasalExerciseTarget) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.isTempTarget) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.pumpFakingTempsByExtendedBoluses) | 0;
  result = imul(result, 31) + getNumberHashCode(this.bolusSnoozeDivisor) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.includeZeroTemp) | 0;
  result = imul(result, 31) + getNumberHashCode(this.startTime) | 0;
  result = imul(result, 31) + this.horizonMinutes | 0;
  result = imul(result, 31) + this.stepMinutes | 0;
  return result;
};
protoOf(IobArrayInput).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobArrayInput))
    return false;
  var tmp0_other_with_cast = other instanceof IobArrayInput ? other : THROW_CCE();
  if (!equals(this.now, tmp0_other_with_cast.now))
    return false;
  if (!this.profile.equals(tmp0_other_with_cast.profile))
    return false;
  if (!equals(this.boluses, tmp0_other_with_cast.boluses))
    return false;
  if (!equals(this.tempBasals, tmp0_other_with_cast.tempBasals))
    return false;
  if (!equals(this.extendedBoluses, tmp0_other_with_cast.extendedBoluses))
    return false;
  if (!equals(this.autosens, tmp0_other_with_cast.autosens))
    return false;
  if (!(this.exerciseMode === tmp0_other_with_cast.exerciseMode))
    return false;
  if (!equals(this.halfBasalExerciseTarget, tmp0_other_with_cast.halfBasalExerciseTarget))
    return false;
  if (!(this.isTempTarget === tmp0_other_with_cast.isTempTarget))
    return false;
  if (!(this.pumpFakingTempsByExtendedBoluses === tmp0_other_with_cast.pumpFakingTempsByExtendedBoluses))
    return false;
  if (!equals(this.bolusSnoozeDivisor, tmp0_other_with_cast.bolusSnoozeDivisor))
    return false;
  if (!(this.includeZeroTemp === tmp0_other_with_cast.includeZeroTemp))
    return false;
  if (!equals(this.startTime, tmp0_other_with_cast.startTime))
    return false;
  if (!(this.horizonMinutes === tmp0_other_with_cast.horizonMinutes))
    return false;
  if (!(this.stepMinutes === tmp0_other_with_cast.stepMinutes))
    return false;
  return true;
};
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
protoOf(AutoIsfProfileInput).x8 = function () {
  return this.min_bg;
};
protoOf(AutoIsfProfileInput).y8 = function () {
  return this.max_bg;
};
protoOf(AutoIsfProfileInput).z8 = function () {
  return this.target_bg;
};
protoOf(AutoIsfProfileInput).b9 = function () {
  return this.sens;
};
protoOf(AutoIsfProfileInput).u8 = function () {
  return this.max_iob;
};
protoOf(AutoIsfProfileInput).ba = function () {
  return this.temptargetSet;
};
protoOf(AutoIsfProfileInput).da = function () {
  return this.out_units;
};
protoOf(AutoIsfProfileInput).ga = function () {
  return this.enable_autoISF;
};
protoOf(AutoIsfProfileInput).ua = function () {
  return this.enableSMB_EvenOn_OddOff_always;
};
protoOf(AutoIsfProfileInput).va = function () {
  return this.iob_threshold_percent;
};
protoOf(AutoIsfProfileInput).wa = function () {
  return this.profile_percentage;
};
protoOf(AutoIsfProfileInput).e9 = function () {
  return this.high_temptarget_raises_sensitivity;
};
protoOf(AutoIsfProfileInput).f9 = function () {
  return this.low_temptarget_lowers_sensitivity;
};
protoOf(AutoIsfProfileInput).g9 = function () {
  return this.sensitivity_raises_target;
};
protoOf(AutoIsfProfileInput).h9 = function () {
  return this.resistance_lowers_target;
};
protoOf(AutoIsfProfileInput).j9 = function () {
  return this.exercise_mode;
};
protoOf(AutoIsfProfileInput).ca = function () {
  return this.autosens_max;
};
protoOf(AutoIsfProfileInput).k9 = function () {
  return this.half_basal_exercise_target;
};
protoOf(AutoIsfProfileInput).xa = function () {
  return this.activity_detection;
};
protoOf(AutoIsfProfileInput).ya = function () {
  return this.recentSteps5Minutes;
};
protoOf(AutoIsfProfileInput).za = function () {
  return this.recentSteps10Minutes;
};
protoOf(AutoIsfProfileInput).ab = function () {
  return this.recentSteps15Minutes;
};
protoOf(AutoIsfProfileInput).bb = function () {
  return this.recentSteps30Minutes;
};
protoOf(AutoIsfProfileInput).cb = function () {
  return this.recentSteps60Minutes;
};
protoOf(AutoIsfProfileInput).db = function () {
  return this.phone_moved;
};
protoOf(AutoIsfProfileInput).eb = function () {
  return this.time_since_start;
};
protoOf(AutoIsfProfileInput).fb = function () {
  return this.activity_scale_factor;
};
protoOf(AutoIsfProfileInput).gb = function () {
  return this.inactivity_scale_factor;
};
protoOf(AutoIsfProfileInput).hb = function () {
  return this.ignore_inactivity_overnight;
};
protoOf(AutoIsfProfileInput).ib = function () {
  return this.inactivity_idle_start;
};
protoOf(AutoIsfProfileInput).jb = function () {
  return this.inactivity_idle_end;
};
protoOf(AutoIsfProfileInput).fa = function () {
  return this.autoISF_version;
};
protoOf(AutoIsfProfileInput).ha = function () {
  return this.autoISF_max;
};
protoOf(AutoIsfProfileInput).ia = function () {
  return this.autoISF_min;
};
protoOf(AutoIsfProfileInput).ja = function () {
  return this.bgAccel_ISF_weight;
};
protoOf(AutoIsfProfileInput).ka = function () {
  return this.bgBrake_ISF_weight;
};
protoOf(AutoIsfProfileInput).la = function () {
  return this.pp_ISF_weight;
};
protoOf(AutoIsfProfileInput).ma = function () {
  return this.lower_ISFrange_weight;
};
protoOf(AutoIsfProfileInput).na = function () {
  return this.higher_ISFrange_weight;
};
protoOf(AutoIsfProfileInput).oa = function () {
  return this.dura_ISF_weight;
};
protoOf(AutoIsfProfileInput).pa = function () {
  return this.smb_delivery_ratio;
};
protoOf(AutoIsfProfileInput).qa = function () {
  return this.smb_delivery_ratio_min;
};
protoOf(AutoIsfProfileInput).ra = function () {
  return this.smb_delivery_ratio_max;
};
protoOf(AutoIsfProfileInput).sa = function () {
  return this.smb_delivery_ratio_bg_range;
};
protoOf(AutoIsfProfileInput).j6 = function () {
  return this.min_bg;
};
protoOf(AutoIsfProfileInput).k6 = function () {
  return this.max_bg;
};
protoOf(AutoIsfProfileInput).ob = function () {
  return this.target_bg;
};
protoOf(AutoIsfProfileInput).pb = function () {
  return this.sens;
};
protoOf(AutoIsfProfileInput).qb = function () {
  return this.max_iob;
};
protoOf(AutoIsfProfileInput).rb = function () {
  return this.temptargetSet;
};
protoOf(AutoIsfProfileInput).sb = function () {
  return this.out_units;
};
protoOf(AutoIsfProfileInput).tb = function () {
  return this.enable_autoISF;
};
protoOf(AutoIsfProfileInput).ub = function () {
  return this.enableSMB_EvenOn_OddOff_always;
};
protoOf(AutoIsfProfileInput).vb = function () {
  return this.iob_threshold_percent;
};
protoOf(AutoIsfProfileInput).wb = function () {
  return this.profile_percentage;
};
protoOf(AutoIsfProfileInput).xb = function () {
  return this.high_temptarget_raises_sensitivity;
};
protoOf(AutoIsfProfileInput).yb = function () {
  return this.low_temptarget_lowers_sensitivity;
};
protoOf(AutoIsfProfileInput).zb = function () {
  return this.sensitivity_raises_target;
};
protoOf(AutoIsfProfileInput).ac = function () {
  return this.resistance_lowers_target;
};
protoOf(AutoIsfProfileInput).bc = function () {
  return this.exercise_mode;
};
protoOf(AutoIsfProfileInput).cc = function () {
  return this.autosens_max;
};
protoOf(AutoIsfProfileInput).dc = function () {
  return this.half_basal_exercise_target;
};
protoOf(AutoIsfProfileInput).ec = function () {
  return this.activity_detection;
};
protoOf(AutoIsfProfileInput).fc = function () {
  return this.recentSteps5Minutes;
};
protoOf(AutoIsfProfileInput).gc = function () {
  return this.recentSteps10Minutes;
};
protoOf(AutoIsfProfileInput).hc = function () {
  return this.recentSteps15Minutes;
};
protoOf(AutoIsfProfileInput).ic = function () {
  return this.recentSteps30Minutes;
};
protoOf(AutoIsfProfileInput).jc = function () {
  return this.recentSteps60Minutes;
};
protoOf(AutoIsfProfileInput).kc = function () {
  return this.phone_moved;
};
protoOf(AutoIsfProfileInput).lc = function () {
  return this.time_since_start;
};
protoOf(AutoIsfProfileInput).mc = function () {
  return this.activity_scale_factor;
};
protoOf(AutoIsfProfileInput).nc = function () {
  return this.inactivity_scale_factor;
};
protoOf(AutoIsfProfileInput).oc = function () {
  return this.ignore_inactivity_overnight;
};
protoOf(AutoIsfProfileInput).pc = function () {
  return this.inactivity_idle_start;
};
protoOf(AutoIsfProfileInput).qc = function () {
  return this.inactivity_idle_end;
};
protoOf(AutoIsfProfileInput).rc = function () {
  return this.autoISF_version;
};
protoOf(AutoIsfProfileInput).sc = function () {
  return this.autoISF_max;
};
protoOf(AutoIsfProfileInput).tc = function () {
  return this.autoISF_min;
};
protoOf(AutoIsfProfileInput).uc = function () {
  return this.bgAccel_ISF_weight;
};
protoOf(AutoIsfProfileInput).vc = function () {
  return this.bgBrake_ISF_weight;
};
protoOf(AutoIsfProfileInput).wc = function () {
  return this.pp_ISF_weight;
};
protoOf(AutoIsfProfileInput).xc = function () {
  return this.lower_ISFrange_weight;
};
protoOf(AutoIsfProfileInput).yc = function () {
  return this.higher_ISFrange_weight;
};
protoOf(AutoIsfProfileInput).zc = function () {
  return this.dura_ISF_weight;
};
protoOf(AutoIsfProfileInput).ad = function () {
  return this.smb_delivery_ratio;
};
protoOf(AutoIsfProfileInput).bd = function () {
  return this.smb_delivery_ratio_min;
};
protoOf(AutoIsfProfileInput).cd = function () {
  return this.smb_delivery_ratio_max;
};
protoOf(AutoIsfProfileInput).dd = function () {
  return this.smb_delivery_ratio_bg_range;
};
protoOf(AutoIsfProfileInput).dk = function (min_bg, max_bg, target_bg, sens, max_iob, temptargetSet, out_units, enable_autoISF, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, exercise_mode, autosens_max, half_basal_exercise_target, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, autoISF_version, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range) {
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
  return this.dk(min_bg, max_bg, target_bg, sens, max_iob, temptargetSet, out_units, enable_autoISF, enableSMB_EvenOn_OddOff_always, iob_threshold_percent, profile_percentage, high_temptarget_raises_sensitivity, low_temptarget_lowers_sensitivity, sensitivity_raises_target, resistance_lowers_target, exercise_mode, autosens_max, half_basal_exercise_target, activity_detection, recentSteps5Minutes, recentSteps10Minutes, recentSteps15Minutes, recentSteps30Minutes, recentSteps60Minutes, phone_moved, time_since_start, activity_scale_factor, inactivity_scale_factor, ignore_inactivity_overnight, inactivity_idle_start, inactivity_idle_end, autoISF_version, autoISF_max, autoISF_min, bgAccel_ISF_weight, bgBrake_ISF_weight, pp_ISF_weight, lower_ISFrange_weight, higher_ISFrange_weight, dura_ISF_weight, smb_delivery_ratio, smb_delivery_ratio_min, smb_delivery_ratio_max, smb_delivery_ratio_bg_range);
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
protoOf(AutoIsfGlucoseStatusInput).he = function () {
  return this.glucose;
};
protoOf(AutoIsfGlucoseStatusInput).je = function () {
  return this.delta;
};
protoOf(AutoIsfGlucoseStatusInput).ke = function () {
  return this.short_avgdelta;
};
protoOf(AutoIsfGlucoseStatusInput).le = function () {
  return this.long_avgdelta;
};
protoOf(AutoIsfGlucoseStatusInput).ne = function () {
  return this.dura_ISF_minutes;
};
protoOf(AutoIsfGlucoseStatusInput).oe = function () {
  return this.dura_ISF_average;
};
protoOf(AutoIsfGlucoseStatusInput).pe = function () {
  return this.parabola_fit_correlation;
};
protoOf(AutoIsfGlucoseStatusInput).qe = function () {
  return this.parabola_fit_a0;
};
protoOf(AutoIsfGlucoseStatusInput).re = function () {
  return this.parabola_fit_a1;
};
protoOf(AutoIsfGlucoseStatusInput).se = function () {
  return this.parabola_fit_a2;
};
protoOf(AutoIsfGlucoseStatusInput).te = function () {
  return this.bg_acceleration;
};
protoOf(AutoIsfGlucoseStatusInput).j6 = function () {
  return this.glucose;
};
protoOf(AutoIsfGlucoseStatusInput).k6 = function () {
  return this.delta;
};
protoOf(AutoIsfGlucoseStatusInput).ob = function () {
  return this.short_avgdelta;
};
protoOf(AutoIsfGlucoseStatusInput).pb = function () {
  return this.long_avgdelta;
};
protoOf(AutoIsfGlucoseStatusInput).qb = function () {
  return this.dura_ISF_minutes;
};
protoOf(AutoIsfGlucoseStatusInput).rb = function () {
  return this.dura_ISF_average;
};
protoOf(AutoIsfGlucoseStatusInput).sb = function () {
  return this.parabola_fit_correlation;
};
protoOf(AutoIsfGlucoseStatusInput).tb = function () {
  return this.parabola_fit_a0;
};
protoOf(AutoIsfGlucoseStatusInput).ub = function () {
  return this.parabola_fit_a1;
};
protoOf(AutoIsfGlucoseStatusInput).vb = function () {
  return this.parabola_fit_a2;
};
protoOf(AutoIsfGlucoseStatusInput).wb = function () {
  return this.bg_acceleration;
};
protoOf(AutoIsfGlucoseStatusInput).ek = function (glucose, delta, short_avgdelta, long_avgdelta, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration) {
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
  return this.ek(glucose, delta, short_avgdelta, long_avgdelta, dura_ISF_minutes, dura_ISF_average, parabola_fit_correlation, parabola_fit_a0, parabola_fit_a1, parabola_fit_a2, bg_acceleration);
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
protoOf(AutoIsfMealDataInput).jf = function () {
  return this.carbs;
};
protoOf(AutoIsfMealDataInput).kf = function () {
  return this.mealCOB;
};
protoOf(AutoIsfMealDataInput).j6 = function () {
  return this.carbs;
};
protoOf(AutoIsfMealDataInput).k6 = function () {
  return this.mealCOB;
};
protoOf(AutoIsfMealDataInput).fk = function (carbs, mealCOB) {
  return new AutoIsfMealDataInput(carbs, mealCOB);
};
protoOf(AutoIsfMealDataInput).copy = function (carbs, mealCOB, $super) {
  carbs = carbs === VOID ? this.carbs : carbs;
  mealCOB = mealCOB === VOID ? this.mealCOB : mealCOB;
  return this.fk(carbs, mealCOB);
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
protoOf(AutoIsfOverlayInput).qh = function () {
  return this.profile;
};
protoOf(AutoIsfOverlayInput).rh = function () {
  return this.glucose_status;
};
protoOf(AutoIsfOverlayInput).uh = function () {
  return this.meal_data;
};
protoOf(AutoIsfOverlayInput).gk = function () {
  return this.autosens_ratio;
};
protoOf(AutoIsfOverlayInput).wh = function () {
  return this.microBolusAllowed;
};
protoOf(AutoIsfOverlayInput).hk = function () {
  return this.current_iob;
};
protoOf(AutoIsfOverlayInput).ik = function () {
  return this.now_hour;
};
protoOf(AutoIsfOverlayInput).j6 = function () {
  return this.profile;
};
protoOf(AutoIsfOverlayInput).k6 = function () {
  return this.glucose_status;
};
protoOf(AutoIsfOverlayInput).ob = function () {
  return this.meal_data;
};
protoOf(AutoIsfOverlayInput).pb = function () {
  return this.autosens_ratio;
};
protoOf(AutoIsfOverlayInput).qb = function () {
  return this.microBolusAllowed;
};
protoOf(AutoIsfOverlayInput).rb = function () {
  return this.current_iob;
};
protoOf(AutoIsfOverlayInput).sb = function () {
  return this.now_hour;
};
protoOf(AutoIsfOverlayInput).jk = function (profile, glucose_status, meal_data, autosens_ratio, microBolusAllowed, current_iob, now_hour) {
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
  return this.jk(profile, glucose_status, meal_data, autosens_ratio, microBolusAllowed, current_iob, now_hour);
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
protoOf(AutoIsfOverlayResult).ea = function () {
  return this.variable_sens;
};
protoOf(AutoIsfOverlayResult).kh = function () {
  return this.autoISF_msg;
};
protoOf(AutoIsfOverlayResult).kk = function () {
  return this.loop_wanted_smb;
};
protoOf(AutoIsfOverlayResult).lk = function () {
  return this.smb_ratio;
};
protoOf(AutoIsfOverlayResult).mk = function () {
  return this.sensitivity_ratio;
};
protoOf(AutoIsfOverlayResult).nk = function () {
  return this.activity_ratio;
};
protoOf(AutoIsfOverlayResult).j6 = function () {
  return this.variable_sens;
};
protoOf(AutoIsfOverlayResult).k6 = function () {
  return this.autoISF_msg;
};
protoOf(AutoIsfOverlayResult).ob = function () {
  return this.loop_wanted_smb;
};
protoOf(AutoIsfOverlayResult).pb = function () {
  return this.smb_ratio;
};
protoOf(AutoIsfOverlayResult).qb = function () {
  return this.sensitivity_ratio;
};
protoOf(AutoIsfOverlayResult).rb = function () {
  return this.activity_ratio;
};
protoOf(AutoIsfOverlayResult).ok = function (variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio) {
  return new AutoIsfOverlayResult(variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio);
};
protoOf(AutoIsfOverlayResult).copy = function (variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio, $super) {
  variable_sens = variable_sens === VOID ? this.variable_sens : variable_sens;
  autoISF_msg = autoISF_msg === VOID ? this.autoISF_msg : autoISF_msg;
  loop_wanted_smb = loop_wanted_smb === VOID ? this.loop_wanted_smb : loop_wanted_smb;
  smb_ratio = smb_ratio === VOID ? this.smb_ratio : smb_ratio;
  sensitivity_ratio = sensitivity_ratio === VOID ? this.sensitivity_ratio : sensitivity_ratio;
  activity_ratio = activity_ratio === VOID ? this.activity_ratio : activity_ratio;
  return this.ok(variable_sens, autoISF_msg, loop_wanted_smb, smb_ratio, sensitivity_ratio, activity_ratio);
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
var Algorithm_AUTO_ISF_instance;
var Algorithm_entriesInitialized;
function Algorithm_initEntries() {
  if (Algorithm_entriesInitialized)
    return Unit_instance;
  Algorithm_entriesInitialized = true;
  Algorithm_AUTO_ISF_instance = new Algorithm('AUTO_ISF', 0);
}
function Algorithm(name, ordinal) {
  Enum.call(this, name, ordinal);
}
function Algorithm_AUTO_ISF_getInstance() {
  Algorithm_initEntries();
  return Algorithm_AUTO_ISF_instance;
}
function GlucoseStatus(glucose, noise, delta, shortAvgDelta, longAvgDelta, date) {
  this.e8_1 = glucose;
  this.f8_1 = noise;
  this.g8_1 = delta;
  this.h8_1 = shortAvgDelta;
  this.i8_1 = longAvgDelta;
  this.j8_1 = date;
}
protoOf(GlucoseStatus).toString = function () {
  return 'GlucoseStatus(glucose=' + this.e8_1 + ', noise=' + this.f8_1 + ', delta=' + this.g8_1 + ', shortAvgDelta=' + this.h8_1 + ', longAvgDelta=' + this.i8_1 + ', date=' + this.j8_1.toString() + ')';
};
protoOf(GlucoseStatus).hashCode = function () {
  var result = getNumberHashCode(this.e8_1);
  result = imul(result, 31) + getNumberHashCode(this.f8_1) | 0;
  result = imul(result, 31) + getNumberHashCode(this.g8_1) | 0;
  result = imul(result, 31) + getNumberHashCode(this.h8_1) | 0;
  result = imul(result, 31) + getNumberHashCode(this.i8_1) | 0;
  result = imul(result, 31) + this.j8_1.hashCode() | 0;
  return result;
};
protoOf(GlucoseStatus).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof GlucoseStatus))
    return false;
  var tmp0_other_with_cast = other instanceof GlucoseStatus ? other : THROW_CCE();
  if (!equals(this.e8_1, tmp0_other_with_cast.e8_1))
    return false;
  if (!equals(this.f8_1, tmp0_other_with_cast.f8_1))
    return false;
  if (!equals(this.g8_1, tmp0_other_with_cast.g8_1))
    return false;
  if (!equals(this.h8_1, tmp0_other_with_cast.h8_1))
    return false;
  if (!equals(this.i8_1, tmp0_other_with_cast.i8_1))
    return false;
  if (!this.j8_1.equals(tmp0_other_with_cast.j8_1))
    return false;
  return true;
};
function IobTotal(iob, activity, iobWithZeroTemp, lastBolusTime) {
  iobWithZeroTemp = iobWithZeroTemp === VOID ? null : iobWithZeroTemp;
  this.m8_1 = iob;
  this.n8_1 = activity;
  this.o8_1 = iobWithZeroTemp;
  this.p8_1 = lastBolusTime;
}
protoOf(IobTotal).toString = function () {
  return 'IobTotal(iob=' + this.m8_1 + ', activity=' + this.n8_1 + ', iobWithZeroTemp=' + toString_0(this.o8_1) + ', lastBolusTime=' + this.p8_1.toString() + ')';
};
protoOf(IobTotal).hashCode = function () {
  var result = getNumberHashCode(this.m8_1);
  result = imul(result, 31) + getNumberHashCode(this.n8_1) | 0;
  result = imul(result, 31) + (this.o8_1 == null ? 0 : this.o8_1.hashCode()) | 0;
  result = imul(result, 31) + this.p8_1.hashCode() | 0;
  return result;
};
protoOf(IobTotal).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IobTotal))
    return false;
  var tmp0_other_with_cast = other instanceof IobTotal ? other : THROW_CCE();
  if (!equals(this.m8_1, tmp0_other_with_cast.m8_1))
    return false;
  if (!equals(this.n8_1, tmp0_other_with_cast.n8_1))
    return false;
  if (!equals(this.o8_1, tmp0_other_with_cast.o8_1))
    return false;
  if (!this.p8_1.equals(tmp0_other_with_cast.p8_1))
    return false;
  return true;
};
function Predictions(IOB, ZT, COB, UAM) {
  IOB = IOB === VOID ? null : IOB;
  ZT = ZT === VOID ? null : ZT;
  COB = COB === VOID ? null : COB;
  UAM = UAM === VOID ? null : UAM;
  this.q8_1 = IOB;
  this.r8_1 = ZT;
  this.s8_1 = COB;
  this.t8_1 = UAM;
}
protoOf(Predictions).toString = function () {
  return 'Predictions(IOB=' + toString_0(this.q8_1) + ', ZT=' + toString_0(this.r8_1) + ', COB=' + toString_0(this.s8_1) + ', UAM=' + toString_0(this.t8_1) + ')';
};
protoOf(Predictions).hashCode = function () {
  var result = this.q8_1 == null ? 0 : hashCode(this.q8_1);
  result = imul(result, 31) + (this.r8_1 == null ? 0 : hashCode(this.r8_1)) | 0;
  result = imul(result, 31) + (this.s8_1 == null ? 0 : hashCode(this.s8_1)) | 0;
  result = imul(result, 31) + (this.t8_1 == null ? 0 : hashCode(this.t8_1)) | 0;
  return result;
};
protoOf(Predictions).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof Predictions))
    return false;
  var tmp0_other_with_cast = other instanceof Predictions ? other : THROW_CCE();
  if (!equals(this.q8_1, tmp0_other_with_cast.q8_1))
    return false;
  if (!equals(this.r8_1, tmp0_other_with_cast.r8_1))
    return false;
  if (!equals(this.s8_1, tmp0_other_with_cast.s8_1))
    return false;
  if (!equals(this.t8_1, tmp0_other_with_cast.t8_1))
    return false;
  return true;
};
function RT(algorithm, runningAutoIsf, timestamp, temp, bg, tick, eventualBG, targetBG, insulinReq, carbsReq, carbsReqWithin, units, deliverAt, sensitivityRatio, duration, rate, predBGs, COB, IOB, variable_sens, consoleLog, consoleError, reason) {
  runningAutoIsf = runningAutoIsf === VOID ? false : runningAutoIsf;
  temp = temp === VOID ? 'absolute' : temp;
  bg = bg === VOID ? null : bg;
  tick = tick === VOID ? null : tick;
  eventualBG = eventualBG === VOID ? null : eventualBG;
  targetBG = targetBG === VOID ? null : targetBG;
  insulinReq = insulinReq === VOID ? null : insulinReq;
  carbsReq = carbsReq === VOID ? null : carbsReq;
  carbsReqWithin = carbsReqWithin === VOID ? null : carbsReqWithin;
  units = units === VOID ? null : units;
  deliverAt = deliverAt === VOID ? null : deliverAt;
  sensitivityRatio = sensitivityRatio === VOID ? null : sensitivityRatio;
  duration = duration === VOID ? null : duration;
  rate = rate === VOID ? null : rate;
  predBGs = predBGs === VOID ? null : predBGs;
  COB = COB === VOID ? null : COB;
  IOB = IOB === VOID ? null : IOB;
  variable_sens = variable_sens === VOID ? null : variable_sens;
  var tmp;
  if (consoleLog === VOID) {
    // Inline function 'kotlin.collections.mutableListOf' call
    tmp = ArrayList_init_$Create$();
  } else {
    tmp = consoleLog;
  }
  consoleLog = tmp;
  var tmp_0;
  if (consoleError === VOID) {
    // Inline function 'kotlin.collections.mutableListOf' call
    tmp_0 = ArrayList_init_$Create$();
  } else {
    tmp_0 = consoleError;
  }
  consoleError = tmp_0;
  reason = reason === VOID ? StringBuilder_init_$Create$() : reason;
  this.f7_1 = algorithm;
  this.g7_1 = runningAutoIsf;
  this.h7_1 = timestamp;
  this.i7_1 = temp;
  this.j7_1 = bg;
  this.k7_1 = tick;
  this.l7_1 = eventualBG;
  this.m7_1 = targetBG;
  this.n7_1 = insulinReq;
  this.o7_1 = carbsReq;
  this.p7_1 = carbsReqWithin;
  this.q7_1 = units;
  this.r7_1 = deliverAt;
  this.s7_1 = sensitivityRatio;
  this.t7_1 = duration;
  this.u7_1 = rate;
  this.v7_1 = predBGs;
  this.w7_1 = COB;
  this.x7_1 = IOB;
  this.y7_1 = variable_sens;
  this.z7_1 = consoleLog;
  this.a8_1 = consoleError;
  this.b8_1 = reason;
}
protoOf(RT).toString = function () {
  return 'RT(algorithm=' + this.f7_1.toString() + ', runningAutoIsf=' + this.g7_1 + ', timestamp=' + this.h7_1.toString() + ', temp=' + this.i7_1 + ', bg=' + this.j7_1 + ', tick=' + this.k7_1 + ', eventualBG=' + this.l7_1 + ', targetBG=' + this.m7_1 + ', insulinReq=' + this.n7_1 + ', carbsReq=' + this.o7_1 + ', carbsReqWithin=' + this.p7_1 + ', units=' + this.q7_1 + ', deliverAt=' + toString_0(this.r7_1) + ', sensitivityRatio=' + this.s7_1 + ', duration=' + this.t7_1 + ', rate=' + this.u7_1 + ', predBGs=' + toString_0(this.v7_1) + ', COB=' + this.w7_1 + ', IOB=' + this.x7_1 + ', variable_sens=' + this.y7_1 + ', consoleLog=' + toString(this.z7_1) + ', consoleError=' + toString(this.a8_1) + ', reason=' + this.b8_1.toString() + ')';
};
protoOf(RT).hashCode = function () {
  var result = this.f7_1.hashCode();
  result = imul(result, 31) + getBooleanHashCode(this.g7_1) | 0;
  result = imul(result, 31) + this.h7_1.hashCode() | 0;
  result = imul(result, 31) + getStringHashCode(this.i7_1) | 0;
  result = imul(result, 31) + (this.j7_1 == null ? 0 : getNumberHashCode(this.j7_1)) | 0;
  result = imul(result, 31) + (this.k7_1 == null ? 0 : getStringHashCode(this.k7_1)) | 0;
  result = imul(result, 31) + (this.l7_1 == null ? 0 : getNumberHashCode(this.l7_1)) | 0;
  result = imul(result, 31) + (this.m7_1 == null ? 0 : getNumberHashCode(this.m7_1)) | 0;
  result = imul(result, 31) + (this.n7_1 == null ? 0 : getNumberHashCode(this.n7_1)) | 0;
  result = imul(result, 31) + (this.o7_1 == null ? 0 : this.o7_1) | 0;
  result = imul(result, 31) + (this.p7_1 == null ? 0 : this.p7_1) | 0;
  result = imul(result, 31) + (this.q7_1 == null ? 0 : getNumberHashCode(this.q7_1)) | 0;
  result = imul(result, 31) + (this.r7_1 == null ? 0 : this.r7_1.hashCode()) | 0;
  result = imul(result, 31) + (this.s7_1 == null ? 0 : getNumberHashCode(this.s7_1)) | 0;
  result = imul(result, 31) + (this.t7_1 == null ? 0 : this.t7_1) | 0;
  result = imul(result, 31) + (this.u7_1 == null ? 0 : getNumberHashCode(this.u7_1)) | 0;
  result = imul(result, 31) + (this.v7_1 == null ? 0 : this.v7_1.hashCode()) | 0;
  result = imul(result, 31) + (this.w7_1 == null ? 0 : getNumberHashCode(this.w7_1)) | 0;
  result = imul(result, 31) + (this.x7_1 == null ? 0 : getNumberHashCode(this.x7_1)) | 0;
  result = imul(result, 31) + (this.y7_1 == null ? 0 : getNumberHashCode(this.y7_1)) | 0;
  result = imul(result, 31) + hashCode(this.z7_1) | 0;
  result = imul(result, 31) + hashCode(this.a8_1) | 0;
  result = imul(result, 31) + hashCode(this.b8_1) | 0;
  return result;
};
protoOf(RT).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof RT))
    return false;
  var tmp0_other_with_cast = other instanceof RT ? other : THROW_CCE();
  if (!this.f7_1.equals(tmp0_other_with_cast.f7_1))
    return false;
  if (!(this.g7_1 === tmp0_other_with_cast.g7_1))
    return false;
  if (!this.h7_1.equals(tmp0_other_with_cast.h7_1))
    return false;
  if (!(this.i7_1 === tmp0_other_with_cast.i7_1))
    return false;
  if (!equals(this.j7_1, tmp0_other_with_cast.j7_1))
    return false;
  if (!(this.k7_1 == tmp0_other_with_cast.k7_1))
    return false;
  if (!equals(this.l7_1, tmp0_other_with_cast.l7_1))
    return false;
  if (!equals(this.m7_1, tmp0_other_with_cast.m7_1))
    return false;
  if (!equals(this.n7_1, tmp0_other_with_cast.n7_1))
    return false;
  if (!(this.o7_1 == tmp0_other_with_cast.o7_1))
    return false;
  if (!(this.p7_1 == tmp0_other_with_cast.p7_1))
    return false;
  if (!equals(this.q7_1, tmp0_other_with_cast.q7_1))
    return false;
  if (!equals(this.r7_1, tmp0_other_with_cast.r7_1))
    return false;
  if (!equals(this.s7_1, tmp0_other_with_cast.s7_1))
    return false;
  if (!(this.t7_1 == tmp0_other_with_cast.t7_1))
    return false;
  if (!equals(this.u7_1, tmp0_other_with_cast.u7_1))
    return false;
  if (!equals(this.v7_1, tmp0_other_with_cast.v7_1))
    return false;
  if (!equals(this.w7_1, tmp0_other_with_cast.w7_1))
    return false;
  if (!equals(this.x7_1, tmp0_other_with_cast.x7_1))
    return false;
  if (!equals(this.y7_1, tmp0_other_with_cast.y7_1))
    return false;
  if (!equals(this.z7_1, tmp0_other_with_cast.z7_1))
    return false;
  if (!equals(this.a8_1, tmp0_other_with_cast.a8_1))
    return false;
  if (!equals(this.b8_1, tmp0_other_with_cast.b8_1))
    return false;
  return true;
};
function ProfileUtil(outUnits) {
  this.b7_1 = outUnits;
}
protoOf(ProfileUtil).c7 = function (value) {
  var tmp;
  if (this.b7_1 === 'mmol/L') {
    tmp = formatFixed_0(value / 18.018, 1, 2);
  } else {
    tmp = numberToInt(jsRound_0(value, 0)).toString();
  }
  return tmp;
};
var BooleanKey_ActivityMonitorStepsActive_instance;
var BooleanKey_ActivityMonitorStepsInactive_instance;
var BooleanKey_entriesInitialized;
function BooleanKey_initEntries() {
  if (BooleanKey_entriesInitialized)
    return Unit_instance;
  BooleanKey_entriesInitialized = true;
  BooleanKey_ActivityMonitorStepsActive_instance = new BooleanKey('ActivityMonitorStepsActive', 0);
  BooleanKey_ActivityMonitorStepsInactive_instance = new BooleanKey('ActivityMonitorStepsInactive', 1);
}
function BooleanKey(name, ordinal) {
  Enum.call(this, name, ordinal);
}
var DoubleKey_ActivityMonitorRatio_instance;
var DoubleKey_entriesInitialized;
function DoubleKey_initEntries() {
  if (DoubleKey_entriesInitialized)
    return Unit_instance;
  DoubleKey_entriesInitialized = true;
  DoubleKey_ActivityMonitorRatio_instance = new DoubleKey('ActivityMonitorRatio', 0);
}
function DoubleKey(name, ordinal) {
  Enum.call(this, name, ordinal);
}
function BooleanKey_ActivityMonitorStepsActive_getInstance() {
  BooleanKey_initEntries();
  return BooleanKey_ActivityMonitorStepsActive_instance;
}
function BooleanKey_ActivityMonitorStepsInactive_getInstance() {
  BooleanKey_initEntries();
  return BooleanKey_ActivityMonitorStepsInactive_instance;
}
function DoubleKey_ActivityMonitorRatio_getInstance() {
  DoubleKey_initEntries();
  return DoubleKey_ActivityMonitorRatio_instance;
}
function CalcEnginePreferences(activityMonitorRatio, stepActivityDetected, stepInactivityDetected) {
  this.pk_1 = activityMonitorRatio;
  this.qk_1 = stepActivityDetected;
  this.rk_1 = stepInactivityDetected;
}
protoOf(CalcEnginePreferences).l8 = function (key) {
  var tmp;
  switch (key.w_1) {
    case 0:
      tmp = this.qk_1;
      break;
    case 1:
      tmp = this.rk_1;
      break;
    default:
      noWhenBranchMatchedException();
      break;
  }
  return tmp;
};
protoOf(CalcEnginePreferences).k8 = function (key) {
  var tmp;
  if (key.w_1 === 0) {
    tmp = this.pk_1;
  } else {
    noWhenBranchMatchedException();
  }
  return tmp;
};
function computeAutoIsfOverlay(input) {
  return AutoIsfEngine_instance.n6(input);
}
function computeDetermineBasal(input) {
  return computeDetermineBasalAutoIsf(input);
}
function calculateIob(input) {
  return IobEngine_instance.mi(input);
}
function calculateIobArray(input) {
  return IobEngine_instance.ni(input);
}
//region block: init
AutoIsfEngine_instance = new AutoIsfEngine();
IobEngine_instance = new IobEngine();
//endregion
//region block: exports
export {
  DetermineBasalProfileInput as DetermineBasalProfileInput,
  DetermineBasalGlucoseStatusInput as DetermineBasalGlucoseStatusInput,
  DetermineBasalCurrentTempInput as DetermineBasalCurrentTempInput,
  DetermineBasalIobZeroTempInput as DetermineBasalIobZeroTempInput,
  DetermineBasalIobValueInput as DetermineBasalIobValueInput,
  DetermineBasalMealDataInput as DetermineBasalMealDataInput,
  DetermineBasalAutosensInput as DetermineBasalAutosensInput,
  DetermineBasalPredictions as DetermineBasalPredictions,
  DetermineBasalResult as DetermineBasalResult,
  DetermineBasalInput as DetermineBasalInput,
  BasalProfileEntry as BasalProfileEntry,
  IobProfile as IobProfile,
  IobBolus as IobBolus,
  IobTempBasal as IobTempBasal,
  IobExtendedBolus as IobExtendedBolus,
  IobAutosens as IobAutosens,
  IobResult as IobResult,
  IobInput as IobInput,
  IobArrayInput as IobArrayInput,
  AutoIsfProfileInput as AutoIsfProfileInput,
  AutoIsfGlucoseStatusInput as AutoIsfGlucoseStatusInput,
  AutoIsfMealDataInput as AutoIsfMealDataInput,
  AutoIsfOverlayInput as AutoIsfOverlayInput,
  AutoIsfOverlayResult as AutoIsfOverlayResult,
  computeAutoIsfOverlay as computeAutoIsfOverlay,
  computeDetermineBasal as computeDetermineBasal,
  calculateIob as calculateIob,
  calculateIobArray as calculateIobArray,
};
//endregion

//# sourceMappingURL=aaps-calc-engine.mjs.map
