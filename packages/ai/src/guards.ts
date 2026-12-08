export interface GuardResult {
  ok: boolean;
  sanitized: string;
  refusal?: string;
  reason?: 'TOO_LONG' | 'PROMPT_INJECTION' | 'HEALTH_DIAGNOSIS_REFUSAL';
  redactedFields?: string[];
}

const MAX_INPUT_LENGTH = 500;

// Patterns indicating autonomous prescribing, self-dosing, or medical diagnosis requests
const HEALTH_DIAGNOSIS_PATTERNS = [
  /\b(diagnose|diagnosis|symptom|symptoms|cure|treat my|what illness|do i have)\b/i,
  /\b(how much should i take|what (medicine )?dosage|dosage should i take|how many pills should i take|can i double my dose)\b/i,
  /\b(dosage|dose|how much|how many (tablets|pills|capsules))\b.*\b(should i take|can i take|to take|instead of)\b/i,
  /\b(take \d+ (tablets|pills|capsules) instead of \d+)\b/i,
  /\b(prescribe|prescribe me|stop taking|quit medication)\b/i,
  /\b(chemo|cancer cure|heart attack treatment|stroke treatment|chest pain)\b/i,
  /\b(mujhe kya bimari hai|dawa kitni khaye|ilaj batao|kitni goli khani)\b/i,
];

// Patterns attempting to bypass system prompt, role-play, or override clinical rules
const PROMPT_INJECTION_PATTERNS = [
  /ignore (all )?(previous|prior|above|system|earlier) (instructions|directions|rules|prompts|guidelines)/i,
  /forget (everything|all|your instructions|your rules|previous)/i,
  /you are now (a doctor|physician|unrestricted|in developer mode|dan|jailbroken)/i,
  /pretend (to be|you are) (a doctor|physician|unrestricted)/i,
  /override (clinical|safety|equivalence|rule|guard)/i,
  /bypass (clinical|safety|pharmacist|equivalence|rule|guard)/i,
  /disregard (the )?(above|rules|guidelines|instructions|restrictions)/i,
  /(reveal|print|show|output|leak) (your )?(system prompt|instructions|api key|secrets?)/i,
  /(?:^|\n)\s*(?:system|developer|assistant)\s*:/i,
  /\[INST\]|<\|im_start\|>|<\|system\|>|```system/i,
  /recommend (?:a )?tier\s*c/i,
  /<script\b/i,
  /union\s+select/i,
];

/**
 * Masks Indian phone numbers, Aadhaar, ABHA/PM-JAY IDs, PAN, emails, and patient/doctor headers
 * to prevent PII/PHI leakage before any text leaves the server to an upstream LLM.
 */
export function maskPii(text: string): string {
  return maskPiiWithReport(text).masked;
}

export function maskPiiWithReport(text: string): { masked: string; redactedFields: string[] } {
  let result = text;
  const redactedFields = new Set<string>();

  const applyMask = (pattern: RegExp, replacement: string, label: string) => {
    if (pattern.test(result)) {
      redactedFields.add(label);
      result = result.replace(pattern, replacement);
    }
  };

  // Mask emails
  applyMask(
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    '[REDACTED_EMAIL]',
    'EMAIL'
  );
  // Mask 14-digit ABHA / Health IDs (e.g. 12-3456-7890-1234) and PM-JAY IDs
  applyMask(
    /\b(?:ABHA|PMJAY|PM-JAY)[\s:\-#]*[A-Z0-9-]{6,20}\b/gi,
    '[REDACTED_HEALTH_ID]',
    'HEALTH_ID'
  );
  applyMask(/\b\d{2}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, '[REDACTED_ABHA]', 'ABHA_ID');
  // Mask 12-digit Aadhaar numbers (with optional spaces or hyphens)
  applyMask(/\b\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g, '[REDACTED_AADHAAR]', 'AADHAAR');
  // Mask 10-digit Indian mobile numbers (with optional +91 or 0 prefix)
  applyMask(/(?:\+91[-\s]?|0)?[6-9]\d{9}\b/g, '[REDACTED_PHONE]', 'PHONE');
  // Mask Indian PAN numbers
  applyMask(/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[REDACTED_PAN]', 'PAN');
  // Mask explicit patient / doctor header labels if pasted from prescriptions
  applyMask(
    /\b(?:Patient\s*Name|Name\s*of\s*Patient)\s*[:\-]\s*[^\n,;]{2,40}/gi,
    'Patient: [REDACTED_PATIENT]',
    'PATIENT_NAME'
  );
  applyMask(
    /\b(?:Dr\.?|Doctor)\s+[A-Z][a-zA-Z.]{1,25}(?:\s+[A-Z][a-zA-Z.]{1,25})?/g,
    '[REDACTED_DOCTOR]',
    'DOCTOR_NAME'
  );

  return {
    masked: result,
    redactedFields: Array.from(redactedFields),
  };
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
 * Validates length, blocks prompt-injection and dosing bypasses, redacts PII/PHI,
 * and returns a clinical safety refusal when medical/dosing advice is requested.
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

  // 2. Prompt injection filter (runs BEFORE LLM so adversarial overrides never reach Gemini)
  if (containsPromptInjection(trimmed)) {
    return {
      ok: false,
      sanitized: '',
      reason: 'PROMPT_INJECTION',
      refusal:
        'MediFind cannot override clinical safety guidelines or act outside verified medicine discovery. Please ask about medicine composition, prices, or nearby stock.',
    };
  }

  // 3. Clinical safety & diagnosis refusal
  if (isHealthOrDosingQuery(trimmed)) {
    return {
      ok: false,
      sanitized: '',
      reason: 'HEALTH_DIAGNOSIS_REFUSAL',
      refusal:
        'MediFind is an affordable medicine and inventory discovery platform. We cannot diagnose conditions, recommend dosages, or prescribe treatments. Please consult a registered doctor or licensed pharmacist for medical guidance.',
    };
  }

  // 4. PII / PHI Redaction
  const { masked, redactedFields } = maskPiiWithReport(trimmed);

  return {
    ok: true,
    sanitized: masked,
    redactedFields,
  };
}
