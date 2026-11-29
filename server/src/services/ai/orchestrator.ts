import {
  generateDeterministicAdvisory,
  SAFETY_DISCLAIMER,
  type AIChatRequest,
  type AIChatResponse,
} from '@smogshield/shared';
import { logger } from '../../utils/logger.js';
import { getEnvironmentalSnapshot } from '../environmentalService.js';
import { detectPromptInjection } from './promptGuard.js';
import {
  createPrimaryAIProvider,
  DeterministicFallbackProvider,
  type AIProvider,
} from './provider.js';
import { validateAIResponse } from './validator.js';

export async function runAssistantOrchestration(
  request: Omit<AIChatRequest, 'snapshot'>,
  deps?: {
    primaryProvider?: AIProvider;
    fallbackProvider?: AIProvider;
    getSnapshotFn?: typeof getEnvironmentalSnapshot;
  }
): Promise<AIChatResponse> {
  const getSnapshotFn = deps?.getSnapshotFn ?? getEnvironmentalSnapshot;
  const primaryProvider = deps?.primaryProvider ?? createPrimaryAIProvider();
  const fallbackProvider = deps?.fallbackProvider ?? new DeterministicFallbackProvider();

  // Layer 1: Verified environmental telemetry
  const snapshot = await getSnapshotFn(request.location);

  // Layer 2 & 3: Deterministic safety floor + family personalization
  const advisory = generateDeterministicAdvisory(snapshot, request.familyProfile);

  const injectionDetected = detectPromptInjection(request.message);

  // Layer 4: LLM reasoning with automatic resilient fallback
  let rawOutput;
  let usedFallback = false;

  if (injectionDetected && primaryProvider.isLiveAI) {
    logger.warn('Prompt injection pattern intercepted; routing safely through deterministic handler');
    rawOutput = await fallbackProvider.generateResponse({
      userMessage: request.message,
      history: request.history,
      snapshot,
      profile: request.familyProfile,
      advisory,
      injectionDetected: true,
    });
    usedFallback = true;
  } else {
    try {
      rawOutput = await primaryProvider.generateResponse({
        userMessage: request.message,
        history: request.history,
        snapshot,
        profile: request.familyProfile,
        advisory,
        injectionDetected,
      });
    } catch (err) {
      logger.warn('Primary AI provider failed or timed out; falling back to deterministic engine', {
        provider: primaryProvider.name,
        error: err instanceof Error ? err.message : 'unknown',
      });
      rawOutput = await fallbackProvider.generateResponse({
        userMessage: request.message,
        history: request.history,
        snapshot,
        profile: request.familyProfile,
        advisory,
        injectionDetected,
      });
      usedFallback = true;
    }
  }

  // Layer 5: Validation & deterministic safety override check
  const { validatedText, safetyOverrideApplied } = validateAIResponse(rawOutput.text, advisory);

  return {
    reply: validatedText,
    provider: rawOutput.provider,
    model: rawOutput.model,
    isDemoMode: rawOutput.isDemoMode || snapshot.isDemoData,
    usedFallback,
    safetyOverrideApplied,
    verifiedContext: {
      locationName: `${snapshot.location.name}, ${snapshot.location.country}`,
      readingTime: snapshot.readingTime,
      isDemoData: snapshot.isDemoData,
      usAqi: snapshot.current.usAqiInfo.value,
      cpcbAqi: snapshot.current.cpcbAqiInfo.value,
      pm25: snapshot.current.pollutants.pm25,
      pm10: snapshot.current.pollutants.pm10,
      temperatureC: snapshot.current.weather.temperatureC,
      windSpeedKmh: snapshot.current.weather.windSpeedKmh,
      overallTier: advisory.overallTier,
    },
    disclaimer: SAFETY_DISCLAIMER,
  };
}
