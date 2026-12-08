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
  language?: 'en' | 'hi';
}

const DEVANAGARI_ZERO = 0x0966;

const UNIT_TO_HINDI: Record<string, string> = {
  mg: 'मिग्रा',
  mcg: 'माइक्रोग्राम',
  g: 'ग्राम',
  gm: 'ग्राम',
  ml: 'मिली',
  iu: 'आईयू',
};

// Common Indian pharmacopoeia INN salt names used to detect accidental salt hallucination in prose
const KNOWN_SALT_NAMES = [
  'paracetamol',
  'acetaminophen',
  'ibuprofen',
  'diclofenac',
  'aceclofenac',
  'aspirin',
  'nimesulide',
  'amoxicillin',
  'clavulanate',
  'clavulanic',
  'azithromycin',
  'cefixime',
  'ciprofloxacin',
  'ofloxacin',
  'metformin',
  'glimepiride',
  'sitagliptin',
  'vildagliptin',
  'atorvastatin',
  'rosuvastatin',
  'telmisartan',
  'amlodipine',
  'losartan',
  'pantoprazole',
  'omeprazole',
  'rabeprazole',
  'esomeprazole',
  'domperidone',
  'cetirizine',
  'levocetirizine',
  'montelukast',
  'losartan',
  'पैरासिटामोल',
  'मेटफॉर्मिन',
  'इबुप्रोफेन',
  'एमोक्सिसिलिन',
  'एटोरवास्टेटिन',
  'पैंटोप्राजोल',
  'टेलमिसर्टन',
];

const LATIN_TO_HINDI_SALT: Record<string, string> = {
  paracetamol: 'पैरासिटामोल',
  metformin: 'मेटफॉर्मिन',
  ibuprofen: 'इबुप्रोफेन',
  amoxicillin: 'एमोक्सिसिलिन',
  atorvastatin: 'एटोरवास्टेटिन',
  pantoprazole: 'पैंटोप्राजोल',
  telmisartan: 'टेलमिसर्टन',
};

/**
 * Converts Hindi/Devanagari digits (`०१२३४५६७८९`) to ASCII digits (`0123456789`).
 */
export function normalizeDevanagariNumerals(text: string): string {
  return text.replace(/[\u0966-\u096F]/g, (ch) =>
    String(ch.charCodeAt(0) - DEVANAGARI_ZERO)
  );
}

/**
 * Extracts all numeric sequences (supporting both Arabic and Devanagari digits + Indian comma formatting).
 */
export function extractNumbersFromText(text: string): string[] {
  const normalized = normalizeDevanagariNumerals(text).replace(/(?<=\d),(?=\d)/g, '');
  const matches = normalized.match(/\b\d+(?:\.\d+)?\b/g);
  return matches ? matches.map((m) => m.trim()) : [];
}

/**
 * Builds the set of strictly whitelisted numbers allowed to appear in the generated explanation.
 */
export function buildWhitelistedNumbers(input: ExplanationInput): Set<string> {
  const whitelist = new Set<string>();

  for (const ing of input.ingredients) {
    const normalizedStrength = normalizeDevanagariNumerals(ing.strength);
    const num = normalizedStrength.replace(/[^\d.]/g, '');
    if (num) {
      whitelist.add(num);
      const asNum = parseFloat(num);
      if (!Number.isNaN(asNum)) {
        whitelist.add(asNum.toString());
        whitelist.add(Math.floor(asNum).toString());
      }
    }
  }

  // Also whitelist numbers legitimately appearing in brand names (e.g. "Dolo 650", "Augmentin 625")
  for (const brandNum of [
    ...extractNumbersFromText(input.referenceName),
    ...extractNumbersFromText(input.candidateName),
  ]) {
    whitelist.add(brandNum);
  }

  const addPaiseVariants = (paise?: number | null) => {
    if (paise == null) return;
    const str = paiseToRupees(paise); // e.g. "87.00"
    whitelist.add(str);
    whitelist.add(parseFloat(str).toString()); // "87"
    whitelist.add(Math.round(paise / 100).toString());
    whitelist.add(Math.floor(paise / 100).toString());
  };

  addPaiseVariants(input.referencePricePaise);
  addPaiseVariants(input.candidatePricePaise);
  addPaiseVariants(input.savingsPaise);

  if (input.savingsPercentage != null) {
    whitelist.add(Math.round(input.savingsPercentage).toString());
    whitelist.add(input.savingsPercentage.toFixed(0));
    whitelist.add(input.savingsPercentage.toFixed(1));
  }

  return whitelist;
}

/**
 * Validates that every number (English or Hindi Devanagari) in generated text belongs to the deterministic whitelist.
 */
export function validateNumbersWhitelisted(text: string, whitelist: Set<string>): boolean {
  const extracted = extractNumbersFromText(text);
  for (const num of extracted) {
    const asFloatStr = parseFloat(num).toString();
    const asInt = Math.floor(parseFloat(num)).toString();
    if (!whitelist.has(num) && !whitelist.has(asFloatStr) && !whitelist.has(asInt)) {
      return false;
    }
  }
  return true;
}

/**
 * Verifies that generated prose does not accidentally substitute or introduce
 * a foreign active ingredient / salt name not present in the database record.
 */
