import { env } from '@medifind/config';
import { paiseToRupees } from '@medifind/shared';
import { getLlmProvider } from './client.js';

export interface ExplanationInput {
  referenceName: string;
  candidateName: string;
  tier: 'A' | 'B';
  reasons: string[];
  ingredients: { name: string; strength: string; unit: string }[];
  referencePricePaise?: number | null;
  candidatePricePaise?: number | null;
  savingsPaise?: number | null;
  savingsPercentage?: number | null;
  isGeneric?: boolean;
}

/**
 * Extracts all numeric sequences from a string.
 */
function extractNumbersFromText(text: string): string[] {
  const matches = text.match(/\b\d+(?:\.\d+)?\b/g);
  return matches ? matches.map((m) => m.trim()) : [];
}

/**
 * Builds the set of strictly whitelisted numbers allowed to appear in the generated explanation.
 */
function buildWhitelistedNumbers(input: ExplanationInput): Set<string> {
  const whitelist = new Set<string>();

  for (const ing of input.ingredients) {
    const num = ing.strength.replace(/[^\d.]/g, '');
    if (num) whitelist.add(num);
  }

  if (input.referencePricePaise != null) {
    whitelist.add(paiseToRupees(input.referencePricePaise));
    whitelist.add(Math.round(input.referencePricePaise / 100).toString());
  }

  if (input.candidatePricePaise != null) {
    whitelist.add(paiseToRupees(input.candidatePricePaise));
    whitelist.add(Math.round(input.candidatePricePaise / 100).toString());
  }

  if (input.savingsPaise != null) {
    whitelist.add(paiseToRupees(input.savingsPaise));
    whitelist.add(Math.round(input.savingsPaise / 100).toString());
  }

  if (input.savingsPercentage != null) {
    whitelist.add(Math.round(input.savingsPercentage).toString());
    whitelist.add(input.savingsPercentage.toFixed(0));
    whitelist.add(input.savingsPercentage.toFixed(1));
  }

  return whitelist;
}

/**
 * Validates that every number in generated text belongs to the deterministic whitelist.
 */
function validateNumbersWhitelisted(text: string, whitelist: Set<string>): boolean {
  const extracted = extractNumbersFromText(text);
  for (const num of extracted) {
    // Also allow integer representation if float is present in whitelist
    const asInt = Math.floor(parseFloat(num)).toString();
    if (!whitelist.has(num) && !whitelist.has(asInt)) {
      return false;
    }
  }
  return true;
}

/**
 * Produces a 100% deterministic template-based explanation.
 */
export function deterministicExplanation(input: ExplanationInput): string {
  const ingDesc = input.ingredients.map((i) => `${i.name} ${i.strength}${i.unit}`).join(' + ');

  let savingsText = '';
  if (
    input.referencePricePaise &&
    input.candidatePricePaise &&
    input.savingsPaise &&
    input.savingsPaise > 0
  ) {
    savingsText = ` At ₹${paiseToRupees(input.candidatePricePaise)}, it saves ₹${paiseToRupees(
      input.savingsPaise
    )}${input.savingsPercentage ? ` (${input.savingsPercentage.toFixed(0)}%)` : ''} compared to ${input.referenceName} (₹${paiseToRupees(
      input.referencePricePaise
    )}).`;
  }

  if (input.tier === 'A') {
    return `${input.candidateName} has the exact active ingredient (${ingDesc}) in identical strength and release profile as ${input.referenceName}, validated by clinical review.${savingsText}`;
  }

  return `${input.candidateName} contains the same active ingredient (${ingDesc}), but has a difference noted (${input.reasons.join(', ')}). Pharmacist advice is recommended before switching.${savingsText}`;
}

/**
 * Generates patient-friendly plain-language explanation with strict number-whitelisting guard.
 */
export async function generatePlainLanguageExplanation(
  input: ExplanationInput
): Promise<string> {
  const defaultText = deterministicExplanation(input);

  if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY.trim() === '') {
    return defaultText;
  }

  const whitelist = buildWhitelistedNumbers(input);
  const prompt = `Explain why "${input.candidateName}" is a valid ${
    input.tier === 'A' ? 'Tier A (Direct Pharmacist-Validated Equivalent)' : 'Tier B (Similar Alternative)'
  } substitute for "${input.referenceName}".
Composition: ${input.ingredients.map((i) => `${i.name} ${i.strength}${i.unit}`).join(', ')}
${input.savingsPaise && input.savingsPaise > 0 ? `Savings: ₹${paiseToRupees(input.savingsPaise)} (${input.savingsPercentage?.toFixed(0)}%)` : ''}

CRITICAL SAFETY RULES:
1. Write 2 short, reassuring sentences in simple English for an Indian patient.
2. DO NOT invent or mention any prices or percentages other than those provided above.
3. Always include a short reminder that patients should verify with their pharmacist.`;

  try {
    const provider = getLlmProvider();
    const candidateText = await provider.generateText(prompt, {
      temperature: 0.1,
      maxOutputTokens: 150,
    });

    const cleanCandidate = candidateText.trim().replace(/^"|"$/g, '');

    // Validate that no hallucinated numbers were introduced
    if (validateNumbersWhitelisted(cleanCandidate, whitelist)) {
      return cleanCandidate;
    }
  } catch {
    // Fall back to deterministic template
  }

  return defaultText;
}
