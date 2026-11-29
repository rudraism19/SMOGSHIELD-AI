import type { AqiBadgeVariant, AqiCategoryInfo, AqiScale, PollutantConcentrations } from './types.js';

interface Breakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

function interpolateIndex(conc: number, breakpoints: Breakpoint[]): number | null {
  if (!Number.isFinite(conc) || conc < 0) return null;
  for (const bp of breakpoints) {
    if (conc >= bp.cLow && conc <= bp.cHigh) {
      return Math.round(((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (conc - bp.cLow) + bp.iLow);
    }
  }
  const last = breakpoints[breakpoints.length - 1];
  if (last && conc > last.cHigh) {
    const slope = (last.iHigh - last.iLow) / Math.max(1, last.cHigh - last.cLow);
    return Math.min(500, Math.round(last.iHigh + slope * (conc - last.cHigh)));
  }
  return null;
}

// US EPA 2024 updated PM2.5 breakpoints (µg/m³)
const US_PM25_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 9.0, iLow: 0, iHigh: 50 },
  { cLow: 9.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
  { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
  { cLow: 55.5, cHigh: 125.4, iLow: 151, iHigh: 200 },
  { cLow: 125.5, cHigh: 225.4, iLow: 201, iHigh: 300 },
  { cLow: 225.5, cHigh: 325.4, iLow: 301, iHigh: 500 },
];

const US_PM10_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 54, iLow: 0, iHigh: 50 },
  { cLow: 55, cHigh: 154, iLow: 51, iHigh: 100 },
  { cLow: 155, cHigh: 254, iLow: 101, iHigh: 150 },
  { cLow: 255, cHigh: 354, iLow: 151, iHigh: 200 },
  { cLow: 355, cHigh: 424, iLow: 201, iHigh: 300 },
  { cLow: 425, cHigh: 604, iLow: 301, iHigh: 500 },
];

// Indian CPCB National Air Quality Index (NAQI) breakpoints (µg/m³ except CO in mg/m³)
const CPCB_PM25_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
  { cLow: 30.01, cHigh: 60, iLow: 51, iHigh: 100 },
  { cLow: 60.01, cHigh: 90, iLow: 101, iHigh: 200 },
  { cLow: 90.01, cHigh: 120, iLow: 201, iHigh: 300 },
  { cLow: 120.01, cHigh: 250, iLow: 301, iHigh: 400 },
  { cLow: 250.01, cHigh: 380, iLow: 401, iHigh: 500 },
];

const CPCB_PM10_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50.01, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100.01, cHigh: 250, iLow: 101, iHigh: 200 },
  { cLow: 250.01, cHigh: 350, iLow: 201, iHigh: 300 },
  { cLow: 350.01, cHigh: 430, iLow: 301, iHigh: 400 },
  { cLow: 430.01, cHigh: 510, iLow: 401, iHigh: 500 },
];

const CPCB_NO2_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
  { cLow: 40.01, cHigh: 80, iLow: 51, iHigh: 100 },
  { cLow: 80.01, cHigh: 180, iLow: 101, iHigh: 200 },
  { cLow: 180.01, cHigh: 280, iLow: 201, iHigh: 300 },
  { cLow: 280.01, cHigh: 400, iLow: 301, iHigh: 400 },
  { cLow: 400.01, cHigh: 520, iLow: 401, iHigh: 500 },
];

const CPCB_SO2_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
  { cLow: 40.01, cHigh: 80, iLow: 51, iHigh: 100 },
  { cLow: 80.01, cHigh: 380, iLow: 101, iHigh: 200 },
  { cLow: 380.01, cHigh: 800, iLow: 201, iHigh: 300 },
  { cLow: 800.01, cHigh: 1600, iLow: 301, iHigh: 400 },
  { cLow: 1600.01, cHigh: 2400, iLow: 401, iHigh: 500 },
];

const CPCB_O3_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
  { cLow: 50.01, cHigh: 100, iLow: 51, iHigh: 100 },
  { cLow: 100.01, cHigh: 168, iLow: 101, iHigh: 200 },
  { cLow: 168.01, cHigh: 208, iLow: 201, iHigh: 300 },
  { cLow: 208.01, cHigh: 748, iLow: 301, iHigh: 400 },
  { cLow: 748.01, cHigh: 950, iLow: 401, iHigh: 500 },
];

