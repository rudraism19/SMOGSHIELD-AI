import {
  classifyCpcbNaqi,
  classifyUsAqi,
  computeUsAqiFromPollutants,
  type DailyForecastPoint,
  type EnvironmentalSnapshot,
  type GeoLocation,
  type HourlyForecastPoint,
  type PollutantConcentrations,
} from '@smogshield/shared';

interface DemoBaseline {
  pm25: number;
  pm10: number;
  no2: number;
  so2: number;
  co: number;
  o3: number;
  tempC: number;
  humidity: number;
  windKmh: number;
}

const CITY_BASELINES: Array<{ match: RegExp; baseline: DemoBaseline }> = [
  {
    match: /delhi|noida|gurgaon|gurugram|ghaziabad/i,
    baseline: { pm25: 178, pm10: 295, no2: 68, so2: 18, co: 1850, o3: 42, tempC: 12.5, humidity: 78, windKmh: 4.8 },
  },
  {
    match: /lahore|karachi/i,
    baseline: { pm25: 192, pm10: 310, no2: 64, so2: 20, co: 1900, o3: 38, tempC: 13.0, humidity: 81, windKmh: 4.2 },
  },
  {
    match: /kolkata|patna|lucknow|kanpur/i,
    baseline: { pm25: 132, pm10: 215, no2: 52, so2: 14, co: 1350, o3: 48, tempC: 16.0, humidity: 74, windKmh: 6.1 },
  },
  {
    match: /london|paris|berlin/i,
    baseline: { pm25: 19, pm10: 32, no2: 34, so2: 5, co: 420, o3: 56, tempC: 6.5, humidity: 80, windKmh: 15.4 },
  },
  {
    match: /los angeles|san francisco|new york/i,
    baseline: { pm25: 28, pm10: 46, no2: 41, so2: 6, co: 510, o3: 64, tempC: 15.2, humidity: 58, windKmh: 11.2 },
  },
];

const DEFAULT_DEMO_BASELINE: DemoBaseline = {
  pm25: 76,
  pm10: 128,
  no2: 44,
  so2: 11,
  co: 920,
  o3: 49,
  tempC: 11.8,
  humidity: 72,
  windKmh: 6.8,
};

function getBaseline(location: GeoLocation): DemoBaseline {
  const found = CITY_BASELINES.find((entry) => entry.match.test(location.name));
  return found ? found.baseline : DEFAULT_DEMO_BASELINE;
}

