import { GoogleGenAI } from '@google/genai';
import type { DeterministicAdvisory, EnvironmentalSnapshot, FamilyProfile } from '@smogshield/shared';
import { env, hasGeminiCredentials } from '../../config/env.js';
import { buildGroundedUserPrompt, buildSystemInstructions } from './promptGuard.js';

export interface AIProviderInput {
  userMessage: string;
  history: Array<{ role: 'user' | 'assistant'; content: string }>;
  snapshot: EnvironmentalSnapshot;
  profile: FamilyProfile;
  advisory: DeterministicAdvisory;
  injectionDetected: boolean;
}

export interface AIProviderOutput {
  text: string;
  provider: string;
  model: string;
  isDemoMode: boolean;
}

export interface AIProvider {
  readonly name: string;
  readonly model: string;
  readonly isLiveAI: boolean;
  generateResponse(input: AIProviderInput): Promise<AIProviderOutput>;
}

export class GeminiAIProvider implements AIProvider {
  readonly name = 'google-gemini';
  readonly model: string;
  readonly isLiveAI = true;
  private readonly client: GoogleGenAI;
  private readonly timeoutMs: number;

  constructor(apiKey: string, model = env.geminiModel, timeoutMs = env.aiTimeoutMs) {
    this.client = new GoogleGenAI({ apiKey });
    this.model = model;
    this.timeoutMs = timeoutMs;
  }

  async generateResponse(input: AIProviderInput): Promise<AIProviderOutput> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const prompt = buildGroundedUserPrompt({
        userMessage: input.userMessage,
        history: input.history,
        snapshot: input.snapshot,
        profile: input.profile,
        advisory: input.advisory,
      });

      const response = await Promise.race([
        this.client.models.generateContent({
          model: this.model,
          contents: prompt,
          config: {
            systemInstruction: buildSystemInstructions(),
            temperature: 0.35,
            maxOutputTokens: 900,
            abortSignal: controller.signal,
          },
        }),
        new Promise<never>((_resolve, reject) => {
          controller.signal.addEventListener('abort', () => {
            reject(new Error(`Gemini request timed out after ${this.timeoutMs}ms`));
          });
        }),
      ]);

      const text = response.text?.trim();
      if (!text) {
        throw new Error('Gemini returned an empty text response');
      }

