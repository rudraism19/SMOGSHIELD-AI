import type {
  AlertPreferences,
  CommunityActionLog,
  CommunityChallenge,
  FamilyProfile,
  GeoLocation,
  SustainableAlternative,
} from './types.js';

export const WHO_GUIDELINES_2021 = {
  pm25_24h: 15,
  pm25_annual: 5,
  pm10_24h: 45,
  no2_24h: 25,
  so2_24h: 40,
  o3_8h: 100,
  co_24h_ugm3: 4000,
} as const;

export const PRESET_LOCATIONS: GeoLocation[] = [
  {
    name: 'New Delhi',
    admin1: 'Delhi',
    country: 'India',
    countryCode: 'IN',
    latitude: 28.6139,
    longitude: 77.209,
    timezone: 'Asia/Kolkata',
    source: 'preset',
  },
  {
    name: 'Lahore',
    admin1: 'Punjab',
    country: 'Pakistan',
    countryCode: 'PK',
    latitude: 31.5204,
    longitude: 74.3587,
    timezone: 'Asia/Karachi',
    source: 'preset',
  },
  {
    name: 'Kolkata',
    admin1: 'West Bengal',
    country: 'India',
    countryCode: 'IN',
    latitude: 22.5726,
    longitude: 88.3639,
    timezone: 'Asia/Kolkata',
    source: 'preset',
  },
  {
    name: 'London',
    admin1: 'England',
    country: 'United Kingdom',
    countryCode: 'GB',
    latitude: 51.5074,
    longitude: -0.1278,
    timezone: 'Europe/London',
    source: 'preset',
  },
  {
    name: 'Los Angeles',
    admin1: 'California',
    country: 'United States',
    countryCode: 'US',
    latitude: 34.0522,
    longitude: -118.2437,
    timezone: 'America/Los_Angeles',
    source: 'preset',
  },
];

export const DEFAULT_FAMILY_PROFILE: FamilyProfile = {
  householdName: 'My Household',
  membersCount: 4,
  childrenCount: 1,
  adultsCount: 2,
  elderlyCount: 1,
  hasRespiratorySensitivity: false,
  activityLevel: 'moderate',
  commuteType: 'public_transit',
  workStyle: 'hybrid',
  budgetTier: 'low_budget',
  preferredIndoorActivities: ['Reading & board games', 'Indoor stretching / yoga'],
  preferredOutdoorActivities: ['Morning walk', 'School / park play'],
  preferredScale: 'CPCB_NAQI',
};

export const DEFAULT_ALERT_PREFERENCES: AlertPreferences = {
  enabled: true,
  aqiThreshold: 150,
  scale: 'US_AQI',
  notifySevere: true,
  notifyDeteriorating: true,
  notifyUpcomingSpike: true,
  notifyDailyActions: true,
  notifyIndoorReminders: true,
  quietHoursStart: '22:30',
  quietHoursEnd: '06:30',
  browserNotifications: false,
};

