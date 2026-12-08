import { GoogleGenAI, Interactions } from '@google/genai';
import { env } from '@medifind/config';

export interface LlmOptions {
  temperature?: number;
  maxOutputTokens?: number;
  systemInstruction?: string;
  throwOnError?: boolean;
}

export interface FunctionToolDeclaration {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface FunctionCallingChatParams {
  userMessage: string;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  systemInstruction: string;
  tools: FunctionToolDeclaration[];
  executeTool: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  maxToolRounds?: number;
  temperature?: number;
  maxOutputTokens?: number;
}

export interface FunctionCallingChatResult {
  reply: string;
  toolsInvoked: string[];
  usedFallback: boolean;
}

export interface DecisionQuestionInput {
  [key: string]:
    | {
        type: 'noul';
        instructions: string;
      }
    | {
        type: 'choice';
        instructions: string;
        criteria: Record<string, string>;
      };
}

export type DecisionAnswersMap = Record<
  string,
  | { type: 'noul'; noul: number; confidence: number }
  | { type: 'choice'; choice: string; confidence: number; probabilities: Record<string, number> }
>;

export interface LlmProvider {
  isConfigured(): boolean;
  generateText(prompt: string, options?: LlmOptions): Promise<string>;
  generateStructured<T>(
    prompt: string,
    schema: Record<string, unknown> | string,
    options?: LlmOptions
  ): Promise<T>;
  generateMultimodalStructured<T>(params: {
    textPrompt: string;
    imageBase64: string;
    mimeType: string;
    schema: Record<string, unknown>;
    systemInstruction?: string;
  }): Promise<T>;
  decide(
    input: string,
    questions: DecisionQuestionInput,
    timeoutMs?: number
  ): Promise<DecisionAnswersMap | null>;
  runFunctionCallingChat(params: FunctionCallingChatParams): Promise<FunctionCallingChatResult>;
}

export class GeminiProvider implements LlmProvider {
  private client: GoogleGenAI | null = null;
  private modelName: string;

  constructor(apiKey?: string, modelName?: string) {
    const key = apiKey || env.GEMINI_API_KEY;
    const requestedModel = modelName || env.GEMINI_MODEL || 'gemini-4-hydrogen';
    // Guard against legacy/deprecated model identifiers in env
    this.modelName =
      requestedModel.startsWith('gemini-1.') ||
      requestedModel.startsWith('gemini-2.')
        ? 'gemini-4-hydrogen'
        : requestedModel;

    if (key && key.trim() !== '') {
      // Opt into v1beta to enable both Interactions API and Decisions API (gemini-decision-1)
      this.client = new GoogleGenAI({ apiKey: key.trim(), apiVersion: 'v1beta' });
    }
  }

  isConfigured(): boolean {
    return this.client !== null;
  }

  private async createInteractionWithFallback(
    body: Omit<Record<string, unknown>, 'model'>,
    timeoutMs = 18000
  ): Promise<Interactions.Interaction> {
    if (!this.client) {
      throw new Error('Gemini client is not configured');
    }

    const candidates =
      this.modelName === 'gemini-3.5-flash-lite'
        ? [{ model: this.modelName, timeout: timeoutMs }]
        : [
            { model: this.modelName, timeout: Math.min(timeoutMs, 8000) },
            { model: 'gemini-3.5-flash-lite', timeout: timeoutMs },
          ];

    let lastErr: unknown;
    for (const candidate of candidates) {
      try {
        return (await this.client.interactions.create(
          { ...body, model: candidate.model } as any,
          {
            timeout_ms: candidate.timeout,
            retries: { strategy: 'none' },
          } as any
        )) as Interactions.Interaction;
      } catch (err: any) {
        lastErr = err;
        const status = err?.status ?? err?.statusCode;
        const msg = String(err?.message || '');
        const isTransient =
          status === 503 ||
          status === 429 ||
          status === 504 ||
          err?.name === 'APIConnectionTimeoutError' ||
          /timeout|timed out|aborted|service_unavailable|high demand/i.test(msg);
        if (isTransient) {
          continue;
        }
        throw err;
      }
    }
    throw lastErr;
  }

  async generateText(prompt: string, options?: LlmOptions): Promise<string> {
    if (!this.client) {
      if (options?.throwOnError) {
        throw new Error('GEMINI_API_KEY not configured');
      }
      return this.offlineFallbackText(prompt);
    }

    try {
      const response = await this.createInteractionWithFallback({
        input: prompt,
        system_instruction: options?.systemInstruction,
        store: false,
        generation_config: {
          temperature: options?.temperature ?? 0.1,
          max_output_tokens: options?.maxOutputTokens ?? 1024,
        },
      });

      const text = response.output_text?.trim();
      if (!text && options?.throwOnError) {
        throw new Error('Empty Gemini output_text');
      }
      return text || this.offlineFallbackText(prompt);
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Gemini Interactions call failed, falling back to offline handler:', err);
      if (options?.throwOnError) {
        throw err;
      }
      return this.offlineFallbackText(prompt);
    }
  }