const CPCB_CO_MG_BP: Breakpoint[] = [
  { cLow: 0, cHigh: 1.0, iLow: 0, iHigh: 50 },
  { cLow: 1.01, cHigh: 2.0, iLow: 51, iHigh: 100 },
  { cLow: 2.01, cHigh: 10.0, iLow: 101, iHigh: 200 },
  { cLow: 10.01, cHigh: 17.0, iLow: 201, iHigh: 300 },
  { cLow: 17.01, cHigh: 34.0, iLow: 301, iHigh: 400 },
  { cLow: 34.01, cHigh: 50.0, iLow: 401, iHigh: 500 },
];

export function computeUsAqiFromPollutants(pollutants: PollutantConcentrations): {
  value: number | null;
  dominantPollutant: string | null;
} {
  const candidates: Array<{ name: string; val: number | null }> = [
    { name: 'PM2.5', val: pollutants.pm25 !== null ? interpolateIndex(pollutants.pm25, US_PM25_BP) : null },
    { name: 'PM10', val: pollutants.pm10 !== null ? interpolateIndex(pollutants.pm10, US_PM10_BP) : null },
  ];

  let best: { name: string; val: number } | null = null;
  for (const c of candidates) {
    if (c.val !== null && (!best || c.val > best.val)) {
      best = { name: c.name, val: c.val };
    }
  }
  return { value: best ? best.val : null, dominantPollutant: best ? best.name : null };
}

export function computeCpcbNaqiFromPollutants(pollutants: PollutantConcentrations): {
  value: number | null;
  dominantPollutant: string | null;
  availableCount: number;
  hasParticulate: boolean;
} {
  const subIndices: Array<{ name: string; val: number | null; particulate: boolean }> = [
    { name: 'PM2.5', val: pollutants.pm25 !== null ? interpolateIndex(pollutants.pm25, CPCB_PM25_BP) : null, particulate: true },
    { name: 'PM10', val: pollutants.pm10 !== null ? interpolateIndex(pollutants.pm10, CPCB_PM10_BP) : null, particulate: true },
    { name: 'NO2', val: pollutants.no2 !== null ? interpolateIndex(pollutants.no2, CPCB_NO2_BP) : null, particulate: false },
    { name: 'SO2', val: pollutants.so2 !== null ? interpolateIndex(pollutants.so2, CPCB_SO2_BP) : null, particulate: false },
    { name: 'O3', val: pollutants.o3 !== null ? interpolateIndex(pollutants.o3, CPCB_O3_BP) : null, particulate: false },
    {
      name: 'CO',
      val: pollutants.co !== null ? interpolateIndex(pollutants.co / 1000, CPCB_CO_MG_BP) : null,
      particulate: false,
    },
  ];

  const valid = subIndices.filter((item): item is { name: string; val: number; particulate: boolean } => item.val !== null);
  const hasParticulate = valid.some((item) => item.particulate);

  if (valid.length === 0) {
    return { value: null, dominantPollutant: null, availableCount: 0, hasParticulate: false };
  }

  let best = valid[0]!;
  for (const item of valid) {
    if (item.val > best.val) best = item;
  }

  return {
    value: best.val,
    dominantPollutant: best.name,
    availableCount: valid.length,
    hasParticulate,
  };
}

export function classifyUsAqi(
  value: number | null,
  dominantPollutant: string | null,
  sourceNote = 'Open-Meteo US AQI'
): AqiCategoryInfo {
  if (value === null || !Number.isFinite(value)) {
    return {
      scale: 'US_AQI',
      scaleLabel: 'US EPA AQI (0–500)',
      value: null,
      category: 'Unavailable',
      tier: 0,
      severityLabel: 'Reading unavailable',
      badgeVariant: 'moderate',
      dominantPollutant,
      sourceNote,
      healthAdvisory: 'Air quality reading is currently unavailable from the data source.',
    };
  }

  let category = 'Good';
  let tier: 1 | 2 | 3 | 4 | 5 | 6 = 1;
  let badgeVariant: AqiBadgeVariant = 'good';
  let healthAdvisory = 'Air quality is satisfactory; normal outdoor activity is safe for most families.';

  if (value <= 50) {
    category = 'Good';
    tier = 1;
    badgeVariant = 'good';
  } else if (value <= 100) {
    category = 'Moderate';
    tier = 2;
    badgeVariant = 'moderate';
    healthAdvisory = 'Acceptable air quality; unusually sensitive individuals should monitor symptoms during prolonged outdoor exertion.';
  } else if (value <= 150) {
    category = 'Unhealthy for Sensitive Groups';
    tier = 3;
    badgeVariant = 'sensitive';
    healthAdvisory = 'Children, elderly adults, and people with respiratory sensitivity should reduce prolonged or heavy outdoor exertion.';
  } else if (value <= 200) {
    category = 'Unhealthy';
    tier = 4;
    badgeVariant = 'unhealthy';
    healthAdvisory = 'Everyone should limit prolonged outdoor exertion; sensitive groups should shift activities indoors and wear well-fitted N95/FFP2 masks outside.';
  } else if (value <= 300) {
    category = 'Very Unhealthy';
    tier = 5;
    badgeVariant = 'very_unhealthy';
    healthAdvisory = 'Health alert: avoid vigorous outdoor activity, seal leaky windows, run HEPA filtration indoors, and use N95/FFP2 respirators for essential travel.';
  } else {
    category = 'Hazardous';
    tier = 6;
    badgeVariant = 'hazardous';
    healthAdvisory = 'Emergency air conditions: keep children and elderly indoors with filtered air; cancel outdoor exercise and wear sealed N95/FFP2 masks if going outside is unavoidable.';
  }

  return {
    scale: 'US_AQI',
    scaleLabel: 'US EPA AQI (0–500)',
    value: Math.round(value),
    category,
    tier,
    severityLabel: `Tier ${tier} of 6 — ${category}`,
    badgeVariant,
    dominantPollutant,
    sourceNote,
    healthAdvisory,
  };
}

