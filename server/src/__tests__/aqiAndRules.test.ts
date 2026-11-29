import {
  classifyCpcbNaqi,
  classifyUsAqi,
  computeUsAqiFromPollutants,
  DEFAULT_ALERT_PREFERENCES,
  DEFAULT_FAMILY_PROFILE,
  evaluateSmartAlerts,
  generateDeterministicAdvisory,
  PRESET_LOCATIONS,
} from '@smogshield/shared';
import { describe, expect, it } from 'vitest';
import { buildDemoEnvironmentalSnapshot } from '../services/demoDataset.js';

describe('AQI Scale Integrity & Deterministic Rules', () => {
  it('computes US EPA AQI and Indian CPCB NAQI distinctly without mixing scales', () => {
    const pollutants = {
      pm25: 110,
      pm10: 190,
      no2: 50,
      so2: 15,
      co: 1200,
      o3: 45,
    };
    const usRaw = computeUsAqiFromPollutants(pollutants);
    const usInfo = classifyUsAqi(usRaw.value, usRaw.dominantPollutant);
    const cpcbInfo = classifyCpcbNaqi(pollutants);

    expect(usInfo.scale).toBe('US_AQI');
    expect(cpcbInfo.scale).toBe('CPCB_NAQI');
    expect(usInfo.value).toBeGreaterThan(150);
    expect(cpcbInfo.category).toBe('Poor'); // 90.01-120 PM2.5 falls in Poor (201-300) under CPCB
    expect(cpcbInfo.value).toBeGreaterThanOrEqual(201);
    expect(cpcbInfo.value).toBeLessThanOrEqual(300);
  });

  it('preserves missing pollutant readings as null and reports unavailable cleanly', () => {
    const cpcbEmpty = classifyCpcbNaqi({
      pm25: null,
      pm10: null,
      no2: null,
      so2: null,
      co: null,
      o3: null,
    });
    expect(cpcbEmpty.value).toBeNull();
    expect(cpcbEmpty.category).toBe('Unavailable');
    expect(cpcbEmpty.tier).toBe(0);
  });

  it('enforces indoor protection for children and elderly under Poor/Severe AQI', () => {
    const delhiSnapshot = buildDemoEnvironmentalSnapshot(PRESET_LOCATIONS[0]!, 'test');
    const advisory = generateDeterministicAdvisory(delhiSnapshot, {
      ...DEFAULT_FAMILY_PROFILE,
      childrenCount: 2,
      elderlyCount: 1,
      commuteType: 'cycling',
      budgetTier: 'zero_cost',
      preferredScale: 'CPCB_NAQI',
    });

    expect(advisory.overallTier).toBeGreaterThanOrEqual(4);
    expect(advisory.childrenGuidance).toMatch(/indoors/i);
    expect(advisory.elderlyGuidance).toMatch(/Cancel early-morning outdoor walks/i);
    expect(advisory.commuteGuidance).toMatch(/Avoid strenuous cycling/i);
    expect(advisory.routine).toHaveLength(6);
    for (const item of advisory.routine) {
      expect(item.whatToDo.length).toBeGreaterThan(10);
      expect(item.whyToDoIt.length).toBeGreaterThan(10);
      expect(item.whenToDoIt.length).toBeGreaterThan(3);
      expect(item.expectedBenefit.length).toBeGreaterThan(10);
      expect(item.affordableAlternative.length).toBeGreaterThan(10);
    }
  });

  it('never generates smart alerts from stale or missing environmental readings', () => {
    const base = buildDemoEnvironmentalSnapshot(PRESET_LOCATIONS[0]!, 'test');
    const staleSnapshot = { ...base, isStale: true };
    expect(evaluateSmartAlerts(staleSnapshot, DEFAULT_ALERT_PREFERENCES)).toEqual([]);

    const missingReadingTime = { ...base, readingTime: null };
    expect(evaluateSmartAlerts(missingReadingTime, DEFAULT_ALERT_PREFERENCES)).toEqual([]);

    const freshAlerts = evaluateSmartAlerts(base, DEFAULT_ALERT_PREFERENCES);
    expect(freshAlerts.length).toBeGreaterThan(0);
  });
});
