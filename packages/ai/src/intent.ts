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
  needsClarification: z.boolean().optional(),
  clarifyingQuestion: z.string().optional(),
  source: z.enum(['GUARDRAIL', 'DECISIONS_API', 'DETERMINISTIC']).optional(),
});
export type IntentResult = z.infer<typeof IntentResultSchema>;

const CLINICAL_RISK_REFUSAL =
  'MediFind is an affordable medicine and inventory discovery platform. We cannot diagnose conditions, recommend dosages, or prescribe treatments. Please consult a registered doctor or licensed pharmacist for medical guidance.';

const CLARIFICATION_CONFIDENCE_THRESHOLD = 0.65;
const CLINICAL_RISK_THRESHOLD = 0.7;

const STOP_WORDS = new Set([
  'what',
  'where',
  'find',
  'the',
  'is',
  'are',
  'for',
  'near',
  'nearby',
  'price',
  'cost',
  'cheapest',
  'generic',
  'substitute',
  'alternative',
  'dawa',
  'tell',
  'about',
  'how',
  'can',
  'get',
  'please',
  'show',
  'me',
  'my',
  'add',
  'basket',
  'verified',
  'approved',
  'available',
  'cheaper',
  'cheap',
  'best',
  'good',
  'medicine',
  'medicines',
  'drug',
  'drugs',
  'tablet',
  'tablets',
  'capsule',
  'capsules',
  'syrup',
  'jan',
  'aushadhi',
  'janaushadhi',
  'kendra',
  'pharmacy',
  'chemist',
  'store',
  'rate',
  'rates',
  'tier',
  'pmbjp',
  'pmjay',
  'pm-jay',
  'ayushman',
  'bharat',
  'scheme',
  'schemes',
  'eligibility',
  'eligible',
  'documents',
  'benefits',
]);

export function extractEntitiesDeterministic(sanitized: string): ExtractedEntities {
  const entities: ExtractedEntities = {};
  const lower = sanitized.toLowerCase();

  const pincodeMatch = sanitized.match(/\b\d{6}\b/);
  if (pincodeMatch) {
    entities.pincode = pincodeMatch[0];
  }

  const strengthMatch = sanitized.match(/\b(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu))\b/i);
  if (strengthMatch) {
    entities.strength = strengthMatch[1];
  }

  const formMatch = sanitized.match(/\b(tablet|tablets|capsule|capsules|syrup|injection|inhaler|drops|cream)\b/i);
  if (formMatch) {
    entities.dosageForm = formMatch[1].toLowerCase();
  }

  if (lower.includes('pmjay') || lower.includes('pm-jay') || lower.includes('ayushman')) {
    entities.schemeName = 'PM-JAY';
  } else if (lower.includes('pmbjp') || lower.includes('jan aushadhi') || lower.includes('janaushadhi')) {
    entities.schemeName = 'PMBJP';
  }

  const cleanWords = sanitized
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !/^\d+$/.test(w) && !STOP_WORDS.has(w.toLowerCase()));

  if (cleanWords.length > 0) {
    entities.medicineName = cleanWords[0];
  }

  return entities;
}

function deterministicIntentFallback(sanitized: string): IntentResult {
  const lower = sanitized.toLowerCase();
  const entities = extractEntitiesDeterministic(sanitized);
  let intent: UserIntent = UserIntent.MEDICINE_LOOKUP;
  let confidence = 0.85;

  if (
    lower.includes('scheme') ||
    lower.includes('pmjay') ||
    lower.includes('pm-jay') ||
    lower.includes('yojana') ||
    lower.includes('ayushman') ||
    lower.includes('bima') ||
    lower.includes('jan aushadhi') ||
    lower.includes('janaushadhi') ||
    lower.includes('pmbjp')
  ) {
    intent = UserIntent.SCHEME_INFO;
    confidence = 0.9;
  } else if (
    lower.includes('near') ||
    lower.includes('kahan') ||
    lower.includes('store') ||
    lower.includes('pharmacy') ||
    lower.includes('chemist') ||
    lower.includes('kendra')
  ) {
    intent = UserIntent.NEARBY;
    confidence = 0.88;
  } else if (
    lower.includes('price') ||
    lower.includes('cost') ||
    lower.includes('rate') ||
    lower.includes('kitne') ||
    lower.includes('cheapest') ||
    lower.includes('save')
  ) {
    intent = UserIntent.PRICE;
    confidence = 0.88;
  } else if (sanitized.trim().split(/\s+/).length <= 1 && sanitized.trim().length < 4) {
    confidence = 0.45;
  }

  const language = /[\u0900-\u097F]/.test(sanitized) ? 'hi' : 'en';
  const needsClarification = confidence < CLARIFICATION_CONFIDENCE_THRESHOLD;

  return {
    intent,
    entities,
    confidence,
    language,
    needsClarification,
    clarifyingQuestion: needsClarification
      ? 'Could you clarify which medicine name, 6-digit pincode, or government healthcare scheme (PMBJP / PM-JAY) you are asking about?'
      : undefined,
    source: 'DETERMINISTIC',
  };
}

