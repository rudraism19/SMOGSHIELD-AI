import {
  coordinatesQuerySchema,
  familyProfileSchema,
  generateDeterministicAdvisory,
  geocodeQuerySchema,
  geoLocationSchema,
  sanitizePlainText,
} from '@smogshield/shared';
import { Router } from 'express';
import { z } from 'zod';
import {
  getEnvironmentalSnapshot,
  searchLocations,
} from '../services/environmentalService.js';

const advisoryBodySchema = z.object({
  location: geoLocationSchema,
  familyProfile: familyProfileSchema,
  forceDemo: z.boolean().optional(),
});

export function createEnvironmentRouter(deps?: {
  searchLocationsFn?: typeof searchLocations;
  getSnapshotFn?: typeof getEnvironmentalSnapshot;
}): Router {
  const router = Router();
  const searchFn = deps?.searchLocationsFn ?? searchLocations;
  const snapshotFn = deps?.getSnapshotFn ?? getEnvironmentalSnapshot;

  router.get('/geocode', async (req, res) => {
    const parsed = geocodeQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid search query.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await searchFn(parsed.data.q);
    res.json(result);
  });

  router.get('/current', async (req, res) => {
    const parsed = coordinatesQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid coordinates or query parameters.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const { lat, lon, name, country, admin1, timezone, demo } = parsed.data;
    const location = {
      name: name ? sanitizePlainText(name, 120) : `Coordinates (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
      country: country ? sanitizePlainText(country, 120) : 'Custom Location',
      admin1: admin1 ? sanitizePlainText(admin1, 120) : undefined,
      latitude: lat,
      longitude: lon,
      timezone: timezone ? sanitizePlainText(timezone, 80) : undefined,
      source: 'preset' as const,
    };

    const snapshot = await snapshotFn(location, {
      forceDemo: demo === 'true',
    });
    res.json(snapshot);
  });

  router.post('/advisory', async (req, res) => {
    const parsed = advisoryBodySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid advisory request payload.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const snapshot = await snapshotFn(parsed.data.location, {
      forceDemo: parsed.data.forceDemo,
    });
    const advisory = generateDeterministicAdvisory(snapshot, parsed.data.familyProfile);
    res.json({ snapshot, advisory });
  });

  return router;
}
