import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

function parsePositiveInt(val: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(val ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: parsePositiveInt(process.env.PORT, 3001),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  geminiApiKey: (process.env.GEMINI_API_KEY ?? '').trim(),
  geminiModel: (process.env.GEMINI_MODEL ?? 'gemini-2.5-flash').trim(),
  aiTimeoutMs: parsePositiveInt(process.env.AI_TIMEOUT_MS, 18000),
  openMeteoAqUrl:
    process.env.OPEN_METEO_AQ_URL ?? 'https://air-quality-api.open-meteo.com/v1/air-quality',
  openMeteoWeatherUrl:
    process.env.OPEN_METEO_WEATHER_URL ?? 'https://api.open-meteo.com/v1/forecast',
  openMeteoGeocodingUrl:
    process.env.OPEN_METEO_GEOCODING_URL ?? 'https://geocoding-api.open-meteo.com/v1/search',
  envCacheTtlSeconds: parsePositiveInt(process.env.ENV_CACHE_TTL_SECONDS, 600),
  rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60000),
  rateLimitMaxRequests: parsePositiveInt(process.env.RATE_LIMIT_MAX_REQUESTS, 90),
  aiRateLimitMaxRequests: parsePositiveInt(process.env.AI_RATE_LIMIT_MAX_REQUESTS, 20),
  supabaseUrl: (process.env.SUPABASE_URL ?? '').trim(),
  supabaseAnonKey: (process.env.SUPABASE_ANON_KEY ?? '').trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim(),
} as const;

export function hasGeminiCredentials(): boolean {
  return env.geminiApiKey.length > 10;
}

export function hasSupabaseConfig(): boolean {
  return env.supabaseUrl.startsWith('https://') && env.supabaseAnonKey.length > 10;
}