  async generateStructured<T>(
    prompt: string,
    schema: Record<string, unknown> | string,
    options?: LlmOptions
  ): Promise<T> {
    if (!this.client) {
      return this.offlineFallbackStructured<T>(prompt);
    }

    try {
      const responseFormat =
        typeof schema === 'object'
          ? {
              type: 'text' as const,
              mime_type: 'application/json',
              schema,
            }
          : {
              type: 'text' as const,
              mime_type: 'application/json',
            };

      const fullPrompt =
        typeof schema === 'string'
          ? `${prompt}\n\nRespond ONLY with raw JSON matching:\n${schema}`
          : prompt;

      const response = await this.createInteractionWithFallback({
        input: fullPrompt,
        system_instruction: options?.systemInstruction,
        response_format: responseFormat,
        store: false,
        generation_config: {
          temperature: options?.temperature ?? 0.0,
          max_output_tokens: options?.maxOutputTokens ?? 1024,
        },
      });

      const raw = (response.output_text || '').trim();
      const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      return JSON.parse(cleaned) as T;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Gemini structured Interactions call failed, falling back:', err);
      return this.offlineFallbackStructured<T>(prompt);
    }
  }

  async generateMultimodalStructured<T>(params: {
    textPrompt: string;
    imageBase64: string;
    mimeType: string;
    schema: Record<string, unknown>;
    systemInstruction?: string;
  }): Promise<T> {
    if (!this.client) {
      throw new Error('GEMINI_API_KEY is not configured for multimodal extraction');
    }

    const response = await this.createInteractionWithFallback(
      {
        system_instruction: params.systemInstruction,
        input: [
          {
            type: 'text',
            text: params.textPrompt,
          },
          {
            type: 'image',
            data: params.imageBase64,
            mime_type: params.mimeType,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: params.schema,
        },
        store: false,
        generation_config: {
          temperature: 0.0,
          max_output_tokens: 1500,
        },
      },
      15000
    );

    const raw = (response.output_text || '').trim();
    const cleaned = raw.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned) as T;
  }

  /**
   * Calibrated closed-ended classification and safety gating via Gemini Decisions API (`gemini-decision-1`).
   */
  async decide(
    input: string,
    questions: DecisionQuestionInput,
    timeoutMs = 2000
  ): Promise<DecisionAnswersMap | null> {
    if (!this.client) {
      return null;
    }

    try {
      const decisionPromise = this.client.decisions.create({
        model: 'gemini-decision-1',
        input,
        questions: questions as any,
      });

      const timeoutPromise = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), timeoutMs)
      );

      const res = await Promise.race([decisionPromise, timeoutPromise]);
      if (!res || !res.answers) {
        return null;
      }

