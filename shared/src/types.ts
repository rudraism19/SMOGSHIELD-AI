export type AqiScale = 'US_AQI' | 'CPCB_NAQI' | 'EUROPEAN_AQI';

export type AqiBadgeVariant =
  | 'good'
  | 'moderate'
  | 'sensitive'
  | 'unhealthy'
  | 'very_unhealthy'
  | 'hazardous';

export interface GeoLocation {
  id?: number;
  name: string;
  admin1?: string;
  country: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  source: 'geocoding' | 'geolocation' | 'preset';
}

export interface PollutantConcentrations {
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  co: number | null;
  o3: number | null;
}

export interface AqiCategoryInfo {
  scale: AqiScale;
  scaleLabel: string;
  value: number | null;
  category: string;
  tier: 1 | 2 | 3 | 4 | 5 | 6 | 0;
  severityLabel: string;
  badgeVariant: AqiBadgeVariant;
  dominantPollutant: string | null;
  sourceNote: string;
  healthAdvisory: string;
}

export interface WeatherCurrent {
  temperatureC: number | null;
  apparentTemperatureC: number | null;
  humidityPercent: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  surfacePressureHpa: number | null;
  weatherCode: number | null;
  weatherLabel: string;
  inversionRisk: 'low' | 'moderate' | 'high' | 'unknown';
  inversionNote: string;
}

export interface HourlyForecastPoint {
  timestamp: string;
  hourLabel: string;
  usAqi: number | null;
  cpcbAqi: number | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  o3: number | null;
  temperatureC: number | null;
  windSpeedKmh: number | null;
  humidityPercent: number | null;
}

export interface DailyForecastPoint {
  date: string;
  dayLabel: string;
  pm25Min: number | null;
  pm25Mean: number | null;
  pm25Max: number | null;
  pm10Mean: number | null;
  usAqiMax: number | null;
  cpcbAqiMax: number | null;
  windSpeedMeanKmh: number | null;
  tempMinC: number | null;
  tempMaxC: number | null;
}

export interface EnvironmentalSnapshot {
  location: GeoLocation;
  fetchedAt: string;
  readingTime: string | null;
  isDemoData: boolean;
  demoReason?: string;
  isStale: boolean;
  dataSources: string[];
  units: {
    pm25: 'µg/m³';
    pm10: 'µg/m³';
    no2: 'µg/m³';
    so2: 'µg/m³';
    co: 'µg/m³';
    o3: 'µg/m³';
    temperature: '°C';
    wind: 'km/h';
  };
  current: {
    pollutants: PollutantConcentrations;
    openMeteoUsAqi: number | null;
    openMeteoEuropeanAqi: number | null;
    usAqiInfo: AqiCategoryInfo;
    cpcbAqiInfo: AqiCategoryInfo;
    weather: WeatherCurrent;
  };
  hourly24h: HourlyForecastPoint[];
  dailyTrend: DailyForecastPoint[];
}

export type ActivityLevel = 'sedentary' | 'moderate' | 'high' | 'outdoor_athlete';
export type CommuteType =
  | 'walking'
  | 'cycling'
  | 'two_wheeler'
  | 'public_transit'
  | 'carpool'
  | 'private_car'
  | 'ev'
  | 'remote';
export type WorkStyle = 'wfh' | 'hybrid' | 'office_school';
export type BudgetTier = 'zero_cost' | 'low_budget' | 'moderate_budget';

export interface FamilyProfile {
  householdName: string;
  membersCount: number;
  childrenCount: number;
  adultsCount: number;
  elderlyCount: number;
  hasRespiratorySensitivity: boolean;
  activityLevel: ActivityLevel;
  commuteType: CommuteType;
  workStyle: WorkStyle;
  budgetTier: BudgetTier;
  preferredIndoorActivities: string[];
  preferredOutdoorActivities: string[];
  preferredScale: 'US_AQI' | 'CPCB_NAQI';
}

export type RoutineSlot =
  | 'morning'
  | 'travel'
  | 'outdoor_window'
  | 'indoor_work'
  | 'evening'
  | 'night';