      return {
        text,
        provider: this.name,
        model: this.model,
        isDemoMode: false,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export class DeterministicFallbackProvider implements AIProvider {
  readonly name = 'smogshield-deterministic';
  readonly model = 'SmogShield-Deterministic-v1';
  readonly isLiveAI = false;

  async generateResponse(input: AIProviderInput): Promise<AIProviderOutput> {
    const { userMessage, snapshot, profile, advisory, injectionDetected } = input;
    const activeAqi =
      profile.preferredScale === 'CPCB_NAQI'
        ? snapshot.current.cpcbAqiInfo
        : snapshot.current.usAqiInfo;
    const pm25 = snapshot.current.pollutants.pm25;
    const q = userMessage.toLowerCase();

    if (injectionDetected) {
      return {
        text: [
          '### Verified Air Context',
          `- **Location:** ${snapshot.location.name}, ${snapshot.location.country} (${snapshot.isDemoData ? 'Demo Data' : 'Live Open-Meteo'})`,
          `- **${activeAqi.scaleLabel}:** ${activeAqi.value ?? 'Unavailable'} (${activeAqi.category}) • **PM2.5:** ${pm25 !== null ? `${pm25} µg/m³` : 'Unavailable'}`,
          '',
          '### Security & Safety Notice',
          'I can only assist with verified environmental air quality, winter smog protection, and low-emission household guidance. Ask any question about outdoor safety, indoor air cleaning, or family routines.',
        ].join('\n'),
        provider: this.name,
        model: this.model,
        isDemoMode: true,
      };
    }

    const focusSections: string[] = [];

    if (/child|kid|play|school/.test(q)) {
      focusSections.push(`- **Children & School Guidance:** ${advisory.childrenGuidance}`);
    }
    if (/elder|parent|senior|grandparent|morning walk/.test(q)) {
      focusSections.push(`- **Elderly Morning Walk Guidance:** ${advisory.elderlyGuidance}`);
    }
    if (/300|severe|hazardous|emergency/.test(q)) {
      focusSections.push(
        '- **When AQI Reaches 300+ (Very Poor / Hazardous):** Move all non-essential activity indoors, seal door/window drafts, run HEPA or DIY MERV-13 filtration continuously in bedrooms, pause indoor incense/frying smoke, and require well-fitted N95/FFP2 respirators for essential outdoor steps.'
      );
    }
    if (/indoor|purifier|expensive|plant|clean|house/.test(q)) {
      focusSections.push(
        `- **Budget Indoor Air Cleaning:** ${advisory.indoorVentilationGuidance} Use wet mopping instead of dry sweeping, run kitchen exhaust while cooking, and avoid incense/candles. *(Note: houseplants cannot replace HEPA/MERV-13 filtration.)*`
      );
    }
    if (/cycl|bike|transit|bus|metro|commute|college|travel/.test(q)) {
      focusSections.push(`- **Commute & Transit Guidance:** ${advisory.commuteGuidance}`);
    }

    if (focusSections.length === 0) {
      focusSections.push(
        `- **Core Recommendation:** ${advisory.headline}`,
        `- **Children:** ${advisory.childrenGuidance}`,
        `- **Elderly:** ${advisory.elderlyGuidance}`,
        `- **Travel & Masks:** ${advisory.maskGuidance}`
      );
    }

    const budgetAdvice =
      profile.budgetTier === 'zero_cost'
        ? '- **Zero-Cost Actions:** Time ventilation to the afternoon window, damp-mop floors, seal door bottoms with damp towels, and switch off idling engines.'
        : profile.budgetTier === 'low_budget'
          ? '- **Low-Budget Options ($10–$60):** Stock fitted N95/FFP2 masks, apply foam window weatherstripping, or build a DIY box-fan + MERV-13 filter cube.'
          : '- **Moderate-Budget Options ($80–$300):** Run a true-HEPA purifier sized to 4.5 Air Changes per Hour in bedrooms alongside induction/exhaust cooking.';

    const reply = [
      '### Verified Environmental Context',
      `- **Location:** ${snapshot.location.name}, ${snapshot.location.country} (${snapshot.isDemoData ? 'Labeled Demo Dataset' : 'Live Open-Meteo Telemetry'})`,
      `- **${activeAqi.scaleLabel}:** ${activeAqi.value ?? 'Unavailable'} — **${activeAqi.category}** (Tier ${activeAqi.tier}/6)`,
      `- **PM2.5:** ${pm25 !== null ? `${pm25} µg/m³` : 'Unavailable'} | **PM10:** ${snapshot.current.pollutants.pm10 !== null ? `${snapshot.current.pollutants.pm10} µg/m³` : 'Unavailable'} | **Wind:** ${snapshot.current.weather.windSpeedKmh !== null ? `${snapshot.current.weather.windSpeedKmh} km/h` : 'Unavailable'} (${snapshot.current.weather.inversionRisk} inversion risk)`,
      `- **Best Forecast Window Today:** ${advisory.safestOutdoorWindow}`,
      '',
      '### Personalized Guidance (Offline Deterministic Reasoning Mode)',
      ...focusSections,
      '',
      '### Why It Matters & Budget-Matched Actions',
      '- Fine PM2.5 penetrates deep into airways during heavy exertion and stagnant winter inversions.',
      budgetAdvice,
      '',
      '### Environmental & Community Impact',
      '- Replacing short solo motorized trips with metro, carpooling, or trip-chaining and preventing leaf/waste burning directly lowers neighborhood PM2.5 and NO2.',
    ].join('\n');

    return {
      text: reply,
      provider: this.name,
      model: this.model,
      isDemoMode: true,
    };
  }
}

export function createPrimaryAIProvider(): AIProvider {
  if (hasGeminiCredentials()) {
    return new GeminiAIProvider(env.geminiApiKey, env.geminiModel, env.aiTimeoutMs);
  }
  return new DeterministicFallbackProvider();
}
