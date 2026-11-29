import { Router } from 'express';
import { hasSupabaseConfig } from '../config/env.js';
import {
  createAuthMiddleware,
  type AuthenticatedRequest,
} from '../middleware/security.js';

export function createAuthRouter(deps?: {
  tokenVerifier?: (token: string) => Promise<{ id: string; email?: string } | null>;
}): Router {
  const router = Router();
  const requireAuth = createAuthMiddleware({
    required: true,
    tokenVerifier: deps?.tokenVerifier,
  });

  router.get('/status', (_req, res) => {
    res.json({
      supabaseEnabled: hasSupabaseConfig(),
      mode: hasSupabaseConfig() ? 'supabase-jwt' : 'local-storage-only',
    });
  });

  router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({
      authenticated: true,
      user: req.authUser,
    });
  });

  return router;
}
