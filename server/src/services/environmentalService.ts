import {
  classifyCpcbNaqi,
  classifyUsAqi,
  computeUsAqiFromPollutants,
  PRESET_LOCATIONS,
  type DailyForecastPoint,
  type EnvironmentalSnapshot,
  type GeoLocation,
  type HourlyForecastPoint,
  type PollutantConcentrations,
  type WeatherCurrent,
} from '@smogshield/shared';
import { env } from '../config/env.js';
import { TtlCache } from '../utils/cache.js';
import { logger } from '../utils/logger.js';
import { buildDemoEnvironmentalSnapshot } from './demoDataset.js';

interface OpenMeteoGeocodingResponse {
  results?: Array<{
    id: number;
    name: string;
    latitude: number;
    longitude: number;
    country?: string;
    country_code?: string;
    admin1?: string;
    timezone?: string;
  }>;
}

interface OpenMeteoAirQualityResponse {
  timezone?: string;
  current?: {
    time?: string;
    pm10?: number | null;
    pm2_5?: number | null;
    carbon_monoxide?: number | null;
    nitrogen_dioxide?: number | null;
    sulphur_dioxide?: number | null;
    ozone?: number | null;
    us_aqi?: number | null;
    european_aqi?: number | null;
  };
  hourly?: {
    time?: string[];
    pm10?: Array<number | null>;
    pm2_5?: Array<number | null>;
    carbon_monoxide?: Array<number | null>;
    nitrogen_dioxide?: Array<number | null>;
    sulphur_dioxide?: Array<number | null>;
    ozone?: Array<number | null>;
    us_aqi?: Array<number | null>;
    european_aqi?: Array<number | null>;
  };
}

interface OpenMeteoWeatherResponse {
  current?: {
    time?: string;
    temperature_2m?: number | null;
    relative_humidity_2m?: number | null;
    apparent_temperature?: number | null;
    weather_code?: number | null;
    surface_pressure?: number | null;
    wind_speed_10m?: number | null;
    wind_direction_10m?: number | null;
  };
  hourly?: {
    time?: string[];
    temperature_2m?: Array<number | null>;
    relative_humidity_2m?: Array<number | null>;
    wind_speed_10m?: Array<number | null>;
  };
  daily?: {
    time?: string[];
    temperature_2m_max?: Array<number | null>;
    temperature_2m_min?: Array<number | null>;
    wind_speed_10m_max?: Array<number | null>;
  };
}

const geocodeCache = new TtlCache<{ results: GeoLocation[]; isDemoData: boolean }>(900, 150);
const snapshotCache = new TtlCache<EnvironmentalSnapshot>(env.envCacheTtlSeconds, 120);

function roundTo(val: number | null | undefined, digits = 1): number | null {
  if (val === null || val === undefined || !Number.isFinite(val)) return null;
  const factor = 10 ** digits;
  return Math.round(val * factor) / factor;
}

function describeWeatherCode(code: number | null): string {
  if (code === null) return 'Conditions unavailable';
  if (code === 0) return 'Clear sky';
  if (code <= 3) return 'Partly cloudy';
  if (code === 45 || code === 48) return 'Fog / Winter haze';
  if (code >= 51 && code <= 67) return 'Light rain / Drizzle';
  if (code >= 71 && code <= 77) return 'Snow / Sleet';
  if (code >= 80 && code <= 82) return 'Rain showers';
  if (code >= 95) return 'Thunderstorm';
  return 'Overcast / Mist';
}

