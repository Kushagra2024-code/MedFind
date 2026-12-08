import {
  extractIntent,
  extractPrescriptionOrStrip,
  FunctionToolDeclaration,
  GeminiProvider,
  generatePlainLanguageExplanation,
  guardInput,
  isHealthOrDosingQuery,
  maskPii,
  ExplanationInput,
  IntentResult,
  PrescriptionExtractionResult,
} from '@medifind/ai';
import { prisma } from '@medifind/db';
import { paiseToRupees } from '@medifind/shared';
import { equivalenceService } from '../equivalence/equivalence.service.js';
import { medicinesRepository } from '../medicines/medicines.repository.js';
import { pharmaciesService } from '../pharmacies/pharmacies.service.js';
import { schemesService } from '../schemes/schemes.service.js';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatSourceCitation {
  name: string;
  detail: string;
  updatedAt: string;
}

export interface ChatBasketCandidate {
  medicineId: string;
  brandName: string;
  genericLabel: string;
  mrpPaise: number;
  packSize: number;
}

export interface ChatResponse {
  reply: string;
  isRefusal: boolean;
  intent?: string;
  confidence?: number;
  needsClarification?: boolean;
  suggestedAction?: string;
  sources?: ChatSourceCitation[];
  toolsInvoked?: string[];
  basketCandidate?: ChatBasketCandidate;
}

export interface EnrichedExtractedItem {
  brandName: string | null;
  genericSalt: string | null;
  strength: string | null;
  dosageForm: string | null;
  quantityUnits: number | null;
  durationDays: number | null;
  confidence: number;
  ambiguous: boolean;
  ambiguityReason: string | null;
  catalogMatchStatus: 'MATCHED' | 'CANDIDATE' | 'UNMATCHED';
  matchedMedicine: {
    id: string;
    brandName: string;
    genericLabel: string;
    manufacturerName: string | null;
    dosageFormName: string;
    mrpPaise: number | null;
    packSize: number | null;
  } | null;
}

export interface ExtractPrescriptionResponse {
  documentType: PrescriptionExtractionResult['documentType'];
  overallConfidence: number;
  warnings: string[];
  items: EnrichedExtractedItem[];
  requiresCitizenConfirmation: true;
}

const CHAT_TOOLS: FunctionToolDeclaration[] = [
  {
    name: 'searchMedicines',
    description:
      'Search the verified MediFind PostgreSQL medicine catalog by brand name or active generic salt (e.g. "Glycomet 500", "Dolo 650", "Paracetamol"). Returns medicine IDs, MRP in rupees, pack size, and active salt composition.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Medicine brand name or salt name' },
        limit: { type: 'integer', description: 'Max rows to return (default 5)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'getEquivalents',
    description:
      'Retrieve pharmacist-validated Tier A and clinically similar Tier B generic alternatives for a given medicineId from the deterministic Equivalence Engine, including PMBJP/NPPA/store prices and savings. Tier C is never returned.',
    parameters: {
      type: 'object',
      properties: {
        medicineId: { type: 'string', description: 'UUID of the reference medicine' },
      },
      required: ['medicineId'],
    },
  },
  {
    name: 'findNearbyPharmacies',
    description:
      'Find verified pharmacies and Jan Aushadhi Kendras near coordinates using PostGIS spatial search, optionally filtered by medicineId stock and price.',
    parameters: {
      type: 'object',
      properties: {
        medicineId: {
          type: 'string',
          description: 'Optional UUID of the medicine to check stock and price for',
        },
        lat: { type: 'number', description: 'Latitude (default 26.8467)' },
        lng: { type: 'number', description: 'Longitude (default 80.9462)' },
        radiusMeters: { type: 'integer', description: 'Search radius in meters (default 10000)' },
      },
    },
  },
  {
    name: 'getSchemeInfo',
    description:
      'Fetch official Indian government healthcare scheme metadata, benefits, eligibility checklists, and documents (PMBJP / Jan Aushadhi, PMJAY / Ayushman Bharat).',
    parameters: {
      type: 'object',
      properties: {
        schemeCode: {
          type: 'string',
          description: 'Optional scheme code: PMBJP or PMJAY',
        },
      },
    },
  },
];

