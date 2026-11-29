import { SAFETY_DISCLAIMER, WHO_GUIDELINES_2021 } from './constants.js';
import { getActiveAqiInfo } from './aqiScales.js';
import type {
  AlertPreferences,
  DeterministicAdvisory,
  EnvironmentalSnapshot,
  FamilyProfile,
  HourlyForecastPoint,
  RoutineItem,
  SmartAlert,
} from './types.js';

function getHourlyValue(point: HourlyForecastPoint, scale: 'US_AQI' | 'CPCB_NAQI'): number | null {
  return scale === 'CPCB_NAQI' ? point.cpcbAqi : point.usAqi;
}

export function findBestOutdoorWindow(
  hourly: HourlyForecastPoint[],
  scale: 'US_AQI' | 'CPCB_NAQI'
): { windowLabel: string; minAqi: number | null; avgPm25: number | null } {
  // Prefer daylight hours (08:00 to 18:00) where inversion normally lifts
  const valid = hourly.filter((h) => getHourlyValue(h, scale) !== null);
  if (valid.length === 0) {
    return {
      windowLabel: '13:00–16:00 (estimated afternoon mixing window; live hourly forecast unavailable)',
      minAqi: null,
      avgPm25: null,
    };
  }

  let bestIdx = 0;
  let bestScore = Number.POSITIVE_INFINITY;

  for (let i = 0; i < valid.length; i++) {
    const cur = valid[i]!;
    const next = valid[i + 1] ?? cur;
    const val1 = getHourlyValue(cur, scale) ?? 999;
    const val2 = getHourlyValue(next, scale) ?? val1;
    const hourNum = Number.parseInt(cur.hourLabel.slice(0, 2), 10);
    const nightPenalty = Number.isFinite(hourNum) && (hourNum < 7 || hourNum > 19) ? 18 : 0;
    const score = (val1 + val2) / 2 + nightPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }

  const start = valid[bestIdx]!;
  const end = valid[Math.min(valid.length - 1, bestIdx + 2)]!;
  const aqiVal = getHourlyValue(start, scale);
  const pmVals = [start.pm25, valid[bestIdx + 1]?.pm25, end.pm25].filter(
    (v): v is number => v !== null && v !== undefined
  );
  const avgPm25 =
    pmVals.length > 0 ? Math.round(pmVals.reduce((a, b) => a + b, 0) / pmVals.length) : null;

  return {
    windowLabel: `${start.hourLabel}–${end.hourLabel}`,
    minAqi: aqiVal,
    avgPm25,
  };
}

function getBudgetAlternative(
  budgetTier: FamilyProfile['budgetTier'],
  zeroCost: string,
  lowBudget: string,
  moderateBudget: string
): string {
  if (budgetTier === 'zero_cost') return zeroCost;
  if (budgetTier === 'low_budget') return `${lowBudget} (Zero-cost fallback: ${zeroCost})`;
  return `${moderateBudget} (Low-cost option: ${lowBudget})`;
}