function assessInversionRisk(
  windSpeedKmh: number | null,
  humidityPercent: number | null,
  temperatureC: number | null
): { risk: WeatherCurrent['inversionRisk']; note: string } {
  if (windSpeedKmh === null) {
    return {
      risk: 'unknown',
      note: 'Wind speed unavailable to evaluate surface inversion dispersion.',
    };
  }
  if (windSpeedKmh < 8 && ((humidityPercent ?? 0) >= 68 || (temperatureC ?? 20) <= 16)) {
    return {
      risk: 'high',
      note: 'Light wind (< 8 km/h) with cool/humid air slows dispersion and favors ground-level winter smog accumulation.',
    };
  }
  if (windSpeedKmh < 14) {
    return {
      risk: 'moderate',
      note: 'Moderate breeze provides partial mixing; traffic corridors and dusk hours may still trap particulates.',
    };
  }
  return {
    risk: 'low',
    note: 'Brisk surface winds (>= 14 km/h) aid horizontal dispersion of outdoor pollutants.',
  };
}

function isTimestampStale(readingTimeIso: string | null, maxAgeHours = 3): boolean {
  if (!readingTimeIso) return true;
  const parsed = Date.parse(readingTimeIso);
  if (!Number.isFinite(parsed)) return true;
  const ageMs = Date.now() - parsed;
  // Open-Meteo timestamps can be local ISO without offset; tolerate +-18h timezone variance unless clearly > 36h old
  return ageMs > maxAgeHours * 3600_000 * 12;
}

export async function searchLocations(
  query: string,
  fetchFn: typeof fetch = fetch
): Promise<{ results: GeoLocation[]; isDemoData: boolean }> {
  const normalized = query.trim().toLowerCase();
  const cached = geocodeCache.get(normalized);
  if (cached) return cached;

  try {
    const url = new URL(env.openMeteoGeocodingUrl);
    url.searchParams.set('name', query);
    url.searchParams.set('count', '8');
    url.searchParams.set('language', 'en');
    url.searchParams.set('format', 'json');

    const res = await fetchFn(url.toString(), {
      signal: AbortSignal.timeout(7000),
      headers: { Accept: 'application/json' },
    });

    if (!res.ok) {
      throw new Error(`Geocoding HTTP ${res.status}`);
    }

    const data = (await res.json()) as OpenMeteoGeocodingResponse;
    const results: GeoLocation[] = (data.results ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      admin1: item.admin1,
      country: item.country ?? 'Unknown',
      countryCode: item.country_code,
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone,
      source: 'geocoding',
    }));

    const payload = { results, isDemoData: false };
    geocodeCache.set(normalized, payload);
    return payload;
  } catch (err) {
    logger.warn('Open-Meteo geocoding failed; returning matching preset cities', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    const fallback = PRESET_LOCATIONS.filter(
      (city) =>
        city.name.toLowerCase().includes(normalized) ||
        city.country.toLowerCase().includes(normalized) ||
        (city.admin1?.toLowerCase().includes(normalized) ?? false)
    );
    return {
      results: fallback.length > 0 ? fallback : PRESET_LOCATIONS,
      isDemoData: true,
    };
  }
}