export class AiService {
  private llm: GeminiProvider;

  constructor() {
    this.llm = new GeminiProvider();
  }

  async getIntent(query: string): Promise<IntentResult> {
    return extractIntent(query);
  }

  async getExplanation(params: ExplanationInput): Promise<string> {
    return generatePlainLanguageExplanation(params);
  }

  async extractPrescription(params: {
    imageBase64: string;
    mimeType: string;
    documentKind?: 'STRIP' | 'PRESCRIPTION';
  }): Promise<ExtractPrescriptionResponse> {
    const raw = await extractPrescriptionOrStrip(params);

    const enrichedItems: EnrichedExtractedItem[] = [];
    for (const item of raw.items) {
      const searchTerms = [item.brandName, item.genericSalt]
        .filter((v): v is string => Boolean(v && v.trim()))
        .map((v) => v.trim());

      let matched: EnrichedExtractedItem['matchedMedicine'] = null;
      let catalogMatchStatus: EnrichedExtractedItem['catalogMatchStatus'] = 'UNMATCHED';

      if (searchTerms.length > 0) {
        const queryStr = searchTerms[0];
        const rows = await medicinesRepository.searchByTrigram(queryStr, 3, 0);
        const top = rows[0];
        if (top) {
          const comps = await prisma.medicineComposition.findMany({
            where: { medicineId: top.id },
            include: { ingredient: true },
          });
          const medRecord = await prisma.medicine.findUnique({
            where: { id: top.id },
            select: { packSize: true },
          });
          const genericLabel = comps
            .map((c) => `${c.ingredient.innName} ${c.strengthValue}${c.strengthUnit}`)
            .join(' + ');

          matched = {
            id: top.id,
            brandName: top.brand_name,
            genericLabel: genericLabel || item.genericSalt || top.brand_name,
            manufacturerName: top.manufacturer_name,
            dosageFormName: top.dosage_form_name,
            mrpPaise: top.mrp_paise,
            packSize: medRecord?.packSize ?? 10,
          };

          const exactBrandMatch =
            item.brandName &&
            top.brand_name.toLowerCase().includes(item.brandName.toLowerCase());
          catalogMatchStatus =
            exactBrandMatch || top.sim >= 0.4 ? 'MATCHED' : 'CANDIDATE';
        }
      }

      enrichedItems.push({
        ...item,
        catalogMatchStatus,
        matchedMedicine: matched,
      });
    }

    return {
      documentType: raw.documentType,
      overallConfidence: raw.overallConfidence,
      warnings: raw.warnings,
      items: enrichedItems,
      requiresCitizenConfirmation: true,
    };
  }