export function buildDemoEnvironmentalSnapshot(
  location: GeoLocation,
  reason: string
): EnvironmentalSnapshot {
  const base = getBaseline(location);
  const now = new Date();
  const readingTime = now.toISOString();

  const pollutants: PollutantConcentrations = {
    pm25: base.pm25,
    pm10: base.pm10,
    no2: base.no2,
    so2: base.so2,
    co: base.co,
    o3: base.o3,
  };

  const usCalc = computeUsAqiFromPollutants(pollutants);
  const usAqiInfo = classifyUsAqi(
    usCalc.value,
    usCalc.dominantPollutant,
    'SmogShield Demo Dataset (US EPA scale)'
  );
  const cpcbAqiInfo = classifyCpcbNaqi(pollutants);

  // Realistic diurnal curve: lower PM2.5 in afternoon (13:00-16:00), higher overnight/early morning
  const hourly24h: HourlyForecastPoint[] = Array.from({ length: 24 }, (_, idx) => {
    const dt = new Date(now.getTime() + idx * 3600_000);
    const hour = dt.getHours();
    const afternoonDrop = hour >= 12 && hour <= 16 ? 0.68 : hour >= 20 || hour <= 7 ? 1.18 : 0.96;
    const pm25 = Math.round(base.pm25 * afternoonDrop * 10) / 10;
    const pm10 = Math.round(base.pm10 * afternoonDrop * 10) / 10;
    const no2 = Math.round(base.no2 * (hour >= 8 && hour <= 10 ? 1.25 : afternoonDrop) * 10) / 10;
    const o3 = Math.round(base.o3 * (hour >= 12 && hour <= 16 ? 1.35 : 0.85) * 10) / 10;
    const hPollutants: PollutantConcentrations = { pm25, pm10, no2, so2: base.so2, co: base.co, o3 };
    const usHour = computeUsAqiFromPollutants(hPollutants);
    const cpcbHour = classifyCpcbNaqi(hPollutants);

    return {
      timestamp: dt.toISOString(),
      hourLabel: `${String(hour).padStart(2, '0')}:00`,
      usAqi: usHour.value,
      cpcbAqi: cpcbHour.value,
      pm25,
      pm10,
      no2,
      o3,
      temperatureC: Math.round((base.tempC + (hour >= 12 && hour <= 16 ? 5 : -2)) * 10) / 10,
      windSpeedKmh: Math.round((base.windKmh + (hour >= 12 && hour <= 16 ? 4.2 : -1.1)) * 10) / 10,
      humidityPercent: Math.min(96, Math.max(35, Math.round(base.humidity + (hour >= 12 && hour <= 16 ? -14 : 6)))),
    };
  });

  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const dailyTrend: DailyForecastPoint[] = Array.from({ length: 7 }, (_, dayIdx) => {
    const dt = new Date(now.getTime() + dayIdx * 86400_000);
    const factor = [1.0, 1.06, 0.94, 0.88, 0.97, 1.09, 0.91][dayIdx] ?? 1;
    const pm25Mean = Math.round(base.pm25 * factor * 10) / 10;
    const pm25Min = Math.round(pm25Mean * 0.68 * 10) / 10;
    const pm25Max = Math.round(pm25Mean * 1.28 * 10) / 10;
    const pm10Mean = Math.round(base.pm10 * factor * 10) / 10;
    const maxPol: PollutantConcentrations = { pm25: pm25Max, pm10: pm10Mean * 1.2, no2: base.no2, so2: base.so2, co: base.co, o3: base.o3 };

    return {
      date: dt.toISOString().slice(0, 10),
      dayLabel: dayIdx === 0 ? 'Today' : dayNames[dt.getDay()] ?? `Day ${dayIdx + 1}`,
      pm25Min,
      pm25Mean,
      pm25Max,
      pm10Mean,
      usAqiMax: computeUsAqiFromPollutants(maxPol).value,
      cpcbAqiMax: classifyCpcbNaqi(maxPol).value,
      windSpeedMeanKmh: Math.round((base.windKmh + (dayIdx % 3) * 1.8) * 10) / 10,
      tempMinC: Math.round((base.tempC - 4) * 10) / 10,
      tempMaxC: Math.round((base.tempC + 6) * 10) / 10,
    };
  });

  const inversionRisk =
    base.windKmh < 8 && base.humidity >= 70
      ? 'high'
      : base.windKmh < 12
        ? 'moderate'
        : 'low';

  return {
    location,
    fetchedAt: now.toISOString(),
    readingTime,
    isDemoData: true,
    demoReason: reason,
    isStale: false,
    dataSources: ['SmogShield Offline Demo Dataset (Clearly Labeled Fallback)'],
    units: {
      pm25: 'µg/m³',
      pm10: 'µg/m³',
      no2: 'µg/m³',
      so2: 'µg/m³',
      co: 'µg/m³',
      o3: 'µg/m³',
      temperature: '°C',
      wind: 'km/h',
    },
    current: {
      pollutants,
      openMeteoUsAqi: usAqiInfo.value,
      openMeteoEuropeanAqi: null,
      usAqiInfo,
      cpcbAqiInfo,
      weather: {
        temperatureC: base.tempC,
        apparentTemperatureC: Math.round((base.tempC - 1.2) * 10) / 10,
        humidityPercent: base.humidity,
        windSpeedKmh: base.windKmh,
        windDirectionDeg: 310,
        surfacePressureHpa: 1017,
        weatherCode: 45,
        weatherLabel: 'Haze / Fog (Demo)',
        inversionRisk,
        inversionNote:
          inversionRisk === 'high'
            ? 'Low wind (< 8 km/h) and elevated winter humidity trap emissions near ground level.'
            : 'Moderate atmospheric dispersion expected.',
      },
    },
    hourly24h,
    dailyTrend,
  };
}