      return res.answers as unknown as DecisionAnswersMap;
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Gemini Decisions API failed, using local classifier:', err);
      return null;
    }
  }

  /**
   * Multi-turn function calling chat over verified PostgreSQL / PostGIS services.
   */
  async runFunctionCallingChat(
    params: FunctionCallingChatParams
  ): Promise<FunctionCallingChatResult> {
    if (!this.client) {
      return {
        reply: this.offlineFallbackText(params.userMessage),
        toolsInvoked: [],
        usedFallback: true,
      };
    }

    const historySteps: Interactions.Step[] = (params.history || [])
      .slice(-8)
      .map((msg) =>
        msg.role === 'user'
          ? {
              type: 'user_input' as const,
              content: [{ type: 'text' as const, text: msg.content }],
            }
          : {
              type: 'model_output' as const,
              content: [{ type: 'text' as const, text: msg.content }],
            }
      );

    historySteps.push({
      type: 'user_input',
      content: [{ type: 'text', text: params.userMessage }],
    });

    const toolDefs = params.tools.map((t) => ({
      type: 'function' as const,
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    }));

    const toolsInvoked: string[] = [];
    const maxRounds = params.maxToolRounds ?? 4;

    try {
      for (let round = 0; round < maxRounds; round++) {
        const response = await this.createInteractionWithFallback({
          input: historySteps,
          system_instruction: params.systemInstruction,
          tools: toolDefs,
          store: false,
          generation_config: {
            temperature: params.temperature ?? 0.15,
            max_output_tokens: params.maxOutputTokens ?? 768,
          },
        });

        const steps = response.steps || [];
        historySteps.push(...steps);

        const functionCalls = steps.filter(
          (s): s is Interactions.FunctionCallStep => s.type === 'function_call'
        );

        if (functionCalls.length === 0) {
          const text =
            response.output_text?.trim() || this.offlineFallbackText(params.userMessage);
          return {
            reply: text,
            toolsInvoked,
            usedFallback: false,
          };
        }

        for (const call of functionCalls) {
          toolsInvoked.push(call.name);
          let toolResult: unknown;
          try {
            toolResult = await params.executeTool(
              call.name,
              (call.arguments as Record<string, unknown>) || {}
            );
          } catch (toolErr: any) {
            toolResult = { error: toolErr?.message || 'Tool execution failed' };
          }

          historySteps.push({
            type: 'function_result',
            name: call.name,
            call_id: call.id,
            result: JSON.stringify(toolResult),
          });
        }
      }

      // Final synthesis pass if maxRounds reached after tool results
      const finalRes = await this.createInteractionWithFallback({
        input: historySteps,
        system_instruction: params.systemInstruction,
        store: false,
        generation_config: {
          temperature: params.temperature ?? 0.15,
          max_output_tokens: params.maxOutputTokens ?? 768,
        },
      });

      return {
        reply:
          finalRes.output_text?.trim() || this.offlineFallbackText(params.userMessage),
        toolsInvoked,
        usedFallback: false,
      };
    } catch (err) {
      // eslint-disable-next-line no-console
      console.warn('Gemini function calling failed, falling back:', err);
      return {
        reply: this.offlineFallbackText(params.userMessage),
        toolsInvoked,
        usedFallback: true,
      };
    }
  }

  offlineFallbackText(prompt: string): string {
    const lower = prompt.toLowerCase();
    if (lower.includes('explain why')) {
      return 'This medicine contains the exact active ingredient, strength, and form. Always consult your doctor or pharmacist before switching.';
    }
    if (
      lower.includes('jan aushadhi') ||
      lower.includes('janaushadhi') ||
      lower.includes('pmbjp')
    ) {
      return 'Pradhan Mantri Bhartiya Janaushadhi Pariyojana (PMBJP) Kendras supply quality generic medicines typically 50% to 90% cheaper than branded equivalents. You can search any medicine on MediFind to check its PMBJP rate and find verified nearby Kendras (official portal: janaushadhi.gov.in).';
    }
    if (
      lower.includes('pm-jay') ||
      lower.includes('pmjay') ||
      lower.includes('ayushman')
    ) {
      return 'Ayushman Bharat PM-JAY provides cashless secondary and tertiary hospitalisation cover up to ₹5 lakh per eligible family per year. Please check your eligibility checklist on the Schemes page or at pmjay.gov.in.';
    }
    if (
      lower.includes('tier') ||
      lower.includes('equivalent') ||
      lower.includes('substitute') ||
      lower.includes('generic')
    ) {
      return 'MediFind classifies substitutes strictly: Tier A has the exact active ingredient, salt, strength, dosage form, and release profile with pharmacist review; Tier B is clinically similar (e.g., tablet vs capsule) requiring pharmacist confirmation; Tier C (different drug/strength/NTI mismatch) is never recommended.';
    }
    return 'MediFind helps you discover verified bioequivalent generic medicines, compare official PMBJP/NPPA prices in ₹, and check nearby pharmacy stock. Please consult a doctor or licensed pharmacist for medical or dosing advice.';
  }

  private offlineFallbackStructured<T>(prompt: string): T {
    const lower = prompt.toLowerCase();
    if (lower.includes('intent')) {
      if (
        lower.includes('scheme') ||
        lower.includes('pmjay') ||
        lower.includes('pm-jay') ||
        lower.includes('yojana') ||
        lower.includes('ayushman') ||
        lower.includes('jan aushadhi') ||
        lower.includes('janaushadhi') ||
        lower.includes('pmbjp')
      ) {
        return {
          intent: 'SCHEME_INFO',
          entities: {
            schemeName:
              lower.includes('pmjay') || lower.includes('ayushman')
                ? 'PM-JAY'
                : 'PMBJP',
          },
          confidence: 0.9,
          language: 'en',
        } as unknown as T;
      }
      if (lower.includes('price') || lower.includes('cost') || lower.includes('kitna')) {
        return {
          intent: 'PRICE',
          entities: { medicineName: this.extractFirstWord(lower) },
          confidence: 0.9,
          language: 'en',
        } as unknown as T;
      }
      if (
        lower.includes('near') ||
        lower.includes('kahan') ||
        lower.includes('pharmacy') ||
        lower.includes('kendra')
      ) {
        return {
          intent: 'NEARBY',
          entities: { medicineName: this.extractFirstWord(lower) },
          confidence: 0.9,
          language: 'en',
        } as unknown as T;
      }
      return {
        intent: 'MEDICINE_LOOKUP',
        entities: { medicineName: this.extractFirstWord(lower) },
        confidence: 0.85,
        language: 'en',
      } as unknown as T;
    }

    return {} as T;
  }

  private extractFirstWord(str: string): string {
    const tokens = str
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(
        (t) =>
          t.length > 2 &&
          !['what', 'where', 'find', 'the', 'is', 'for', 'near', 'me', 'price'].includes(t)
      );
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
