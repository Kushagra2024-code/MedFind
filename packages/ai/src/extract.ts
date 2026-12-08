import { z } from 'zod';
import { getLlmProvider } from './client.js';

export const ExtractedMedicineItemSchema = z.object({
  brandName: z.string().nullable(),
  genericSalt: z.string().nullable(),
  strength: z.string().nullable(),
  dosageForm: z.string().nullable(),
  quantityUnits: z.number().int().positive().nullable(),
  durationDays: z.number().int().positive().nullable(),
  confidence: z.number().min(0).max(1),
  ambiguous: z.boolean(),
  ambiguityReason: z.string().nullable(),
});
export type ExtractedMedicineItem = z.infer<typeof ExtractedMedicineItemSchema>;

export const PrescriptionExtractionSchema = z.object({
  documentType: z.enum(['STRIP', 'PRESCRIPTION', 'UNCLEAR']),
  overallConfidence: z.number().min(0).max(1),
  warnings: z.array(z.string()),
  items: z.array(ExtractedMedicineItemSchema),
});
export type PrescriptionExtractionResult = z.infer<typeof PrescriptionExtractionSchema>;

const EXTRACTION_JSON_SCHEMA = {
  type: 'object',
  properties: {
    documentType: {
      type: 'string',
      enum: ['STRIP', 'PRESCRIPTION', 'UNCLEAR'],
    },
    overallConfidence: {
      type: 'number',
      description: 'Overall extraction confidence between 0 and 1',
    },
    warnings: {
      type: 'array',
      items: { type: 'string' },
      description: 'Legibility warnings (blur, glare, cropped text, unclear handwriting)',
    },
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          brandName: { type: ['string', 'null'] },
          genericSalt: { type: ['string', 'null'] },
          strength: { type: ['string', 'null'] },
          dosageForm: { type: ['string', 'null'] },
          quantityUnits: { type: ['integer', 'null'] },
          durationDays: { type: ['integer', 'null'] },
          confidence: { type: 'number' },
          ambiguous: { type: 'boolean' },
          ambiguityReason: { type: ['string', 'null'] },
        },
        required: [
          'brandName',
          'genericSalt',
          'strength',
          'dosageForm',
          'quantityUnits',
          'durationDays',
          'confidence',
          'ambiguous',
          'ambiguityReason',
        ],
      },
    },
  },
  required: ['documentType', 'overallConfidence', 'warnings', 'items'],
};

const EXTRACTION_SYSTEM_INSTRUCTION = `You are a clinical-safety medicine label and prescription transcription assistant for MediFind India.
Your ONLY task is to transcribe clearly visible medicine identifiers from blister-pack strips or handwritten/printed Indian prescriptions (English or mixed English/Hindi).

CRITICAL SAFETY RULES:
1. NEVER guess, autocomplete, or hallucinate blurred, cropped, or illegible handwriting.
2. If any field (brandName, genericSalt, strength, dosageForm, quantityUnits, durationDays) is blurry, cut off, or ambiguous, return null for that field, set ambiguous: true, and explain why in ambiguityReason.
3. NEVER invent or alter dosage schedules. Only transcribe quantityUnits or durationDays if explicitly written and clearly readable.
4. Ignore and DO NOT transcribe patient names, phone numbers, addresses, Aadhaar/ABHA numbers, or doctor names/signatures.`;

export async function extractPrescriptionOrStrip(params: {
  imageBase64: string;
  mimeType: string;
  documentKind?: 'STRIP' | 'PRESCRIPTION';
}): Promise<PrescriptionExtractionResult> {
  const cleanBase64 = params.imageBase64.replace(/^data:[^;]+;base64,/i, '').trim();
  const provider = getLlmProvider();

  if (!provider.isConfigured() || process.env.NODE_ENV === 'test') {
    return {
      documentType: params.documentKind || 'STRIP',
      overallConfidence: 0.5,
      warnings: [
        'Offline extraction fallback active: verify medicine name and strength manually before lookup.',
      ],
      items: [
        {
          brandName: null,
          genericSalt: null,
          strength: null,
          dosageForm: null,
          quantityUnits: null,
          durationDays: null,
          confidence: 0,
          ambiguous: true,
          ambiguityReason:
            'Vision model unavailable in current environment; please enter medicine name manually.',
        },
      ],
    };
  }

  const textPrompt = `Analyze this ${
    params.documentKind === 'PRESCRIPTION'
      ? 'Indian medical prescription'
      : 'medicine blister-pack strip or packaging'
  } image. Extract each visible medicine entry strictly following the JSON schema. Set any uncertain or illegible field to null with ambiguous: true.`;

  try {
    const rawResult = await provider.generateMultimodalStructured<unknown>({
      textPrompt,
      imageBase64: cleanBase64,
      mimeType: params.mimeType,
      schema: EXTRACTION_JSON_SCHEMA,
      systemInstruction: EXTRACTION_SYSTEM_INSTRUCTION,
    });

    const parsed = PrescriptionExtractionSchema.safeParse(rawResult);
    if (parsed.success) {
      return parsed.data;
    }

    return {
      documentType: 'UNCLEAR',
      overallConfidence: 0.2,
      warnings: ['Structured response validation failed; please review or retake photo.'],
      items: [],
    };
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('Multimodal extraction failed:', err);
    return {
      documentType: 'UNCLEAR',
      overallConfidence: 0,
      warnings: ['Could not reliably read image. Please retake a clearer photo in good lighting.'],
      items: [],
    };
  }
}
