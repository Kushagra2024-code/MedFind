import {
  GeminiProvider,
  extractIntent,
  generatePlainLanguageExplanation,
  guardInput,
  IntentResult,
  ExplanationInput,
} from '@medifind/ai';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatResponse {
  reply: string;
  isRefusal: boolean;
  intent?: string;
  suggestedAction?: string;
}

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

  async chat(message: string, _history: ChatMessage[] = []): Promise<ChatResponse> {
    // 1. Mandatory Clinical Safety Guard
    const guard = guardInput(message);
    if (!guard.ok) {
      return {
        reply:
          guard.refusal ||
          'MediFind is an informational medicine discovery tool and cannot diagnose medical conditions or recommend prescription dosages. Please consult a qualified doctor or pharmacist.',
        isRefusal: true,
        intent: 'GENERAL_HEALTH_REFUSAL',
        suggestedAction: 'CONSULT_DOCTOR',
      };
    }

    // 2. Intent extraction to check for structured routing
    const intent = await extractIntent(guard.sanitized);
    if (intent.intent === 'GENERAL_HEALTH' && intent.refusal) {
      return {
        reply: intent.refusal,
        isRefusal: true,
        intent: 'GENERAL_HEALTH',
        suggestedAction: 'CONSULT_DOCTOR',
      };
    }

    // 3. Grounded Scheme & Platform Assistant
    const systemPrompt = `You are MediFind Assistant, an AI guide for the Indian public healthcare discovery platform MediFind.
Your purpose is to help citizens understand:
1. Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP) and Jan Aushadhi Kendras (providing 50-90% cheaper generic medicines).
2. Ayushman Bharat PM-JAY (health assurance up to ₹5 lakh per eligible family per year).
3. State medicine schemes like UP Free Drug Distribution Scheme.
4. How medicine equivalence tiers work (Tier A: bioequivalent identical composition; Tier B: clinically similar form/release; Tier C: different/incompatible, strictly never substituted).
5. How to search and compare medicine prices in rupees (₹).

STRICT RULES:
- Never prescribe medication or suggest dosages.
- Never claim a citizen is definitively eligible for a scheme; direct them to check the official checklist.
- Be polite, concise, and helpful.
- Support both English and Hindi.
- Always include official website references (e.g. janaushadhi.gov.in, pmjay.gov.in) when discussing schemes.`;

    const reply = await this.llm.generateText(
      `User Question: "${guard.sanitized}"\nProvide a clear, helpful response adhering strictly to your rules.`,
      {
        systemInstruction: systemPrompt,
        temperature: 0.2,
        maxOutputTokens: 512,
      }
    );

    return {
      reply,
      isRefusal: false,
      intent: intent.intent,
      suggestedAction:
        intent.intent === 'MEDICINE_LOOKUP' ? 'SEARCH_MEDICINE' : 'EXPLORE_SCHEMES',
    };
  }
}

export const aiService = new AiService();
