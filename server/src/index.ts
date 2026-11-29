import { env, hasGeminiCredentials, hasSupabaseConfig } from './config/env.js';
import { createApp } from './app.js';
import { logger } from './utils/logger.js';

const app = createApp();

app.listen(env.port, () => {
  logger.info(`SmogShield AI backend listening on http://localhost:${env.port}`, {
    env: env.nodeEnv,
    aiMode: hasGeminiCredentials() ? `gemini (${env.geminiModel})` : 'offline-deterministic-demo',
    supabase: hasSupabaseConfig() ? 'enabled' : 'local-demo-mode',
  });
});