export function generateDeterministicAdvisory(
  snapshot: EnvironmentalSnapshot,
  profile: FamilyProfile
): DeterministicAdvisory {
  const activeAqi = getActiveAqiInfo(
    profile.preferredScale,
    snapshot.current.usAqiInfo,
    snapshot.current.cpcbAqiInfo
  );
  const tier = activeAqi.tier;
  const pm25 = snapshot.current.pollutants.pm25;
  const whoExceedanceMultiple =
    pm25 !== null ? Math.round((pm25 / WHO_GUIDELINES_2021.pm25_24h) * 10) / 10 : null;

  const bestWindow = findBestOutdoorWindow(snapshot.hourly24h, profile.preferredScale);
  const inversionHigh = snapshot.current.weather.inversionRisk === 'high';
  const sensitiveHousehold =
    profile.childrenCount > 0 || profile.elderlyCount > 0 || profile.hasRespiratorySensitivity;

  let headline = 'Standard clean-air vigilance — maintain healthy indoor ventilation.';
  if (tier === 0) {
    headline = 'Live AQI reading unavailable — apply precautionary ventilation checks.';
  } else if (tier === 2) {
    headline = 'Moderate pollution — sensitive members should pace intense outdoor exertion.';
  } else if (tier === 3) {
    headline = 'Elevated smog risk — shift prolonged outdoor activity to lower-AQI afternoon hours.';
  } else if (tier === 4) {
    headline = 'Unhealthy / Poor air — keep children and elderly indoors and use N95/FFP2 protection in transit.';
  } else if (tier === 5) {
    headline = 'Very Poor / Alert conditions — avoid outdoor exercise, seal gaps, and run indoor filtration.';
  } else if (tier === 6) {
    headline = 'Severe / Hazardous smog — strict indoor sheltering for children and elderly; essential travel only with N95/FFP2.';
  }

  // Children guidance
  let childrenGuidance =
    'Normal outdoor play is safe; favor parks set back from busy arterial roads.';
  if (profile.childrenCount === 0) {
    childrenGuidance =
      'No children listed in profile. General guidance: minors breathe faster per kg body weight and should avoid roadside play when AQI exceeds 100.';
  } else if (tier >= 4) {
    childrenGuidance = `Keep ${profile.childrenCount} child(ren) indoors for sports and play today (Tier ${tier}/6). Replace outdoor recess with indoor active games or stretching.`;
  } else if (tier === 3) {
    childrenGuidance = `Limit vigorous outdoor play for your ${profile.childrenCount} child(ren) to short sessions during ${bestWindow.windowLabel} away from traffic.`;
  }

  // Elderly guidance
  let elderlyGuidance =
    'Regular outdoor walks are safe; stay hydrated and dress warmly for winter mornings.';
  if (profile.elderlyCount === 0) {
    elderlyGuidance =
      'No elderly members listed. Note: adults 65+ face elevated cardiovascular and respiratory strain during cold morning thermal inversions.';
  } else if (tier >= 4 || (tier >= 3 && inversionHigh)) {
    elderlyGuidance = `Cancel early-morning outdoor walks for your ${profile.elderlyCount} elderly family member(s). ${
      inversionHigh
        ? 'Cool stagnant wind conditions are trapping pollutants near ground level. '
        : ''
    }Use gentle indoor hallway walking or chair mobility exercises instead.`;
  } else if (tier === 3) {
    elderlyGuidance = `Shift walks for elderly members away from dawn/dusk rush hours into ${bestWindow.windowLabel} at a relaxed pace.`;
  }

  // Commute guidance
  let commuteGuidance =
    'Your current commute mode aligns well with low-emission urban travel.';
  if (profile.commuteType === 'cycling' || profile.commuteType === 'walking') {
    if (tier >= 4) {
      commuteGuidance = `Avoid strenuous ${profile.commuteType} today — deep breathing increases inhaled PM2.5 dose 2–4x. Switch temporarily to enclosed metro/bus or wear a tight-fitting N95/FFP2 mask for essential short walks.`;
    } else if (tier === 3) {
      commuteGuidance = `Use side streets away from diesel/bus corridors for ${profile.commuteType}, reduce pace, and travel during ${bestWindow.windowLabel} where possible.`;
    }
  } else if (profile.commuteType === 'two_wheeler') {
    commuteGuidance =
      tier >= 3
        ? 'Two-wheeler commuters sit directly in tailpipe plumes. Wear a well-sealed N95/FFP2 mask under your helmet and switch to metro/carpool on Poor/Severe days.'
        : 'Maintain steady speeds to cut fuel emissions and keep a fitted N95 mask in your storage box for congested intersections.';
  } else if (profile.commuteType === 'private_car') {
    commuteGuidance =
      tier >= 3
        ? 'Set vehicle AC to RECIRCULATE mode (with clean cabin filter) in heavy traffic, and consolidate errands or switch to carpool/metro to cut local NO2 and PM10.'
        : 'Consider carpooling or metro rail 2+ days/week to lower neighborhood NOx and PM emissions.';
  } else if (profile.commuteType === 'public_transit' || profile.commuteType === 'carpool') {
    commuteGuidance =
      tier >= 4
        ? 'Enclosed metro/electric bus transit keeps emission per passenger low; wear an N95/FFP2 mask during outdoor station walks and platform waits.'
        : 'Great low-emission choice. Time station walks away from peak roadside idling when feasible.';
  } else if (profile.commuteType === 'remote') {
    commuteGuidance =
      'Remote work avoids peak-hour commuting emissions and road-corridor PM exposure; batch essential errands into a single afternoon trip.';
  }

  // Ventilation guidance
  const indoorVentilationGuidance =
    tier >= 4 || (pm25 !== null && pm25 > 55)
      ? `Keep exterior windows closed during dawn, evening, and traffic peaks. Only crack windows briefly (10–15 min) during ${bestWindow.windowLabel} if indoor CO2/cooking odors build up, and run exhaust/filtration.`
      : tier === 3
        ? `Cross-ventilate for 20–30 minutes during ${bestWindow.windowLabel} while closing roadside windows during morning/evening rush hours.`
        : 'Outdoor air is currently favorable for 30–45 minutes of cross-ventilation away from busy streets.';

  // Mask guidance
  const maskGuidance =
    tier >= 5
      ? 'Mandatory well-fitted N95 / KN95 / FFP2 respirator (nose-bridge sealed, no cloth/surgical substitutes) for any outdoor time.'
      : tier === 4 || (tier === 3 && sensitiveHousehold)
        ? 'Wear a fitted N95 / FFP2 respirator during roadside commutes, school drop-offs, and outdoor errands. Cloth masks do not block PM2.5.'
        : 'Masks generally not required outdoors unless standing in dense traffic queues or sensitive to dust.';

  const dailyActions = [
    tier >= 4
      ? `Shift outdoor plans indoors; if stepping out is essential, target ${bestWindow.windowLabel}.`
      : `Use ${bestWindow.windowLabel} as your primary fresh-air & outdoor window.`,
    pm25 !== null && pm25 > 35
      ? 'Run kitchen exhaust while cooking and avoid incense, candles, or mosquito coils indoors.'
      : 'Maintain clean indoor habits: exhaust while frying and damp-dust floors instead of dry sweeping.',
    profile.commuteType === 'private_car' || profile.commuteType === 'two_wheeler'
      ? 'Replace solo peak-hour drives with carpooling, metro/bus, or batched errands.'
      : 'Keep cabin/indoor filters clean and turn off vehicle engines when parked > 30 seconds.',
  ];

  const routine: RoutineItem[] = [
    {
      id: 'routine-morning',
      slot: 'morning',
      slotTitle: 'Morning Routine & Ventilation Check',
      whatToDo:
        tier >= 3 || inversionHigh
          ? 'Keep bedroom and living-room windows sealed during cold morning inversion hours; do indoor mobility warm-ups instead of dawn walks.'
          : 'Open opposite windows for 20 minutes of gentle morning cross-ventilation before traffic builds.',
      whyToDoIt: inversionHigh
        ? 'Cold night air and light winds trap overnight vehicle and heating emissions near breathing height until sunlight warms the surface.'
        : 'Morning dilution before rush hour refreshes indoor oxygen and lowers indoor CO2 buildup.',
      whenToDoIt: '06:30 – 09:00 local time',
      expectedBenefit:
        tier >= 3
          ? 'Avoids the highest diurnal PM2.5 and NO2 concentration spike of the winter morning.'
          : 'Refreshes indoor air while outdoor particulate burden remains manageable.',
      affordableAlternative: getBudgetAlternative(
        profile.budgetTier,
        'Use rolled damp towels or draft stoppers under exterior doors to block morning smog seepage.',
        'Apply $5–$10 foam weatherstripping tape around leaky bedroom window frames.',
        'Run a right-sized HEPA air purifier on Medium in the occupied bedroom.'
      ),
      safetyLevel: tier >= 4 ? 'critical' : tier === 3 ? 'caution' : 'standard',
      evidenceLevel: 'who_cpcb_guideline',
    },
    {
      id: 'routine-travel',
      slot: 'travel',
      slotTitle: 'Commute & School/Office Travel',
      whatToDo: commuteGuidance,
      whyToDoIt:
        'Road corridors carry 2–5x higher ultrafine particulate and NO2 levels than neighborhood interiors, and vehicle idling amplifies winter smog.',
      whenToDoIt:
        profile.workStyle === 'wfh'
          ? `Batch errands near ${bestWindow.windowLabel}`
          : '08:30 – 10:30 & 17:30 – 19:30 transit windows',
      expectedBenefit:
        'Cuts personal inhaled pollutant dose during transit while reducing tailpipe emissions.',
      affordableAlternative: getBudgetAlternative(
        profile.budgetTier,
        'Choose side-street walking routes 1–2 blocks off main roads and switch off engines at red lights > 30s.',
        'Keep reusable N95/FFP2 respirators in school/work bags and share carpools with 2 neighbors.',
        'Use metro/EV transit plus a clean cabin HEPA filter set to recirculation mode.'
      ),
      safetyLevel: tier >= 4 ? 'critical' : tier === 3 ? 'caution' : 'standard',
      evidenceLevel: 'strong_evidence',
    },
    {
      id: 'routine-outdoor',
      slot: 'outdoor_window',
      slotTitle: 'Outdoor Activity & Family Play Window',
      whatToDo:
        tier >= 4
          ? 'Cancel strenuous outdoor sports and children’s park play; pivot to active indoor games, stretching, or indoor community spaces.'
          : `Schedule outdoor movement, dog walks, or brief children’s play inside ${bestWindow.windowLabel} (forecast AQI ~${bestWindow.minAqi ?? 'lowest of day'}).`,
      whyToDoIt:
        'Mid-afternoon solar heating increases boundary-layer mixing height, dispersing trapped winter particulates more effectively than dawn or dusk.',
      whenToDoIt: bestWindow.windowLabel,
      expectedBenefit:
        tier >= 4
          ? 'Prevents deep lung deposition of fine PM2.5 during elevated minute ventilation.'
          : 'Minimizes cumulative particulate intake by choosing the cleanest forecast hours.',
      affordableAlternative: getBudgetAlternative(
        profile.budgetTier,
        'Use hallway step-ups, bodyweight circuits, or indoor family board games on Poor/Severe days.',
        'Wear a well-fitted N95/FFP2 mask for brief non-strenuous outdoor errands during afternoon hours.',
        'Use a HEPA-filtered room for indoor treadmill/yoga sessions during winter smog peaks.'
      ),
      safetyLevel: tier >= 4 ? 'critical' : tier === 3 ? 'caution' : 'standard',
      evidenceLevel: 'who_cpcb_guideline',
    },
    {
      id: 'routine-indoor',
      slot: 'indoor_work',
      slotTitle: 'Indoor Work, Study & Air Hygiene',
      whatToDo:
        'Wet-mop hard floors and damp-wipe desks rather than dry sweeping; check pre-filters and keep kitchen exhaust running during cooking.',
      whyToDoIt:
        'Dry brooms and vacuuming without HEPA exhaust resuspend settled dust and heavy PM10 back into breathing zones, while frying adds high indoor PM2.5.',
      whenToDoIt: '11:00 – 16:00 (and during all meal prep)',
      expectedBenefit:
        'Prevents indoor PM2.5/PM10 spikes that often exceed outdoor smog levels during winter lock-in.',
      affordableAlternative: getBudgetAlternative(
        profile.budgetTier,
        'Damp microfiber cloth wiping + opening kitchen back window briefly while boiling/simmering with lids on.',
        'Assemble a $35–$55 DIY Corsi-Rosenthal box fan + MERV-13 filter cube for the main study/living room.',
        'Maintain true-HEPA purifier at 4+ Air Changes per Hour (ACH) and schedule monthly pre-filter vacuuming.'
      ),
      safetyLevel: tier >= 4 ? 'caution' : 'standard',
      evidenceLevel: 'strong_evidence',
    },
    {
      id: 'routine-evening',
      slot: 'evening',
      slotTitle: 'Evening Inversion & Combustion Control',
      whatToDo:
        'Close exterior doors/windows before sunset cooling traps smoke; skip indoor incense, candles, and ensure zero yard/leaf burning.',
      whyToDoIt:
        'After sunset, surface cooling rapidly lowers the atmospheric mixing layer, causing cooking, traffic, and biomass smoke to accumulate sharply.',
      whenToDoIt: '17:30 – 21:00 local time',
      expectedBenefit:
        'Blocks evening smog intrusion and eliminates avoidable indoor combustion toxins.',
      affordableAlternative: getBudgetAlternative(
        profile.budgetTier,
        'Replace incense/scented candles with simmering citrus peel or cinnamon water on an electric/covered burner.',
        'Bag fallen leaves for municipal composting instead of burning and seal balcony door thresholds.',
        'Use electric induction cooking + vented range hood during dinner prep.'
      ),
      safetyLevel: tier >= 3 ? 'caution' : 'standard',
      evidenceLevel: 'strong_evidence',
    },
    {
      id: 'routine-night',
      slot: 'night',
      slotTitle: 'Night-Time Sleep Protection',
      whatToDo:
        tier >= 3
          ? 'Sleep in an interior bedroom with closed windows, clean pre-filtered air, and keep rescue inhalers/hydration accessible for sensitive family members.'
          : 'Keep bedroom dust minimal with washed bedding and comfortable warm layering (19–20°C) instead of unvented fuel heaters.',
      whyToDoIt:
        'Overnight nocturnal inversions typically create the highest stagnant PM2.5 levels between midnight and 07:00 while families spend 7–8 continuous hours indoors.',
      whenToDoIt: '21:30 – 06:30 local time',
      expectedBenefit:
        'Reduces overnight cumulative PM2.5 exposure by 40–70% in sealed + filtered bedrooms.',
      affordableAlternative: getBudgetAlternative(
        profile.budgetTier,
        'Keep bedroom door shut, wash pillowcases weekly, and block under-door gaps with a rolled towel.',
        'Run a quiet low-speed DIY MERV-13 box fan filter 1 hour before bedtime.',
        'Run a dedicated true-HEPA bedroom unit on Sleep/Quiet mode all night.'
      ),
      safetyLevel: tier >= 4 ? 'critical' : 'standard',
      evidenceLevel: 'practical_guidance',
    },
  ];

  return {
    overallTier: tier,
    scaleUsed: profile.preferredScale,
    aqiValue: activeAqi.value,
    headline,
    whoExceedanceMultiple,
    safestOutdoorWindow: `${bestWindow.windowLabel}${bestWindow.minAqi !== null ? ` (est. AQI ~${bestWindow.minAqi})` : ''}`,
    childrenGuidance,
    elderlyGuidance,
    commuteGuidance,
    indoorVentilationGuidance,
    maskGuidance,
    dailyActions,
    routine,
    disclaimer: SAFETY_DISCLAIMER,
  };
}