export function classifyCpcbNaqi(
  pollutants: PollutantConcentrations
): AqiCategoryInfo {
  const { value, dominantPollutant, availableCount, hasParticulate } =
    computeCpcbNaqiFromPollutants(pollutants);

  const partialSuffix =
    availableCount < 3 || !hasParticulate ? ' (indicative partial pollutant set)' : '';
  const sourceNote = `CPCB NAQI computed from Open-Meteo pollutant readings${partialSuffix}`;

  if (value === null) {
    return {
      scale: 'CPCB_NAQI',
      scaleLabel: 'Indian CPCB NAQI (0–500)',
      value: null,
      category: 'Unavailable',
      tier: 0,
      severityLabel: 'Reading unavailable',
      badgeVariant: 'moderate',
      dominantPollutant: null,
      sourceNote,
      healthAdvisory: 'Insufficient pollutant readings to compute CPCB NAQI.',
    };
  }

  let category = 'Good';
  let tier: 1 | 2 | 3 | 4 | 5 | 6 = 1;
  let badgeVariant: AqiBadgeVariant = 'good';
  let healthAdvisory = 'Minimal health impact. Suitable for normal outdoor routines.';

  if (value <= 50) {
    category = 'Good';
    tier = 1;
    badgeVariant = 'good';
  } else if (value <= 100) {
    category = 'Satisfactory';
    tier = 2;
    badgeVariant = 'moderate';
    healthAdvisory = 'Minor breathing discomfort possible for highly sensitive people; normal activities generally fine.';
  } else if (value <= 200) {
    category = 'Moderately Polluted';
    tier = 3;
    badgeVariant = 'sensitive';
    healthAdvisory = 'Breathing discomfort possible for children, elderly adults, and asthma/heart-sensitive individuals during exertion.';
  } else if (value <= 300) {
    category = 'Poor';
    tier = 4;
    badgeVariant = 'unhealthy';
    healthAdvisory = 'Prolonged exposure causes breathing discomfort to most people; move children’s play indoors and wear N95/FFP2 masks during traffic commutes.';
  } else if (value <= 400) {
    category = 'Very Poor';
    tier = 5;
    badgeVariant = 'very_unhealthy';
    healthAdvisory = 'Respiratory irritation risk on prolonged exposure; avoid morning smog walks, seal indoor spaces during peak hours, and run indoor air filtration.';
  } else {
    category = 'Severe';
    tier = 6;
    badgeVariant = 'hazardous';
    healthAdvisory = 'Affects healthy people and seriously impacts sensitive groups; stay indoors as much as possible, cancel outdoor exercise, and use N95/FFP2 protection outside.';
  }

  return {
    scale: 'CPCB_NAQI',
    scaleLabel: 'Indian CPCB NAQI (0–500)',
    value,
    category,
    tier,
    severityLabel: `Tier ${tier} of 6 — ${category}`,
    badgeVariant,
    dominantPollutant,
    sourceNote,
    healthAdvisory,
  };
}

export function getActiveAqiInfo(
  scale: AqiScale,
  usAqiInfo: AqiCategoryInfo,
  cpcbAqiInfo: AqiCategoryInfo
): AqiCategoryInfo {
  return scale === 'CPCB_NAQI' ? cpcbAqiInfo : usAqiInfo;
}
