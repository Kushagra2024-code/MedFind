import { z } from 'zod';
import { getLlmProvider } from './client.js';
import { guardInput } from './guards.js';

export const UserIntent = {
  MEDICINE_LOOKUP: 'MEDICINE_LOOKUP',
  PRICE: 'PRICE',
  NEARBY: 'NEARBY',
  SCHEME_INFO: 'SCHEME_INFO',
  GENERAL_HEALTH: 'GENERAL_HEALTH',
  OUT_OF_SCOPE: 'OUT_OF_SCOPE',
} as const;
export type UserIntent = (typeof UserIntent)[keyof typeof UserIntent];

export const ExtractedEntitiesSchema = z.object({
  medicineName: z.string().optional(),
  strength: z.string().optional(),
  dosageForm: z.string().optional(),
  pincode: z.string().regex(/^\d{6}$/).optional(),
  schemeName: z.string().optional(),
});
export type ExtractedEntities = z.infer<typeof ExtractedEntitiesSchema>;

export const IntentResultSchema = z.object({
  intent: z.enum([
    UserIntent.MEDICINE_LOOKUP,
    UserIntent.PRICE,
    UserIntent.NEARBY,
    UserIntent.SCHEME_INFO,
    UserIntent.GENERAL_HEALTH,
    UserIntent.OUT_OF_SCOPE,
  ]),
  entities: ExtractedEntitiesSchema,
  confidence: z.number().min(0).max(1),
  language: z.string().default('en'),
  refusal: z.string().optional(),
});
export type IntentResult = z.infer<typeof IntentResultSchema>;

const INTENT_SYSTEM_PROMPT = `You are the intent parser for MediFind, an Indian affordable medicine discovery platform.
Given a user query in English, Hindi, or Hinglish, classify the user intent into exactly one of:
- MEDICINE_LOOKUP: Searching for an alternative medicine, salt, composition, or brand name.
- PRICE: Asking about the cost, MRP, Jan Aushadhi price, or savings on a medicine.
- NEARBY: Asking where to buy a medicine locally, finding nearest pharmacy or Jan Aushadhi Kendra.
- SCHEME_INFO: Asking about government health schemes (e.g., PM-JAY, Ayushman Bharat, PMBJP).
- GENERAL_HEALTH: Asking for medical diagnosis, symptoms, or self-dosing advice.
- OUT_OF_SCOPE: Completely unrelated question (weather, jokes, coding, etc.).

Extract any entities:
- medicineName: Name of the drug, brand, or salt (e.g., "Dolo", "Metformin")
- strength: e.g. "500mg", "650 mg"
- dosageForm: e.g. "tablet", "syrup", "injection"
- pincode: 6-digit Indian postal code if mentioned
- schemeName: e.g. "PM-JAY", "Ayushman Bharat"`;

/**
 * Extracts structured intent and entities from user query.
 */
export async function extractIntent(userQuery: string): Promise<IntentResult> {
  const guard = guardInput(userQuery);
  if (!guard.ok) {
    if (guard.reason === 'HEALTH_DIAGNOSIS_REFUSAL') {
      return {
        intent: UserIntent.GENERAL_HEALTH,
        entities: {},
        confidence: 1.0,
        language: 'en',
        refusal: guard.refusal,
      };
    }
    return {
      intent: UserIntent.OUT_OF_SCOPE,
      entities: {},
      confidence: 1.0,
      language: 'en',
      refusal: guard.refusal,
    };
  }

  const prompt = `User Query: "${guard.sanitized}"
Analyze this query and output the intent and extracted entities.`;

  const schemaDescription = `{
    "intent": "MEDICINE_LOOKUP" | "PRICE" | "NEARBY" | "SCHEME_INFO" | "GENERAL_HEALTH" | "OUT_OF_SCOPE",
    "entities": {
      "medicineName": string (optional),
      "strength": string (optional),
      "dosageForm": string (optional),
      "pincode": string (optional),
      "schemeName": string (optional)
    },
    "confidence": number between 0 and 1,
    "language": "en" | "hi" | "hinglish"
  }`;

  try {
    const provider = getLlmProvider();
    const result = await provider.generateStructured<IntentResult>(
      prompt,
      schemaDescription,
      { systemInstruction: INTENT_SYSTEM_PROMPT }
    );

    const validated = IntentResultSchema.safeParse(result);
    if (validated.success) {
      return validated.data;
    }
  } catch {
    // Fall back to rule-based intent
  }

  // Deterministic local parsing fallback
  const lower = guard.sanitized.toLowerCase();
  let intent: UserIntent = UserIntent.MEDICINE_LOOKUP;
  const entities: ExtractedEntities = {};

  if (lower.includes('price') || lower.includes('cost') || lower.includes('rate') || lower.includes('kitne')) {
    intent = UserIntent.PRICE;
  } else if (lower.includes('near') || lower.includes('kahan') || lower.includes('store') || lower.includes('pharmacy') || lower.includes('chemist')) {
    intent = UserIntent.NEARBY;
  } else if (lower.includes('scheme') || lower.includes('pmjay') || lower.includes('yojana') || lower.includes('ayushman') || lower.includes('bima')) {
    intent = UserIntent.SCHEME_INFO;
    entities.schemeName = 'PM-JAY';
  }

  const pincodeMatch = guard.sanitized.match(/\b\d{6}\b/);
  if (pincodeMatch) {
    entities.pincode = pincodeMatch[0];
  }

  const cleanWords = guard.sanitized
    .replace(/[^\w\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['what', 'where', 'find', 'the', 'near', 'price', 'dawa', 'cost'].includes(w.toLowerCase()));

  if (cleanWords.length > 0) {
    entities.medicineName = cleanWords[0];
  }

  return {
    intent,
    entities,
    confidence: 0.85,
    language: /[\u0900-\u097F]/.test(guard.sanitized) ? 'hi' : 'en',
  };
}