export function evaluateSmartAlerts(
  snapshot: EnvironmentalSnapshot,
  prefs: AlertPreferences
): SmartAlert[] {
  if (!prefs.enabled) return [];

  const activeAqi = getActiveAqiInfo(
    prefs.scale,
    snapshot.current.usAqiInfo,
    snapshot.current.cpcbAqiInfo
  );

  // Strict requirement: never generate alerts from stale or missing readings.
  if (snapshot.isStale || !snapshot.readingTime || activeAqi.value === null) {
    return [];
  }

  const alerts: SmartAlert[] = [];
  const nowIso = snapshot.fetchedAt;
  const currentVal = activeAqi.value;
  const scaleName = prefs.scale === 'CPCB_NAQI' ? 'CPCB NAQI' : 'US AQI';

  if (prefs.notifySevere && (currentVal >= 201 || currentVal >= prefs.aqiThreshold)) {
    const isCritical = currentVal >= 301;
    alerts.push({
      id: `alert-severe-${snapshot.location.name}-${currentVal}`,
      type: 'severe_pollution',
      severity: isCritical ? 'critical' : 'warning',
      title: isCritical
        ? `Severe Air Alert in ${snapshot.location.name} (${scaleName} ${currentVal})`
        : `High Smog Threshold Exceeded (${scaleName} ${currentVal})`,
      message: `${activeAqi.category}: ${activeAqi.healthAdvisory}`,
      triggerDetail: `Observed ${scaleName} ${currentVal} exceeds your configured threshold (${prefs.aqiThreshold}).`,
      actionHint: 'Move children and elderly indoors, close exterior gaps, and wear N95/FFP2 masks outside.',
      createdAt: nowIso,
      validReadingTime: snapshot.readingTime,
    });
  }

  // Check next 6 hours for deterioration or upcoming spike
  const next6h = snapshot.hourly24h.slice(0, 6);
  const next6Vals = next6h
    .map((pt) => ({
      hourLabel: pt.hourLabel,
      val: prefs.scale === 'CPCB_NAQI' ? pt.cpcbAqi : pt.usAqi,
    }))
    .filter((item): item is { hourLabel: string; val: number } => item.val !== null);

  if (next6Vals.length > 0) {
    let peak = next6Vals[0]!;
    for (const item of next6Vals) {
      if (item.val > peak.val) peak = item;
    }

    if (prefs.notifyDeteriorating && peak.val - currentVal >= 35) {
      alerts.push({
        id: `alert-deteriorating-${peak.hourLabel}`,
        type: 'deteriorating_aqi',
        severity: peak.val >= 201 ? 'critical' : 'warning',
        title: `Deteriorating Air Forecast (+${peak.val - currentVal} ${scaleName} expected)`,
        message: `Forecast shows pollution rising toward ${peak.val} (${scaleName}) around ${peak.hourLabel}.`,
        triggerDetail: `Projected rise from ${currentVal} to ${peak.val} within the next 6 hours.`,
        actionHint: 'Finish outdoor errands and close cross-ventilation windows before the spike hits.',
        createdAt: nowIso,
        validReadingTime: snapshot.readingTime,
      });
    } else if (
      prefs.notifyUpcomingSpike &&
      currentVal < prefs.aqiThreshold &&
      peak.val >= prefs.aqiThreshold
    ) {
      alerts.push({
        id: `alert-spike-${peak.hourLabel}`,
        type: 'upcoming_spike',
        severity: 'warning',
        title: `Upcoming Threshold Crossing at ${peak.hourLabel}`,
        message: `${scaleName} is forecast to reach ${peak.val} around ${peak.hourLabel}, crossing your ${prefs.aqiThreshold} limit.`,
        triggerDetail: `Hourly forecast predicts exceedance at ${peak.hourLabel}.`,
        actionHint: 'Pre-plan afternoon commutes or outdoor activities earlier than the spike window.',
        createdAt: nowIso,
        validReadingTime: snapshot.readingTime,
      });
    }
  }

  if (prefs.notifyDailyActions && currentVal > 100) {
    const bestWindow = findBestOutdoorWindow(snapshot.hourly24h, prefs.scale);
    alerts.push({
      id: `alert-daily-window-${snapshot.location.name}`,
      type: 'daily_action',
      severity: 'info',
      title: 'Optimal Low-Smog Activity Window Identified',
      message: `Best predicted outdoor window today is ${bestWindow.windowLabel}. Avoid dawn and late-evening inversion peaks.`,
      triggerDetail: `Calculated from today’s 24h ${scaleName} forecast curve.`,
      actionHint: 'Schedule essential walks, transit, or brief ventilation inside this window.',
      createdAt: nowIso,
      validReadingTime: snapshot.readingTime,
    });
  }

  const pm25 = snapshot.current.pollutants.pm25;
  if (prefs.notifyIndoorReminders && pm25 !== null && pm25 > 35) {
    alerts.push({
      id: `alert-indoor-pm25-${Math.round(pm25)}`,
      type: 'indoor_reminder',
      severity: 'info',
      title: 'Indoor Air Protection Reminder',
      message: `Outdoor PM2.5 is ${pm25.toFixed(1)} µg/m³ (${(pm25 / WHO_GUIDELINES_2021.pm25_24h).toFixed(1)}x WHO 24h guideline).`,
      triggerDetail: `PM2.5 > 35 µg/m³ elevates indoor infiltration during winter evenings.`,
      actionHint: 'Run kitchen exhaust while cooking, wet-mop instead of sweeping, and skip incense or candles.',
      createdAt: nowIso,
      validReadingTime: snapshot.readingTime,
    });
  }

  return alerts;
}