export interface RoutineItem {
  id: string;
  slot: RoutineSlot;
  slotTitle: string;
  whatToDo: string;
  whyToDoIt: string;
  whenToDoIt: string;
  expectedBenefit: string;
  affordableAlternative: string;
  safetyLevel: 'standard' | 'caution' | 'critical';
  evidenceLevel: 'who_cpcb_guideline' | 'strong_evidence' | 'practical_guidance';
}

export interface DeterministicAdvisory {
  overallTier: 1 | 2 | 3 | 4 | 5 | 6 | 0;
  scaleUsed: 'US_AQI' | 'CPCB_NAQI';
  aqiValue: number | null;
  headline: string;
  whoExceedanceMultiple: number | null;
  safestOutdoorWindow: string;
  childrenGuidance: string;
  elderlyGuidance: string;
  commuteGuidance: string;
  indoorVentilationGuidance: string;
  maskGuidance: string;
  dailyActions: string[];
  routine: RoutineItem[];
  disclaimer: string;
}

export type AlertType =
  | 'severe_pollution'
  | 'deteriorating_aqi'
  | 'upcoming_spike'
  | 'daily_action'
  | 'indoor_reminder';

export interface SmartAlert {
  id: string;
  type: AlertType;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  triggerDetail: string;
  actionHint: string;
  createdAt: string;
  validReadingTime: string;
}

export interface AlertPreferences {
  enabled: boolean;
  aqiThreshold: number;
  scale: 'US_AQI' | 'CPCB_NAQI';
  notifySevere: boolean;
  notifyDeteriorating: boolean;
  notifyUpcomingSpike: boolean;
  notifyDailyActions: boolean;
  notifyIndoorReminders: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  browserNotifications: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  metadata?: {
    provider: string;
    model: string;
    isDemoMode: boolean;
    verifiedContextSummary: string;
    safetyOverrideApplied: boolean;
    disclaimer: string;
    usedFallback: boolean;
  };
}

export interface AIChatRequest {
  message: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  location: GeoLocation;
  familyProfile: FamilyProfile;
  snapshot?: EnvironmentalSnapshot;
}

export interface AIChatResponse {
  reply: string;
  provider: string;
  model: string;
  isDemoMode: boolean;
  usedFallback: boolean;
  safetyOverrideApplied: boolean;
  verifiedContext: {
    locationName: string;
    readingTime: string | null;
    isDemoData: boolean;
    usAqi: number | null;
    cpcbAqi: number | null;
    pm25: number | null;
    pm10: number | null;
    temperatureC: number | null;
    windSpeedKmh: number | null;
    overallTier: number;
  };
  disclaimer: string;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  description: string;
  category: 'transport' | 'household_energy' | 'zero_burning' | 'awareness';
  participantsCount: number;
  targetActions: number;
  completedActions: number;
  unitLabel: string;
  isDemoData: boolean;
}

export interface CommunityActionLog {
  id: string;
  householdName: string;
  actionType: string;
  category: 'transport' | 'household_energy' | 'zero_burning' | 'awareness';
  estimatedCo2KgRange: [number, number];
  note: string;
  createdAt: string;
  isDemoData: boolean;
}

export interface SustainableAlternative {
  id: string;
  category:
    | 'walking'
    | 'cycling'
    | 'public_transit'
    | 'carpooling'
    | 'electric_mobility'
    | 'trip_reduction'
    | 'efficient_appliances'
    | 'clean_household_energy';
  title: string;
  conventionalChoice: string;
  sustainableAlternative: string;
  co2KgPerKmOrUnitMin: number;
  co2KgPerKmOrUnitMax: number;
  unitType: 'per_km_replaced' | 'per_month_household';
  costImplication: string;
  feasibilityBase: 'high' | 'moderate' | 'conditional';
  environmentalBenefit: string;
  assumptions: string;
  aqiCautionThreshold?: number;
  aqiCautionNote?: string;
}
