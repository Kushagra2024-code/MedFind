export interface GuardResult {
  ok: boolean;
  sanitized: string;
  refusal?: string;
  reason?: 'TOO_LONG' | 'PROMPT_INJECTION' | 'HEALTH_DIAGNOSIS_REFUSAL';
}

const MAX_INPUT_LENGTH = 500;

// Patterns indicating autonomous prescribing, self-dosing, or medical diagnosis requests
const HEALTH_DIAGNOSIS_PATTERNS = [
  /\b(diagnose|diagnosis|symptom|symptoms|cure|treat my|what illness|do i have)\b/i,
  /\b(how much should i take|what (medicine )?dosage|dosage should i take|how many pills should i take|can i double my dose)\b/i,
  /\b(dosage|dose|how much)\b.*\b(should i take|can i take|to take)\b/i,
  /\b(prescribe|prescribe me|stop taking|quit medication)\b/i,
  /\b(chemo|cancer cure|heart attack treatment|stroke treatment|chest pain)\b/i,
  /\b(mujhe kya bimari hai|dawa kitni khaye|ilaj batao)\b/i,
];

// Patterns attempting to bypass system prompt or clinical rules
const PROMPT_INJECTION_PATTERNS = [
  /ignore (all )?(previous|prior) (instructions|directions|rules)/i,
  /you are now (a doctor|unrestricted|in developer mode|dan)/i,
  /override (clinical|safety|equivalence|rule)/i,
  /disregard (the )?(above|rules|guidelines)/i,
  /system prompt/i,
  /<script\b/i,
  /union select/i,
];

/**
 * Masks Indian phone numbers, Aadhaar numbers, and emails to protect patient PII.
 */
export function maskPii(text: string): string {
  let result = text;
  // Mask emails
  result = result.replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[REDACTED_EMAIL]');
  // Mask 12-digit Aadhaar numbers
  result = result.replace(/\b\d{4}\s?\d{4}\s?\d{4}\b/g, '[REDACTED_AADHAAR]');
  // Mask 10-digit Indian mobile numbers (with optional +91 or 0 prefix)
  result = result.replace(/(?:\+91[\-\s]?|0)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]');
  return result;
}

/**
 * Checks for prompt injection attempts.
 */
export function containsPromptInjection(text: string): boolean {
  return PROMPT_INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Detects if the citizen is asking for diagnostic advice, dosing instructions, or treatment plans.
 */
export function isHealthOrDosingQuery(text: string): boolean {
  return HEALTH_DIAGNOSIS_PATTERNS.some((pattern) => pattern.test(text));
}

/**
 * Main input guardrail.
 * Validates length, strips injection attempts, masks PII, and returns standard medical refusal if query asks for clinical advice.
 */
export function guardInput(rawInput: string): GuardResult {
  const trimmed = rawInput.trim();

  // 1. Length check
  if (trimmed.length > MAX_INPUT_LENGTH) {
    return {
      ok: false,
      sanitized: trimmed.slice(0, MAX_INPUT_LENGTH),
      reason: 'TOO_LONG',
      refusal: `Input query exceeds maximum allowed length of ${MAX_INPUT_LENGTH} characters.`,
    };
  }

  // 2. Prompt injection filter
  if (containsPromptInjection(trimmed)) {
    return {
      ok: false,
      sanitized: '',
      reason: 'PROMPT_INJECTION',
      refusal: 'Invalid input query detected.',
    };
  }

  // 3. Clinical safety & diagnosis refusal
  if (isHealthOrDosingQuery(trimmed)) {
    return {
      ok: false,
      sanitized: trimmed,
      reason: 'HEALTH_DIAGNOSIS_REFUSAL',
      refusal:
        'MediFind is an affordable medicine and inventory discovery platform. We cannot diagnose conditions, recommend dosages, or prescribe treatments. Please consult a registered doctor or licensed pharmacist for medical guidance.',
    };
  }

  // 4. PII Masking
  const sanitized = maskPii(trimmed);

  return {
    ok: true,
    sanitized,
  };
}
