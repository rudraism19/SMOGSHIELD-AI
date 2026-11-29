import cors from 'cors';
import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { env, hasSupabaseConfig } from '../config/env.js';
import { logger } from '../utils/logger.js';

export interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    email?: string;
  };
}

export function createHelmetMiddleware() {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'", ...(env.supabaseUrl ? [env.supabaseUrl] : [])],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
    crossOriginEmbedderPolicy: false,
  });
}

export function createCorsMiddleware() {
  return cors((req, callback) => {
    const origin = req.headers.origin;
    const host = req.headers.host;
    const isSameOrigin =
      Boolean(origin) &&
      Boolean(host) &&
      (origin === `http://${host}` || origin === `https://${host}`);

    if (!origin || isSameOrigin || env.corsOrigins.includes(origin)) {
      callback(null, {
        origin: true,
        methods: ['GET', 'POST', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        maxAge: 600,
      });
      return;
    }

    callback(new Error('Origin not allowed by CORS policy'));
  });
}

export function createRateLimiter(maxRequests: number, windowMs: number, message: string) {
  return rateLimit({
    windowMs,
    max: maxRequests,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        error: message,
        code: 'RATE_LIMIT_EXCEEDED',
      });
    },
  });
}

export async function verifySupabaseToken(
  token: string,
  fetchFn: typeof fetch = fetch
): Promise<{ id: string; email?: string } | null> {
  if (!hasSupabaseConfig() || !token || token.length < 12) return null;
  try {
    const res = await fetchFn(`${env.supabaseUrl}/auth/v1/user`, {
      headers: {
        apikey: env.supabaseAnonKey,
        Authorization: `Bearer ${token}`,
      },
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { id?: string; email?: string };
    if (!data.id) return null;
    return { id: data.id, email: data.email };
  } catch (err) {
    logger.warn('Supabase auth verification failed', {
      error: err instanceof Error ? err.message : 'unknown',
    });
    return null;
  }
}

export function createAuthMiddleware(
  options: { required: boolean; tokenVerifier?: (token: string) => Promise<{ id: string; email?: string } | null> } = {
    required: true,
  }
) {
  const verifier = options.tokenVerifier ?? ((token: string) => verifySupabaseToken(token));

  return async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    const header = req.headers.authorization;
    if (!header) {
      if (options.required) {
        res.status(401).json({
          error: 'Authentication required. Provide a valid Bearer token.',
          code: 'UNAUTHORIZED',
        });
        return;
      }
      next();
      return;
    }

    const match = /^Bearer\s+(.+)$/i.exec(header.trim());
    if (!match || !match[1]) {
      res.status(401).json({
        error: 'Malformed Authorization header. Expected Bearer token.',
        code: 'INVALID_AUTH_HEADER',
      });
      return;
    }

    const user = await verifier(match[1]);
    if (!user) {
      res.status(401).json({
        error: 'Invalid or expired authentication token.',
        code: 'INVALID_TOKEN',
      });
      return;
    }

    req.authUser = user;
    next();
  };
}
