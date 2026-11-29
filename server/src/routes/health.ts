import { Router } from 'express';
import { env, hasGeminiCredentials, hasSupabaseConfig } from '../config/env.js';
import { getEnvironmentalCacheStats } from '../services/environmentalService.js';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'smogshield-ai-api',
      timestamp: new Date().toISOString(),
      aiMode: hasGeminiCredentials() ? 'gemini-live' : 'deterministic-fallback-demo',
      aiModel: hasGeminiCredentials() ? env.geminiModel : 'SmogShield-Deterministic-v1',
      supabaseConfigured: hasSupabaseConfig(),
      cache: getEnvironmentalCacheStats(),
    });
  });

  return router;
}