  async chat(
    message: string,
    history: ChatMessage[] = [],
    context?: { lat?: number; lng?: number; language?: 'en' | 'hi' }
  ): Promise<ChatResponse> {
    // 1. Pre-LLM Deterministic Guardrail (Prompt Injection + Clinical Safety + PII/PHI Redaction)
    const guard = guardInput(message);
    if (!guard.ok) {
      return {
        reply:
          guard.refusal ||
          'MediFind is an informational medicine discovery tool and cannot diagnose medical conditions or recommend prescription dosages. Please consult a qualified doctor or pharmacist.',
        isRefusal: true,
        intent: guard.reason === 'HEALTH_DIAGNOSIS_REFUSAL' ? 'GENERAL_HEALTH' : 'OUT_OF_SCOPE',
        confidence: 1.0,
        suggestedAction: 'CONSULT_DOCTOR',
      };
    }

    // 2. Calibrated Intent Routing & Safety Decision (Gemini Decisions API)
    const intent = await extractIntent(guard.sanitized);
    if (intent.intent === 'GENERAL_HEALTH' && intent.refusal) {
      return {
        reply: intent.refusal,
        isRefusal: true,
        intent: 'GENERAL_HEALTH',
        confidence: intent.confidence,
        suggestedAction: 'CONSULT_DOCTOR',
      };
    }

    if (intent.needsClarification && intent.clarifyingQuestion) {
      return {
        reply: intent.clarifyingQuestion,
        isRefusal: false,
        intent: intent.intent,
        confidence: intent.confidence,
        needsClarification: true,
        suggestedAction: 'CLARIFY',
      };
    }

    const userLat = context?.lat ?? 26.8467;
    const userLng = context?.lng ?? 80.9462;
    const sourcesMap = new Map<string, ChatSourceCitation>();
    let basketCandidate: ChatBasketCandidate | undefined;

    const addSource = (name: string, detail: string, updatedAt?: string) => {
      sourcesMap.set(name, {
        name,
        detail,
        updatedAt: updatedAt || new Date().toISOString(),
      });
    };

    const executeTool = async (
      name: string,
      args: Record<string, unknown>
    ): Promise<unknown> => {
      if (name === 'searchMedicines') {
        const q = String(args.query || '').trim();
        const limit = Math.min(Math.max(Number(args.limit) || 5, 1), 10);
        const rows = await medicinesRepository.searchByTrigram(q, limit, 0);
        const ids = rows.map((r) => r.id);
        const [comps, medPacks] = await Promise.all([
          prisma.medicineComposition.findMany({
            where: { medicineId: { in: ids } },
            include: { ingredient: true },
          }),
          prisma.medicine.findMany({
            where: { id: { in: ids } },
            select: { id: true, packSize: true, updatedAt: true },
          }),
        ]);

        const packMap = new Map(medPacks.map((m) => [m.id, m]));
        const formatted = rows.map((r) => {
          const medComps = comps.filter((c) => c.medicineId === r.id);
          const genericLabel = medComps
            .map((c) => `${c.ingredient.innName} ${c.strengthValue}${c.strengthUnit}`)
            .join(' + ');
          return {
            id: r.id,
            brandName: r.brand_name,
            genericLabel,
            isGeneric: r.is_generic,
            isPmbjp: Boolean(r.pmbjp_drug_code),
            pmbjpDrugCode: r.pmbjp_drug_code,
            mrpRupees: r.mrp_paise != null ? `₹${paiseToRupees(r.mrp_paise)}` : null,
            mrpPaise: r.mrp_paise,
            packSize: packMap.get(r.id)?.packSize ?? 10,
            dosageForm: r.dosage_form_name,
            manufacturer: r.manufacturer_name,
          };
        });

        if (formatted[0] && !basketCandidate) {
          basketCandidate = {
            medicineId: formatted[0].id,
            brandName: formatted[0].brandName,
            genericLabel: formatted[0].genericLabel || formatted[0].brandName,
            mrpPaise: formatted[0].mrpPaise ?? 0,
            packSize: formatted[0].packSize,
          };
        }

        addSource(
          'MediFind PostgreSQL Medicine Catalog',
          `Matched ${formatted.length} record(s) for "${q}"`,
          medPacks[0]?.updatedAt.toISOString()
        );
        return { items: formatted };
      }

      if (name === 'getEquivalents') {
        const medicineId = String(args.medicineId || '');
        const eq = await equivalenceService.getAlternatives(medicineId, {
          inStockOnly: false,
          radius_m: 10000,
        });

        if (!basketCandidate) {
          basketCandidate = {
            medicineId: eq.reference.id,
            brandName: eq.reference.brandName,
            genericLabel: eq.reference.compositions
              .map((c) => `${c.ingredientName} ${c.strengthValue}${c.strengthUnit}`)
              .join(' + '),
            mrpPaise: eq.reference.mrpPaise ?? 0,
            packSize: eq.reference.packSize ?? 10,
          };
        }

        addSource(
          'Clinical Equivalence Engine (Rule v1)',
          `Evaluated ${eq.alternatives.length} Tier A/B substitute(s) for ${eq.reference.brandName}`
        );

        const hasOfficial = eq.alternatives.some(
          (a) =>
            a.bestPriceSource === 'PMBJP_CATALOGUE' ||
            a.bestPriceSource === 'NPPA_CEILING'
        );
        if (hasOfficial) {
          addSource(
            'PMBJP / NPPA Official Price Records',
            'Government catalogue & ceiling rates'
          );
        }

        return {
          reference: {
            id: eq.reference.id,
            brandName: eq.reference.brandName,
            mrpRupees: eq.reference.mrpPaise
              ? `₹${paiseToRupees(eq.reference.mrpPaise)}`
              : null,
          },
          alternatives: eq.alternatives.map((a) => ({
            medicineId: a.medicine.id,
            brandName: a.medicine.brandName,
            tier: a.tier,
            isGeneric: a.medicine.isGeneric,
            isPmbjp: Boolean(a.medicine.pmbjpDrugCode),
            bestPriceRupees: a.bestPricePaise
              ? `₹${paiseToRupees(a.bestPricePaise)}`
              : null,
            bestPriceSource: a.bestPriceSource,
            savingsPercentage: a.savingsPercentage,
            inStockPharmaciesCount: a.inStockPharmaciesCount,
            requiresPharmacistConfirmation: a.tier === 'B',
          })),
        };
      }

      if (name === 'findNearbyPharmacies') {
        const medicineId = args.medicineId ? String(args.medicineId) : undefined;
        const lat = typeof args.lat === 'number' ? args.lat : userLat;
        const lng = typeof args.lng === 'number' ? args.lng : userLng;
        const radius_m = Math.min(Math.max(Number(args.radiusMeters) || 10000, 500), 50000);

        const items = await pharmaciesService.getNearby({
          medicineId,
          lat,
          lng,
          radius_m,
          limit: 5,
        });

        addSource(
          'PostGIS Live Pharmacy Inventory',
          `${items.length} pharmacy result(s) within ${(radius_m / 1000).toFixed(1)} km`,
          items[0]?.lastConfirmedAt || undefined
        );

        return {
          items: items.map((p) => ({
            pharmacyId: p.id,
            name: p.name,
            kind: p.kind,
            distanceMeters: p.distanceMeters,
            verifyStatus: p.verifyStatus,
            stockStatus: p.stockStatus,
            priceRupees: p.pricePaise ? `₹${paiseToRupees(p.pricePaise)}` : null,
            freshnessBand: p.freshnessBand,
            lastConfirmedAt: p.lastConfirmedAt,
          })),
        };
      }

      if (name === 'getSchemeInfo') {
        const code = args.schemeCode ? String(args.schemeCode) : undefined;
        if (code) {
          const scheme = await schemesService.getSchemeByCode(code);
          addSource(
            'Government Schemes Directory',
            `${scheme.code} (${scheme.officialUrl})`,
            scheme.lastVerifiedAt
          );
          return scheme;
        }
        const schemes = await schemesService.listSchemes();
        addSource('Government Schemes Directory', `${schemes.length} official schemes`);
        return { schemes };
      }

      return { error: `Unknown tool: ${name}` };
    };

    const systemPrompt = `You are MediFind Assistant, an AI guide over MediFind's live PostgreSQL/PostGIS database for affordable Indian healthcare.
User approximate coordinates for nearby checks (unless user provides a different location): lat=${userLat}, lng=${userLng}.
Preferred response language: ${context?.language === 'hi' || intent.language === 'hi' ? 'Hindi (Devanagari)' : 'English'}.

STRICT CLINICAL & FACTUAL RULES:
1. ALWAYS call the provided database tools (searchMedicines, getEquivalents, findNearbyPharmacies, getSchemeInfo) before answering questions about specific medicines, generic substitutes, rupee prices, nearby pharmacies, or schemes.
2. NEVER invent prices, medicine names, pharmacy stock, or equivalence tiers. Quote ONLY values returned by the tools.
3. NEVER diagnose symptoms, prescribe medicines, or recommend dosages.
4. Clearly note when an alternative is Tier B (pharmacist confirmation required). Tier C is strictly excluded.
5. Always mention the verified data sources used (e.g., MediFind Catalog, PMBJP/NPPA Price Records, PostGIS Pharmacy Inventory) and official portals (janaushadhi.gov.in, pmjay.gov.in) when relevant.`;

    // Sanitize history before passing upstream
    const cleanHistory = history
      .filter((h) => h.content && h.content.trim().length > 0)
      .slice(-6)
      .map((h) => ({
        role: h.role,
        content: maskPii(h.content.slice(0, 500)),
      }));

    // 3. Run Live Function Calling Loop (skipped in test mode for fast deterministic test runs)
    let reply = '';
    let toolsInvoked: string[] = [];
    let usedFallback = false;

    if (this.llm.isConfigured() && process.env.NODE_ENV !== 'test') {
      const fcResult = await this.llm.runFunctionCallingChat({
        userMessage: guard.sanitized,
        history: cleanHistory,
        systemInstruction: systemPrompt,
        tools: CHAT_TOOLS,
        executeTool,
        maxToolRounds: 4,
        temperature: 0.15,
        maxOutputTokens: 768,
      });
      reply = fcResult.reply;
      toolsInvoked = fcResult.toolsInvoked;
      usedFallback = fcResult.usedFallback;
    } else {
      usedFallback = true;
    }

    // 4. Deterministic DB RAG enrichment when running offline or in test mode
    if (usedFallback) {
      if (intent.intent === 'SCHEME_INFO') {
        await executeTool('getSchemeInfo', {
          schemeCode: intent.entities.schemeName === 'PM-JAY' ? 'PMJAY' : 'PMBJP',
        });
        reply = this.llm.offlineFallbackText(guard.sanitized);
      } else if (intent.entities.medicineName) {
        const searchRes = (await executeTool('searchMedicines', {
          query: intent.entities.medicineName,
          limit: 3,
        })) as { items: Array<{ id: string; brandName: string; mrpRupees: string | null }> };

        if (searchRes.items.length > 0) {
          const top = searchRes.items[0];
          const eqRes = (await executeTool('getEquivalents', {
            medicineId: top.id,
          })) as {
            alternatives: Array<{
              brandName: string;
              tier: string;
              bestPriceRupees: string | null;
              savingsPercentage: number | null;
            }>;
          };
          const bestAlt = eqRes.alternatives[0];
          reply = bestAlt
            ? `${top.brandName} (MRP ${top.mrpRupees || 'N/A'}) has verified Tier ${bestAlt.tier} alternative ${bestAlt.brandName} at ${bestAlt.bestPriceRupees || 'catalog rate'}${bestAlt.savingsPercentage ? ` (${bestAlt.savingsPercentage}% savings)` : ''}. Consult your pharmacist before switching.`
            : `Found ${top.brandName} (MRP ${top.mrpRupees || 'N/A'}) in the MediFind database. You can view details or add it to your Smart Medicine Basket Optimizer.`;
        } else {
          reply = this.llm.offlineFallbackText(guard.sanitized);
        }
      } else {
        reply = this.llm.offlineFallbackText(guard.sanitized);
      }
    }

    // 5. Post-generation clinical safety & PII check
    const safeReply = maskPii(reply);
    if (isHealthOrDosingQuery(safeReply) && !safeReply.toLowerCase().includes('cannot diagnose')) {
      return {
        reply:
          'MediFind cannot provide medical diagnoses or dosage instructions. Please consult a qualified doctor or licensed pharmacist.',
        isRefusal: true,
        intent: intent.intent,
        confidence: intent.confidence,
        suggestedAction: 'CONSULT_DOCTOR',
      };
    }

    let suggestedAction = 'EXPLORE_SCHEMES';
    if (basketCandidate) {
      suggestedAction =
        guard.sanitized.toLowerCase().includes('basket') ||
        guard.sanitized.toLowerCase().includes('calculator')
          ? 'ADD_TO_BASKET'
          : 'SEARCH_MEDICINE';
    } else if (intent.intent === 'MEDICINE_LOOKUP' || intent.intent === 'PRICE') {
      suggestedAction = 'SEARCH_MEDICINE';
    } else if (intent.intent === 'NEARBY') {
      suggestedAction = 'FIND_NEARBY';
    }

    return {
      reply: safeReply,
      isRefusal: false,
      intent: intent.intent,
      confidence: intent.confidence,
      suggestedAction,
      sources: Array.from(sourcesMap.values()),
      toolsInvoked,
      basketCandidate,
    };
  }
}

export const aiService = new AiService();
