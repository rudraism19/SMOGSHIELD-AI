import { aiChatRequestSchema } from '@smogshield/shared';
import { Router } from 'express';
import { runAssistantOrchestration } from '../services/ai/orchestrator.js';
import type { AIProvider } from '../services/ai/provider.js';
import type { getEnvironmentalSnapshot } from '../services/environmentalService.js';

export function createAiRouter(deps?: {
  primaryProvider?: AIProvider;
  getSnapshotFn?: typeof getEnvironmentalSnapshot;
}): Router {
  const router = Router();

  router.post('/chat', async (req, res) => {
    const parsed = aiChatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid AI chat request.',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await runAssistantOrchestration(parsed.data, deps);
    res.json(result);
  });

  return router;
}