export const SUSTAINABLE_ALTERNATIVES: SustainableAlternative[] = [
  {
    id: 'alt-walking',
    category: 'walking',
    title: 'Short-Trip Walking (< 2 km errands)',
    conventionalChoice: 'Short cold-start petrol car or scooter errands',
    sustainableAlternative: 'Walking during the day’s lowest-AQI forecast window',
    co2KgPerKmOrUnitMin: 0.12,
    co2KgPerKmOrUnitMax: 0.24,
    unitType: 'per_km_replaced',
    costImplication: 'Zero transport cost; saves fuel on inefficient cold-engine starts.',
    feasibilityBase: 'high',
    environmentalBenefit:
      'Eliminates cold-start catalytic converter inefficiency that produces disproportionately high urban NOx and ultrafine PM.',
    assumptions:
      'Assumes 120–240 g CO2e/km for short urban petrol car trips (DEFRA/IPCC passenger car range); excludes severe smog days when indoor alternatives are safer.',
    aqiCautionThreshold: 200,
    aqiCautionNote:
      'When US AQI > 200 (or CPCB > 250), postpone non-essential walks or wear a well-fitted N95/FFP2 respirator.',
  },
  {
    id: 'alt-cycling',
    category: 'cycling',
    title: 'Neighborhood & Campus Cycling (2–8 km)',
    conventionalChoice: 'Solo motorcycle, scooter, or ride-hail car',
    sustainableAlternative: 'Bicycle or e-bike commute on low-traffic side streets',
    co2KgPerKmOrUnitMin: 0.08,
    co2KgPerKmOrUnitMax: 0.22,
    unitType: 'per_km_replaced',
    costImplication: 'Low ongoing maintenance; significant monthly fuel and fare savings.',
    feasibilityBase: 'conditional',
    environmentalBenefit:
      'Zero tailpipe particulate or NOx emissions along congested neighborhood corridors.',
    assumptions:
      'Assumes replacing a petrol two-wheeler (~80–110 g CO2e/km) or small car (~150–220 g CO2e/km). High inhalation rate makes AQI screening mandatory.',
    aqiCautionThreshold: 150,
    aqiCautionNote:
      'Cycling increases minute ventilation 2–4x. Above US AQI 150, switch to metro/bus or wear a valved/breathable N95/FFP2 mask at moderate pace; pause cycling above AQI 250.',
  },
  {
    id: 'alt-transit',
    category: 'public_transit',
    title: 'Metro Rail & Electric Bus Transit',
    conventionalChoice: 'Solo private petrol/diesel car commute',
    sustainableAlternative: 'Metro rail, suburban train, or electric city bus',
    co2KgPerKmOrUnitMin: 0.09,
    co2KgPerKmOrUnitMax: 0.16,
    unitType: 'per_km_replaced',
    costImplication: 'Predictable monthly pass; typically 50–75% cheaper than fuel + parking.',
    feasibilityBase: 'high',
    environmentalBenefit:
      'High occupancy lowers per-passenger CO2e and cuts road-dust resuspension (PM10) from private vehicles.',
    assumptions:
      'Estimates assume 30–70 g CO2e/passenger-km for urban rail/electric bus vs 160–210 g CO2e/km for solo car; varies by local grid mix and occupancy.',
  },
  {
    id: 'alt-carpool',
    category: 'carpooling',
    title: 'Shared School & Office Carpooling',
    conventionalChoice: '3 separate single-occupant cars on the same route',
    sustainableAlternative: 'Rotating 3-person neighborhood carpool with cabin air recirculation',
    co2KgPerKmOrUnitMin: 0.09,
    co2KgPerKmOrUnitMax: 0.14,
    unitType: 'per_km_replaced',
    costImplication: 'Cuts individual fuel and parking spend by roughly 50–66%.',
    feasibilityBase: 'high',
    environmentalBenefit:
      'Directly removes idle-queue vehicles outside school gates and reduces brake/tire wear PM10.',
    assumptions:
      'Assumes 3 commuters consolidating from 3 solo cars (170 g CO2e/km each) into 1 shared vehicle; real savings depend on detour distance.',
  },
  {
    id: 'alt-ev',
    category: 'electric_mobility',
    title: 'Electric Two-Wheeler / Shared EV Cab',
    conventionalChoice: 'Older BS-IV / Euro-4 petrol or diesel vehicle',
    sustainableAlternative: 'Electric scooter, e-rickshaw last-mile, or EV transit',
    co2KgPerKmOrUnitMin: 0.05,
    co2KgPerKmOrUnitMax: 0.13,
    unitType: 'per_km_replaced',
    costImplication: 'Higher upfront purchase if buying; lower per-km running cost ($0.01–$0.03/km electricity).',
    feasibilityBase: 'moderate',
    environmentalBenefit:
      'Zero tailpipe NO2, CO, and benzene emissions in breathing zones at street level, even where grid electricity still includes thermal power.',
    assumptions:
      'Range reflects regional grid intensity differences (cleaner hydro/solar grids save more CO2e; all grids eliminate street-level exhaust PM/NOx).',
  },
  {
    id: 'alt-trip-reduction',
    category: 'trip_reduction',
    title: 'Trip Chaining & Peak-Smog Remote Days',
    conventionalChoice: 'Daily single-purpose peak-hour commutes and separate errands',
    sustainableAlternative: 'Batched weekly deliveries/errands + 1–2 remote workdays during smog alerts',
    co2KgPerKmOrUnitMin: 0.14,
    co2KgPerKmOrUnitMax: 0.22,
    unitType: 'per_km_replaced',
    costImplication: 'Immediate zero-cost savings on fuel, transit fares, and commuter time.',
    feasibilityBase: 'moderate',
    environmentalBenefit:
      'Reduces both tailpipe emissions and personal traffic-corridor exposure during morning/evening thermal inversions.',
    assumptions:
      'Applies per avoided motorized km (140–220 g CO2e/km baseline car). Home heating/cooling offsets may slightly reduce net energy savings in extreme weather.',
  },
  {
    id: 'alt-appliances',
    category: 'efficient_appliances',
    title: 'BLDC Fans, Heat-Pump Heating & LEDs',
    conventionalChoice: 'Resistive coil space heaters & old 75W ceiling fans',
    sustainableAlternative: 'Inverter heat-pump / zoned heating (19–20°C) + 28W BLDC fans + weatherstripping',
    co2KgPerKmOrUnitMin: 18,
    co2KgPerKmOrUnitMax: 45,
    unitType: 'per_month_household',
    costImplication: 'Moderate upfront appliance upgrade; weatherstripping costs < $15 and pays back in one winter.',
    feasibilityBase: 'moderate',
    environmentalBenefit:
      'Lowers winter peak electricity demand on coal/gas peaker plants and avoids indoor dryness/combustion.',
    assumptions:
      'Monthly range assumes shifting 60–150 kWh/month of resistive winter heating or fan loads on a 0.4–0.7 kg CO2e/kWh grid.',
  },
  {
    id: 'alt-clean-energy',
    category: 'clean_household_energy',
    title: 'Induction / LPG Cooking & Zero Biomass Burning',
    conventionalChoice: 'Open wood/coal heating, kerosene, leaf/trash burning, or indoor incense',
    sustainableAlternative: 'Electric induction / clean LPG with exhaust hood + community composting of dry leaves',
    co2KgPerKmOrUnitMin: 15,
    co2KgPerKmOrUnitMax: 55,
    unitType: 'per_month_household',
    costImplication: 'Zero-cost for halting leaf burning/incense; moderate cost for electric kettle/induction.',
    feasibilityBase: 'high',
    environmentalBenefit:
      'Eliminates direct household PM2.5, black carbon, CO, and polycyclic aromatic hydrocarbons inside and around homes.',
    assumptions:
      'Avoids intense local PM2.5 spikes (often >300 µg/m³ indoors during solid-fuel cooking/burning); CO2e range reflects displaced firewood/kerosene.',
  },
];

