import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import {
  createCorsMiddleware,
  createHelmetMiddleware,
  createRateLimiter,
} from './middleware/security.js';
import { createAiRouter } from './routes/ai.js';
import { createAuthRouter } from './routes/auth.js';
import { createCommunityRouter } from './routes/community.js';
import { createEnvironmentRouter } from './routes/environment.js';
import { createHealthRouter } from './routes/health.js';
import type { AIProvider } from './services/ai/provider.js';
import type {
  getEnvironmentalSnapshot,
  searchLocations,
} from './services/environmentalService.js';
import { logger } from './utils/logger.js';

export interface AppDependencies {
  apiRateLimitMax?: number;
  aiRateLimitMax?: number;
  rateLimitWindowMs?: number;
  primaryAIProvider?: AIProvider;
  getSnapshotFn?: typeof getEnvironmentalSnapshot;
  searchLocationsFn?: typeof searchLocations;
  tokenVerifier?: (token: string) => Promise<{ id: string; email?: string } | null>;
}

export function createApp(deps: AppDependencies = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(createHelmetMiddleware());
  app.use(createCorsMiddleware());
  app.use(express.json({ limit: '100kb' }));

  const windowMs = deps.rateLimitWindowMs ?? env.rateLimitWindowMs;
  const apiLimiter = createRateLimiter(
    deps.apiRateLimitMax ?? env.rateLimitMaxRequests,
    windowMs,
    'Too many API requests from this client. Please wait briefly before retrying.'
  );
  const aiLimiter = createRateLimiter(
    deps.aiRateLimitMax ?? env.aiRateLimitMaxRequests,
    windowMs,
    'AI assistant rate limit reached. Please wait a moment before sending another prompt.'
  );

  app.use('/api', apiLimiter);
  app.use('/api/health', createHealthRouter());
  app.use(
    '/api/environment',
    createEnvironmentRouter({
      searchLocationsFn: deps.searchLocationsFn,
      getSnapshotFn: deps.getSnapshotFn,
    })
  );
  app.use(
    '/api/ai',
    aiLimiter,
    createAiRouter({
      primaryProvider: deps.primaryAIProvider,
      getSnapshotFn: deps.getSnapshotFn,
    })
  );
  app.use(
    '/api/community',
    createCommunityRouter({
      tokenVerifier: deps.tokenVerifier,
    })
  );
  app.use(
    '/api/auth',
    createAuthRouter({
      tokenVerifier: deps.tokenVerifier,
    })
  );

  app.use('/api/{*splat}', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  // Serve built React frontend when present in production
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const clientDistDir = path.resolve(__dirname, '../../../client/dist');
  const devDistDir = path.resolve(__dirname, '../../client/dist');
  const resolvedDist = fs.existsSync(clientDistDir)
    ? clientDistDir
    : fs.existsSync(devDistDir)
      ? devDistDir
      : null;

  if (resolvedDist) {
    app.use(express.static(resolvedDist));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(resolvedDist, 'index.html'));
    });
  }

  // Centralized error handler — never leaks secrets or raw stack traces
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    logger.error('Unhandled request error', err);
    if (err.message.includes('CORS')) {
      res.status(403).json({ error: 'CORS origin denied.' });
      return;
    }
    res.status(500).json({
      error: 'An internal error occurred while processing your request.',
      code: 'INTERNAL_ERROR',
    });
  });

  return app;
}
