import { z } from 'zod';

const CONTROL_CHARS_REGEX = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizePlainText(input: string, maxLength = 500): string {
  return input
    .replace(CONTROL_CHARS_REGEX, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function sanitizeCityQuery(input: string): string {
  return sanitizePlainText(input, 80).replace(/[^\p{L}\p{N}\s,.-]/gu, '');
}

export const geoLocationSchema = z.object({
  id: z.number().int().positive().optional(),
  name: z.string().min(1).max(120).transform((s) => sanitizePlainText(s, 120)),
  admin1: z
    .string()
    .max(120)
    .optional()
    .transform((s) => (s ? sanitizePlainText(s, 120) : undefined)),
  country: z.string().min(1).max(120).transform((s) => sanitizePlainText(s, 120)),
  countryCode: z.string().max(10).optional(),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  timezone: z.string().max(80).optional(),
  source: z.enum(['geocoding', 'geolocation', 'preset']).default('preset'),
});

export const familyProfileSchema = z.object({
  householdName: z
    .string()
    .min(1)
    .max(80)
    .transform((s) => sanitizePlainText(s, 80)),
  membersCount: z.number().int().min(1).max(25),
  childrenCount: z.number().int().min(0).max(15),
  adultsCount: z.number().int().min(0).max(15),
  elderlyCount: z.number().int().min(0).max(15),
  hasRespiratorySensitivity: z.boolean(),
  activityLevel: z.enum(['sedentary', 'moderate', 'high', 'outdoor_athlete']),
  commuteType: z.enum([
    'walking',
    'cycling',
    'two_wheeler',
    'public_transit',
    'carpool',
    'private_car',
    'ev',
    'remote',
  ]),
  workStyle: z.enum(['wfh', 'hybrid', 'office_school']),
  budgetTier: z.enum(['zero_cost', 'low_budget', 'moderate_budget']),
  preferredIndoorActivities: z
    .array(z.string().max(80).transform((s) => sanitizePlainText(s, 80)))
    .max(10),
  preferredOutdoorActivities: z
    .array(z.string().max(80).transform((s) => sanitizePlainText(s, 80)))
    .max(10),
  preferredScale: z.enum(['US_AQI', 'CPCB_NAQI']),
});

export const aiChatRequestSchema = z.object({
  message: z
    .string()
    .min(2, 'Please enter a question at least 2 characters long.')
    .max(1200, 'Question exceeds maximum length of 1200 characters.')
    .transform((s) => sanitizePlainText(s, 1200)),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(4000).transform((s) => sanitizePlainText(s, 4000)),
      })
    )
    .max(12)
    .default([]),
  location: geoLocationSchema,
  familyProfile: familyProfileSchema,
});

export const coordinatesQuerySchema = z.object({
  lat: z.coerce.number().finite().min(-90).max(90),
  lon: z.coerce.number().finite().min(-180).max(180),
  name: z.string().max(120).optional(),
  country: z.string().max(120).optional(),
  admin1: z.string().max(120).optional(),
  timezone: z.string().max(80).optional(),
  demo: z.enum(['true', 'false']).optional(),
});

export const geocodeQuerySchema = z.object({
  q: z
    .string()
    .min(2, 'Search query must be at least 2 characters.')
    .max(80)
    .transform((s) => sanitizeCityQuery(s)),
});

export const communityActionSchema = z.object({
  householdName: z
    .string()
    .min(2)
    .max(60)
    .transform((s) => sanitizePlainText(s, 60)),
  actionType: z
    .string()
    .min(4)
    .max(140)
    .transform((s) => sanitizePlainText(s, 140)),
  category: z.enum(['transport', 'household_energy', 'zero_burning', 'awareness']),
  estimatedCo2KgMin: z.number().min(0).max(500),
  estimatedCo2KgMax: z.number().min(0).max(500),
  note: z
    .string()
    .max(200)
    .optional()
    .transform((s) => (s ? sanitizePlainText(s, 200) : '')),
});