export const DEMO_COMMUNITY_CHALLENGES: CommunityChallenge[] = [
  {
    id: 'chal-zero-burn',
    title: 'Zero Leaf & Waste Burning Block Watch',
    description:
      'Commit to composting dry garden leaves and reporting open trash/biomass fires to local municipal clean-air helplines instead of burning.',
    category: 'zero_burning',
    participantsCount: 142,
    targetActions: 300,
    completedActions: 218,
    unitLabel: 'verified burn-free weeks',
    isDemoData: true,
  },
  {
    id: 'chal-school-carpool',
    title: 'No-Idling School Zone & Carpool Pledge',
    description:
      'Switch off engines while waiting > 30 seconds at school gates and consolidate neighborhood drop-offs.',
    category: 'transport',
    participantsCount: 89,
    targetActions: 250,
    completedActions: 164,
    unitLabel: 'shared commutes logged',
    isDemoData: true,
  },
  {
    id: 'chal-clean-indoor',
    title: 'Smog-Safe Indoor Cooking & Ventilation Week',
    description:
      'Run kitchen exhaust during frying, skip indoor incense/candles on Poor+ AQI days, and wet-mop floors.',
    category: 'household_energy',
    participantsCount: 176,
    targetActions: 400,
    completedActions: 295,
    unitLabel: 'clean-indoor checklists',
    isDemoData: true,
  },
  {
    id: 'chal-family-card',
    title: 'Share Verified Smog Advisories in Local Groups',
    description:
      'Educate neighbors with CPCB/WHO-backed masking and window-timing guidance rather than unverified myths.',
    category: 'awareness',
    participantsCount: 114,
    targetActions: 200,
    completedActions: 138,
    unitLabel: 'advisory cards shared',
    isDemoData: true,
  },
];

export const DEMO_COMMUNITY_LOGS: CommunityActionLog[] = [
  {
    id: 'demo-log-1',
    householdName: 'Mehta Family (Demo)',
    actionType: 'Switched morning 14 km commute to Metro rail',
    category: 'transport',
    estimatedCo2KgRange: [1.3, 2.2],
    note: 'Avoided morning highway inversion peak.',
    createdAt: '2026-11-29T08:15:00.000Z',
    isDemoData: true,
  },
  {
    id: 'demo-log-2',
    householdName: 'GreenPark RWA (Demo)',
    actionType: 'Composted 40 kg fallen winter leaves instead of burning',
    category: 'zero_burning',
    estimatedCo2KgRange: [12.0, 24.0],
    note: 'Prevented neighborhood PM2.5 spike at dusk.',
    createdAt: '2026-11-28T17:40:00.000Z',
    isDemoData: true,
  },
  {
    id: 'demo-log-3',
    householdName: 'Sora & Arjun (Demo)',
    actionType: 'Built DIY MERV-13 box fan filter & sealed balcony gap',
    category: 'household_energy',
    estimatedCo2KgRange: [0.0, 0.2],
    note: 'Total cost under $35 for children’s bedroom.',
    createdAt: '2026-11-28T11:20:00.000Z',
    isDemoData: true,
  },
];

export const SAFETY_DISCLAIMER =
  'SmogShield AI provides environmental risk guidance grounded in WHO 2021 Air Quality Guidelines, US EPA AQI, and Indian CPCB NAQI thresholds. It does not diagnose medical conditions or replace advice from a licensed physician. Seek medical care immediately for chest pain, wheezing, or acute breathing difficulty.';
