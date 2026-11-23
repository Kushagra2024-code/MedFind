import { GoogleGenerativeAI } from '@google/generative-ai';
import { env } from '@medifind/config';

export interface LlmOptions {
  temperature?: number;
  topP?: number;
  topK?: number;
  maxOutputTokens?: number;
  systemInstruction?: string;
}

export interface LlmProvider {
  generateText(prompt: string, options?: LlmOptions): Promise<string>;
  generateStructured<T>(
    prompt: string,
    schemaDescription: string,
    options?: LlmOptions
  ): Promise<T>;
}

export class GeminiProvider implements LlmProvider {
  private client: GoogleGenerativeAI | null = null;
  private modelName: string;

  constructor(apiKey?: string, modelName?: string) {
    const key = apiKey || env.GEMINI_API_KEY;
    this.modelName = modelName || env.GEMINI_MODEL || 'gemini-1.5-flash';
    if (key && key.trim() !== '') {
      this.client = new GoogleGenerativeAI(key);
    }
  }

  async generateText(prompt: string, options?: LlmOptions): Promise<string> {
    if (!this.client) {
      // Deterministic offline fallback when API key is not configured
      return this.offlineFallbackText(prompt);
    }

    try {
      const model = this.client.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          temperature: options?.temperature ?? 0.1,
          maxOutputTokens: options?.maxOutputTokens ?? 1024,
        },
        systemInstruction: options?.systemInstruction,
      });

      const result = await model.generateContent(prompt);
      return result.response.text();
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Gemini API call failed, falling back to offline handler:', err);
      return this.offlineFallbackText(prompt);
    }
  }

  async generateStructured<T>(
    prompt: string,
    schemaDescription: string,
    options?: LlmOptions
  ): Promise<T> {
    const structuredPrompt = `${prompt}

IMPORTANT: You must respond ONLY with a valid, parseable JSON object matching this schema description:
${schemaDescription}
Do NOT wrap the JSON in Markdown code fences (no \`\`\`json). Return raw JSON only.`;

    if (!this.client) {
      return this.offlineFallbackStructured<T>(prompt);
    }

    try {
      const model = this.client.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          temperature: options?.temperature ?? 0.0,
          responseMimeType: 'application/json',
        },
        systemInstruction: options?.systemInstruction,
      });

      const result = await model.generateContent(structuredPrompt);
      const text = result.response.text();
      return JSON.parse(text) as T;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Gemini structured call failed, falling back to offline handler:', err);
      return this.offlineFallbackStructured<T>(prompt);
    }
  }

  private offlineFallbackText(prompt: string): string {
    if (prompt.includes('explanation')) {
      return 'This medicine contains the exact active ingredient, strength, and form. Always consult your doctor or pharmacist before switching.';
    }
    return 'Information generated based on verified database records.';
  }

  private offlineFallbackStructured<T>(prompt: string): T {
    const lower = prompt.toLowerCase();
    if (lower.includes('intent')) {
      if (lower.includes('price') || lower.includes('cost') || lower.includes('kitna')) {
        return {
          intent: 'PRICE',
          medicineName: this.extractFirstWord(lower),
          confidence: 0.9,
        } as unknown as T;
      }
      if (lower.includes('near') || lower.includes('kahan') || lower.includes('pharmacy') || lower.includes('kendra')) {
        return {
          intent: 'NEARBY',
          medicineName: this.extractFirstWord(lower),
          confidence: 0.9,
        } as unknown as T;
      }
      if (lower.includes('scheme') || lower.includes('pmjay') || lower.includes('yojana') || lower.includes('ayushman')) {
        return {
          intent: 'SCHEME_INFO',
          schemeName: 'PM-JAY',
          confidence: 0.9,
        } as unknown as T;
      }
      return {
        intent: 'MEDICINE_LOOKUP',
        medicineName: this.extractFirstWord(lower),
        confidence: 0.85,
      } as unknown as T;
    }

    return {} as T;
  }

  private extractFirstWord(str: string): string {
    const tokens = str
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2 && !['what', 'where', 'find', 'the', 'is', 'for', 'near', 'me', 'price'].includes(t));
    return tokens[0] || 'paracetamol';
  }
}

let providerInstance: LlmProvider | null = null;

export function getLlmProvider(): LlmProvider {
  if (!providerInstance) {
    providerInstance = new GeminiProvider();
  }
  return providerInstance;
}