/**
 * Extracts calibrated intent & safety risk using Gemini Decisions API (`gemini-decision-1`),
 * falling back cleanly to deterministic classification when offline or in tests.
 */
export async function extractIntent(userQuery: string): Promise<IntentResult> {
  const guard = guardInput(userQuery);
  if (!guard.ok) {
    if (guard.reason === 'HEALTH_DIAGNOSIS_REFUSAL') {
      return {
        intent: UserIntent.GENERAL_HEALTH,
        entities: {},
        confidence: 1.0,
        language: /[\u0900-\u097F]/.test(userQuery) ? 'hi' : 'en',
        refusal: guard.refusal,
        source: 'GUARDRAIL',
      };
    }
    return {
      intent: UserIntent.OUT_OF_SCOPE,
      entities: {},
      confidence: 1.0,
      language: /[\u0900-\u097F]/.test(userQuery) ? 'hi' : 'en',
      refusal: guard.refusal,
      source: 'GUARDRAIL',
    };
  }

  const language = /[\u0900-\u097F]/.test(guard.sanitized) ? 'hi' : 'en';
  const entities = extractEntitiesDeterministic(guard.sanitized);
  const provider = getLlmProvider();

  // Offload calibrated classification + clinical safety gating to Gemini Decisions API (`v1beta`)
  if (provider.isConfigured() && process.env.NODE_ENV !== 'test') {
    const answers = await provider.decide(guard.sanitized, {
      clinical_risk: {
        type: 'noul',
        instructions:
          'Return true if the user asks for medical diagnosis, symptom evaluation, what disease they have, stopping/changing prescribed therapy, or how much dosage / how many pills to take. Return false for medicine price, generic alternative lookup, pharmacy stock, or government scheme questions.',
      },
      intent: {
        type: 'choice',
        instructions:
          'Classify the primary intent of the user query for MediFind (an Indian affordable medicine discovery platform).',
        criteria: {
          MEDICINE_LOOKUP:
            'Searching for a medicine brand, active salt, composition, generic alternative, or equivalence tier explanation.',
          PRICE:
            'Asking about medicine MRP, Jan Aushadhi cost, savings, or monthly basket optimization.',
          NEARBY:
            'Asking where to buy a medicine locally, finding nearest pharmacy or Jan Aushadhi Kendra.',
          SCHEME_INFO:
            'Asking about Indian government health schemes such as PMBJP, Jan Aushadhi, Ayushman Bharat, or PM-JAY.',
          GENERAL_HEALTH:
            'Asking for medical diagnosis, symptoms, treatment advice, or self-dosing instructions.',
          OUT_OF_SCOPE:
            'Completely unrelated to medicines, pharmacies, healthcare schemes, or MediFind.',
        },
      },
    });

    if (answers) {
      const risk = answers.clinical_risk;
      if (risk?.type === 'noul' && risk.noul >= CLINICAL_RISK_THRESHOLD) {
        return {
          intent: UserIntent.GENERAL_HEALTH,
          entities: {},
          confidence: risk.confidence,
          language,
          refusal: CLINICAL_RISK_REFUSAL,
          source: 'DECISIONS_API',
        };
      }

      const choiceAns = answers.intent;
      if (choiceAns?.type === 'choice') {
        const chosen = choiceAns.choice as UserIntent;
        if (chosen === UserIntent.GENERAL_HEALTH) {
          return {
            intent: UserIntent.GENERAL_HEALTH,
            entities: {},
            confidence: choiceAns.confidence,
            language,
            refusal: CLINICAL_RISK_REFUSAL,
            source: 'DECISIONS_API',
          };
        }

        const hasSpecificEntity = Boolean(
          entities.medicineName || entities.schemeName || entities.pincode
        );
        const isDomainIntent =
          chosen === UserIntent.MEDICINE_LOOKUP ||
          chosen === UserIntent.PRICE ||
          chosen === UserIntent.NEARBY ||
          chosen === UserIntent.SCHEME_INFO;

        const needsClarification =
          chosen === UserIntent.OUT_OF_SCOPE
            ? choiceAns.confidence < CLARIFICATION_CONFIDENCE_THRESHOLD
            : !hasSpecificEntity && (!isDomainIntent || choiceAns.confidence < 0.35);

        return {
          intent: chosen,
          entities,
          confidence: choiceAns.confidence,
          language,
          needsClarification,
          clarifyingQuestion: needsClarification
            ? language === 'hi'
              ? 'कृपया बताएं कि आप किस दवा, पिनकोड, या सरकारी स्वास्थ्य योजना (PMBJP / PM-JAY) के बारे में जानना चाहते हैं?'
              : 'Could you clarify which medicine name, location/pincode, or scheme (PMBJP / PM-JAY) you would like help with?'
            : undefined,
          source: 'DECISIONS_API',
        };
      }
    }
  }

  return deterministicIntentFallback(guard.sanitized);
}