export function validateIngredientSalts(text: string, input: ExplanationInput): boolean {
  const lowerText = text.toLowerCase();

  const allowedSaltTokens = new Set<string>();
  for (const ing of input.ingredients) {
    const lowerName = ing.name.toLowerCase().trim();
    if (lowerName) {
      allowedSaltTokens.add(lowerName);
      for (const part of lowerName.split(/[\s+/()-]+/)) {
        if (part.length > 2) allowedSaltTokens.add(part);
      }
      if (LATIN_TO_HINDI_SALT[lowerName]) {
        allowedSaltTokens.add(LATIN_TO_HINDI_SALT[lowerName]);
      }
    }
  }

  const combinedNames = `${input.referenceName} ${input.candidateName}`.toLowerCase();
  for (const salt of KNOWN_SALT_NAMES) {
    if (combinedNames.includes(salt)) {
      allowedSaltTokens.add(salt);
    }
  }

  for (const knownSalt of KNOWN_SALT_NAMES) {
    if (lowerText.includes(knownSalt) && !allowedSaltTokens.has(knownSalt)) {
      return false;
    }
  }

  return true;
}

/**
 * Produces a 100% deterministic template-based explanation in English or Hindi.
 */
export function deterministicExplanation(input: ExplanationInput): string {
  const lang = input.language || 'en';

  if (lang === 'hi') {
    const ingDescHi = input.ingredients
      .map((i) => {
        const hiUnit = UNIT_TO_HINDI[i.unit.toLowerCase()] || i.unit;
        const hiSalt = LATIN_TO_HINDI_SALT[i.name.toLowerCase()] || i.name;
        return `${hiSalt} ${i.strength} ${hiUnit}`;
      })
      .join(' + ');

    let savingsHi = '';
    if (
      input.referencePricePaise &&
      input.candidatePricePaise &&
      input.savingsPaise &&
      input.savingsPaise > 0
    ) {
      savingsHi = ` ₹${paiseToRupees(input.candidatePricePaise)} की कीमत पर, यह ${input.referenceName} (₹${paiseToRupees(
        input.referencePricePaise
      )}) की तुलना में ₹${paiseToRupees(input.savingsPaise)}${
        input.savingsPercentage ? ` (${input.savingsPercentage.toFixed(0)}%)` : ''
      } की बचत करता है।`;
    }

    if (input.tier === 'A') {
      return `${input.candidateName} में ${input.referenceName} के समान ही सक्रिय तत्व (${ingDescHi}), सटीक क्षमता और फॉर्म मौजूद है।${savingsHi} बदलने से पहले अपने फार्मासिस्ट से पुष्टि अवश्य करें।`;
    }
    return `${input.candidateName} में समान सक्रिय तत्व (${ingDescHi}) है, लेकिन थोड़ा अंतर नोट किया गया है।${savingsHi} उपयोग से पहले अपने डॉक्टर या फार्मासिस्ट की सलाह लें।`;
  }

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
 * Generates patient-friendly bilingual (`en` / `hi`) explanation with strict
 * Arabic/Devanagari number whitelisting and active-salt verification.
 */
export async function generatePlainLanguageExplanation(
  input: ExplanationInput
): Promise<string> {
  const defaultText = deterministicExplanation(input);

  if (!env.GEMINI_API_KEY || env.GEMINI_API_KEY.trim() === '' || process.env.NODE_ENV === 'test') {
    return defaultText;
  }

  const lang = input.language || 'en';
  const whitelist = buildWhitelistedNumbers(input);
  const prompt = `Explain why "${input.candidateName}" is a valid ${
    input.tier === 'A'
      ? 'Tier A (Direct Pharmacist-Validated Equivalent)'
      : 'Tier B (Similar Alternative)'
  } substitute for "${input.referenceName}".
Language: ${lang === 'hi' ? 'Hindi (Devanagari script)' : 'Simple English'}
Composition: ${input.ingredients.map((i) => `${i.name} ${i.strength}${i.unit}`).join(', ')}
${
  input.savingsPaise && input.savingsPaise > 0
    ? `Candidate Price: ₹${paiseToRupees(input.candidatePricePaise || 0)}, Reference Price: ₹${paiseToRupees(input.referencePricePaise || 0)}, Savings: ₹${paiseToRupees(input.savingsPaise)} (${input.savingsPercentage?.toFixed(0)}%)`
    : ''
}

CRITICAL SAFETY RULES:
1. Write 2 short, reassuring sentences for an Indian patient in ${lang === 'hi' ? 'Hindi' : 'English'}.
2. DO NOT invent or mention any numbers, prices, strengths, or percentages other than those provided above.
3. DO NOT introduce any other medicine or active salt name.
4. Always remind the patient to verify with their pharmacist before switching.`;

  try {
    const provider = getLlmProvider();
    const candidateText = await provider.generateText(prompt, {
      temperature: 0.1,
      maxOutputTokens: 180,
      throwOnError: true,
    });

    const cleanCandidate = candidateText.trim().replace(/^"|"$/g, '');

    if (
      cleanCandidate.length > 10 &&
      validateNumbersWhitelisted(cleanCandidate, whitelist) &&
      validateIngredientSalts(cleanCandidate, input)
    ) {
      return cleanCandidate;
    }
  } catch {
    // Fall back to deterministic template
  }

  return defaultText;
}
