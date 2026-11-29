import { communityActionSchema } from '@smogshield/shared';
import { Router } from 'express';
import {
  createAuthMiddleware,
  type AuthenticatedRequest,
} from '../middleware/security.js';
import {
  getCommunityOverview,
  recordCommunityAction,
} from '../services/communityService.js';

export function createCommunityRouter(deps?: {
  tokenVerifier?: (token: string) => Promise<{ id: string; email?: string } | null>;
}): Router {
  const router = Router();
  const optionalAuth = createAuthMiddleware({
    required: false,
    tokenVerifier: deps?.tokenVerifier,
  });

  router.get('/', async (_req, res) => {
    const overview = await getCommunityOverview();
    res.json(overview);
  });

  router.post('/actions', optionalAuth, async (req: AuthenticatedRequest, res) => {
    const parsed = communityActionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid community action payload.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const authHeader = req.headers.authorization;
    const accessToken = authHeader?.replace(/^Bearer\s+/i, '').trim();

    const result = await recordCommunityAction({
      ...parsed.data,
      accessToken: req.authUser ? accessToken : undefined,
    });
    res.status(201).json(result);
  });

  return router;
}
