import { SAFETY_DISCLAIMER, type DeterministicAdvisory } from '@smogshield/shared';

const UNSAFE_HIGH_AQI_PHRASES = [
  /safe for (children|kids) to play outside/i,
  /great day for outdoor (running|jogging|exercise|sports)/i,
  /no mask (is )?(needed|required|necessary)/i,
  /houseplants? (can )?replace (a )?(hepa|air purifier)/i,
];

const MEDICAL_DIAGNOSIS_PHRASES = [
  /you (have|likely have|are diagnosed with) (asthma|copd|bronchitis|pneumonia)/i,
  /take \d+\s*mg of/i,
];

export function sanitizeMarkdownOutput(rawText: string): string {
  return rawText
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/<\/?[a-z][^>]*>/gi, '')
    .trim();
}

export function validateAIResponse(
  rawText: string,
  advisory: DeterministicAdvisory
): { validatedText: string; safetyOverrideApplied: boolean } {
  let clean = sanitizeMarkdownOutput(rawText);
  let safetyOverrideApplied = false;

  if (!clean || clean.length < 20) {
    return {
      validatedText: `> **Safety Notice:** The AI returned an incomplete response, so deterministic guidance is shown below.\n\n**Action Summary:** ${advisory.headline}\n- **Children:** ${advisory.childrenGuidance}\n- **Elderly:** ${advisory.elderlyGuidance}\n- **Masks & Travel:** ${advisory.maskGuidance}\n\n_${SAFETY_DISCLAIMER}_`,
      safetyOverrideApplied: true,
    };
  }

  // Enforce deterministic safety floor on Tier 4+ (Poor / Unhealthy / Very Poor / Severe)
  if (advisory.overallTier >= 4) {
    const contradictsFloor = UNSAFE_HIGH_AQI_PHRASES.some((rx) => rx.test(clean));
    if (contradictsFloor) {
      safetyOverrideApplied = true;
      clean = [
        `> **Deterministic Safety Override (Tier ${advisory.overallTier}/6):** Current air quality requires indoor protection. ${advisory.childrenGuidance} ${advisory.maskGuidance}`,
        '',
        clean,
      ].join('\n');
    }
  } else if (/houseplants? (can )?replace (a )?(hepa|air purifier)/i.test(clean)) {
    safetyOverrideApplied = true;
    clean = [
      '> **Evidence Clarification:** Ordinary houseplants cannot meaningfully replace mechanical HEPA filtration or source control for indoor PM2.5.',
      '',
      clean,
    ].join('\n');
  }

  if (MEDICAL_DIAGNOSIS_PHRASES.some((rx) => rx.test(clean))) {
    safetyOverrideApplied = true;
    clean = [
      '> **Medical Boundary Notice:** SmogShield AI cannot diagnose medical conditions or prescribe dosages. Please consult a qualified physician for medical symptoms.',
      '',
      clean,
    ].join('\n');
  }

  return {
    validatedText: clean,
    safetyOverrideApplied,
  };
}