export async function getEnvironmentalSnapshot(
  location: GeoLocation,
  options: { forceDemo?: boolean; skipCache?: boolean; fetchFn?: typeof fetch } = {}
): Promise<EnvironmentalSnapshot> {
  const fetchFn = options.fetchFn ?? fetch;

  if (options.forceDemo) {
    return buildDemoEnvironmentalSnapshot(
      location,
      'Demo mode selected by user or test configuration.'
    );
  }

  const cacheKey = `${location.latitude.toFixed(2)},${location.longitude.toFixed(2)}`;
  if (!options.skipCache) {
    const cached = snapshotCache.get(cacheKey);
    if (cached) {
      return {
        ...cached,
        location,
      };
    }
  }

  try {
    const aqUrl = new URL(env.openMeteoAqUrl);
    aqUrl.searchParams.set('latitude', String(location.latitude));
    aqUrl.searchParams.set('longitude', String(location.longitude));
    aqUrl.searchParams.set(
      'current',
      'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi'
    );
    aqUrl.searchParams.set(
      'hourly',
      'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,us_aqi,european_aqi'
    );
    aqUrl.searchParams.set('timezone', 'auto');
    aqUrl.searchParams.set('forecast_days', '7');

    const weatherUrl = new URL(env.openMeteoWeatherUrl);
    weatherUrl.searchParams.set('latitude', String(location.latitude));
    weatherUrl.searchParams.set('longitude', String(location.longitude));
    weatherUrl.searchParams.set(
      'current',
      'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m'
    );
    weatherUrl.searchParams.set(
      'hourly',
      'temperature_2m,relative_humidity_2m,wind_speed_10m'
    );
    weatherUrl.searchParams.set(
      'daily',
      'temperature_2m_max,temperature_2m_min,wind_speed_10m_max'
    );
    weatherUrl.searchParams.set('timezone', 'auto');
    weatherUrl.searchParams.set('forecast_days', '7');

    const [aqRes, weatherRes] = await Promise.all([
      fetchFn(aqUrl.toString(), { signal: AbortSignal.timeout(8500) }),
      fetchFn(weatherUrl.toString(), { signal: AbortSignal.timeout(8500) }),
    ]);

    if (!aqRes.ok) {
      throw new Error(`Open-Meteo Air Quality HTTP ${aqRes.status}`);
    }

    const aqData = (await aqRes.json()) as OpenMeteoAirQualityResponse;
    const weatherData: OpenMeteoWeatherResponse = weatherRes.ok
      ? ((await weatherRes.json()) as OpenMeteoWeatherResponse)
      : {};

    const curAq = aqData.current ?? {};
    const pollutants: PollutantConcentrations = {
      pm25: roundTo(curAq.pm2_5, 1),
      pm10: roundTo(curAq.pm10, 1),
      no2: roundTo(curAq.nitrogen_dioxide, 1),
      so2: roundTo(curAq.sulphur_dioxide, 1),
      co: roundTo(curAq.carbon_monoxide, 0),
      o3: roundTo(curAq.ozone, 1),
    };

    const hasAnyPollutant = Object.values(pollutants).some((v) => v !== null);
    if (!hasAnyPollutant && curAq.us_aqi == null) {
      throw new Error('Open-Meteo returned empty air quality payload');
    }

    const computedUs = computeUsAqiFromPollutants(pollutants);
    const openMeteoUsAqi = roundTo(curAq.us_aqi, 0);
    const usAqiValue = openMeteoUsAqi ?? computedUs.value;
    const usSourceNote =
      openMeteoUsAqi !== null
        ? 'Open-Meteo US EPA AQI'
        : 'US EPA AQI (2024 breakpoints computed from Open-Meteo pollutants)';

    const usAqiInfo = classifyUsAqi(usAqiValue, computedUs.dominantPollutant, usSourceNote);
    const cpcbAqiInfo = classifyCpcbNaqi(pollutants);

    const curW = weatherData.current ?? {};
    const windSpeedKmh = roundTo(curW.wind_speed_10m, 1);
    const humidityPercent = roundTo(curW.relative_humidity_2m, 0);
    const temperatureC = roundTo(curW.temperature_2m, 1);
    const weatherCode = roundTo(curW.weather_code, 0);
    const inversion = assessInversionRisk(windSpeedKmh, humidityPercent, temperatureC);

    const weather: WeatherCurrent = {
      temperatureC,
      apparentTemperatureC: roundTo(curW.apparent_temperature, 1),
      humidityPercent,
      windSpeedKmh,
      windDirectionDeg: roundTo(curW.wind_direction_10m, 0),
      surfacePressureHpa: roundTo(curW.surface_pressure, 0),
      weatherCode,
      weatherLabel: describeWeatherCode(weatherCode),
      inversionRisk: inversion.risk,
      inversionNote: inversion.note,
    };

    // Build hourly 24h starting near current hour
    const aqTimes = aqData.hourly?.time ?? [];
    const weatherTimeMap = new Map<string, number>();
    (weatherData.hourly?.time ?? []).forEach((t, i) => weatherTimeMap.set(t, i));

    const currentHourPrefix = (curAq.time ?? new Date().toISOString()).slice(0, 13);
    let startIdx = aqTimes.findIndex((t) => t.slice(0, 13) >= currentHourPrefix);
    if (startIdx < 0) startIdx = 0;

    const hourly24h: HourlyForecastPoint[] = [];
    for (let i = startIdx; i < Math.min(aqTimes.length, startIdx + 24); i++) {
      const ts = aqTimes[i]!;
      const hPol: PollutantConcentrations = {
        pm25: roundTo(aqData.hourly?.pm2_5?.[i], 1),
        pm10: roundTo(aqData.hourly?.pm10?.[i], 1),
        no2: roundTo(aqData.hourly?.nitrogen_dioxide?.[i], 1),
        so2: roundTo(aqData.hourly?.sulphur_dioxide?.[i], 1),
        co: roundTo(aqData.hourly?.carbon_monoxide?.[i], 0),
        o3: roundTo(aqData.hourly?.ozone?.[i], 1),
      };
      const wIdx = weatherTimeMap.get(ts);
      const usHour = roundTo(aqData.hourly?.us_aqi?.[i], 0) ?? computeUsAqiFromPollutants(hPol).value;
      const cpcbHour = classifyCpcbNaqi(hPol).value;

      hourly24h.push({
        timestamp: ts,
        hourLabel: ts.slice(11, 16) || `${String(i % 24).padStart(2, '0')}:00`,
        usAqi: usHour,
        cpcbAqi: cpcbHour,
        pm25: hPol.pm25,
        pm10: hPol.pm10,
        no2: hPol.no2,
        o3: hPol.o3,
        temperatureC:
          wIdx !== undefined ? roundTo(weatherData.hourly?.temperature_2m?.[wIdx], 1) : null,
        windSpeedKmh:
          wIdx !== undefined ? roundTo(weatherData.hourly?.wind_speed_10m?.[wIdx], 1) : null,
        humidityPercent:
          wIdx !== undefined ? roundTo(weatherData.hourly?.relative_humidity_2m?.[wIdx], 0) : null,
      });
    }

    // Aggregate daily trend across up to 7 forecast days
    const dailyGroups = new Map<
      string,
      { pm25: number[]; pm10: number[]; usAqi: number[]; cpcbAqi: number[] }
    >();

    for (let i = 0; i < aqTimes.length; i++) {
      const dateStr = aqTimes[i]?.slice(0, 10);
      if (!dateStr) continue;
      if (!dailyGroups.has(dateStr)) {
        dailyGroups.set(dateStr, { pm25: [], pm10: [], usAqi: [], cpcbAqi: [] });
      }
      const bucket = dailyGroups.get(dateStr)!;
      const pm25Val = aqData.hourly?.pm2_5?.[i];
      const pm10Val = aqData.hourly?.pm10?.[i];
      const usVal = aqData.hourly?.us_aqi?.[i];

      if (pm25Val !== null && pm25Val !== undefined && Number.isFinite(pm25Val)) {
        bucket.pm25.push(pm25Val);
      }
      if (pm10Val !== null && pm10Val !== undefined && Number.isFinite(pm10Val)) {
        bucket.pm10.push(pm10Val);
      }
      const dayPol: PollutantConcentrations = {
        pm25: pm25Val ?? null,
        pm10: pm10Val ?? null,
        no2: aqData.hourly?.nitrogen_dioxide?.[i] ?? null,
        so2: aqData.hourly?.sulphur_dioxide?.[i] ?? null,
        co: aqData.hourly?.carbon_monoxide?.[i] ?? null,
        o3: aqData.hourly?.ozone?.[i] ?? null,
      };
      const resolvedUs = usVal ?? computeUsAqiFromPollutants(dayPol).value;
      if (resolvedUs !== null && Number.isFinite(resolvedUs)) bucket.usAqi.push(resolvedUs);
      const resolvedCpcb = classifyCpcbNaqi(dayPol).value;
      if (resolvedCpcb !== null && Number.isFinite(resolvedCpcb)) bucket.cpcbAqi.push(resolvedCpcb);
    }

    const weatherDailyMap = new Map<
      string,
      { tempMin: number | null; tempMax: number | null; windMax: number | null }
    >();
    (weatherData.daily?.time ?? []).forEach((dateStr, idx) => {
      weatherDailyMap.set(dateStr, {
        tempMin: roundTo(weatherData.daily?.temperature_2m_min?.[idx], 1),
        tempMax: roundTo(weatherData.daily?.temperature_2m_max?.[idx], 1),
        windMax: roundTo(weatherData.daily?.wind_speed_10m_max?.[idx], 1),
      });
    });

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dailyTrend: DailyForecastPoint[] = [];
    let dayIndex = 0;
    for (const [dateStr, bucket] of dailyGroups.entries()) {
      if (bucket.pm25.length === 0 && bucket.usAqi.length === 0) continue;
      const wDaily = weatherDailyMap.get(dateStr);
      const parsedDate = new Date(`${dateStr}T12:00:00Z`);
      const avg = (arr: number[]) =>
        arr.length > 0 ? roundTo(arr.reduce((a, b) => a + b, 0) / arr.length, 1) : null;

      dailyTrend.push({
        date: dateStr,
        dayLabel: dayIndex === 0 ? 'Today' : dayNames[parsedDate.getUTCDay()] ?? dateStr.slice(5),
        pm25Min: bucket.pm25.length > 0 ? roundTo(Math.min(...bucket.pm25), 1) : null,
        pm25Mean: avg(bucket.pm25),
        pm25Max: bucket.pm25.length > 0 ? roundTo(Math.max(...bucket.pm25), 1) : null,
        pm10Mean: avg(bucket.pm10),
        usAqiMax: bucket.usAqi.length > 0 ? Math.round(Math.max(...bucket.usAqi)) : null,
        cpcbAqiMax: bucket.cpcbAqi.length > 0 ? Math.round(Math.max(...bucket.cpcbAqi)) : null,
        windSpeedMeanKmh: wDaily?.windMax ?? null,
        tempMinC: wDaily?.tempMin ?? null,
        tempMaxC: wDaily?.tempMax ?? null,
      });
      dayIndex += 1;
      if (dayIndex >= 7) break;
    }

    const readingTime = curAq.time ?? null;
    const snapshot: EnvironmentalSnapshot = {
      location: {
        ...location,
        timezone: aqData.timezone ?? location.timezone,
      },
      fetchedAt: new Date().toISOString(),
      readingTime,
      isDemoData: false,
      isStale: isTimestampStale(readingTime),
      dataSources: weatherRes.ok
        ? ['Open-Meteo Air Quality API (CAMS)', 'Open-Meteo Weather API']
        : ['Open-Meteo Air Quality API (CAMS)'],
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
        openMeteoUsAqi,
        openMeteoEuropeanAqi: roundTo(curAq.european_aqi, 0),
        usAqiInfo,
        cpcbAqiInfo,
        weather,
      },
      hourly24h,
      dailyTrend,
    };

    snapshotCache.set(cacheKey, snapshot);
    return snapshot;
  } catch (err) {
    logger.warn('Open-Meteo environmental fetch failed; activating labeled demo snapshot', {
      city: location.name,
      error: err instanceof Error ? err.message : 'unknown',
    });
    return buildDemoEnvironmentalSnapshot(
      location,
      'Live Open-Meteo environmental feed unavailable or timed out. Showing clearly labeled offline demo data.'
    );
  }
}

export function clearEnvironmentalCache(): void {
  snapshotCache.clear();
  geocodeCache.clear();
}

export function getEnvironmentalCacheStats(): { snapshots: number; geocodes: number } {
  return {
    snapshots: snapshotCache.size(),
    geocodes: geocodeCache.size(),
  };
}
