/**
 * Groq AI Client for Service Request Triage
 *
 * This module integrates with Groq's free-tier API using openai/gpt-oss-20b
 * to automatically categorize and prioritize service requests.
 *
 * ⭐ SESSION 5 EXERCISE: Students will implement the triageServiceRequest function
 * using the /ImplementFeature workflow command.
 *
 * Setup:
 * 1. Sign up at https://console.groq.com (free, no credit card)
 * 2. Create an API key
 * 3. Add to .env.local: GROQ_API_KEY=gsk_...
 */

import Groq, { AuthenticationError, PermissionDeniedError } from 'groq-sdk';
import { z } from 'zod';
import { cacheTriage, getCachedTriage } from '@/lib/triage-cache';
import { CATEGORIES, PRIORITIES, SKILL_LEVELS, TriageOutcome } from '@/types';

// The model sometimes varies the case or padding of an otherwise valid value
function lenientEnum<const T extends readonly [string, ...string[]]>(values: T) {
  return z.preprocess(
    (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
    z.enum(values)
  );
}

const triageReplySchema = z.object({
  category: lenientEnum(CATEGORIES),
  priority: lenientEnum(PRIORITIES),
  skillLevel: lenientEnum(SKILL_LEVELS),
  suggestedResponse: z.string().trim().min(1),
  reasoning: z.string().trim().min(1),
  // A bad confidence must not discard an otherwise usable result
  confidence: z.number().int().min(0).max(100).nullable().catch(null),
});

let groqClient: Groq | null = null;

// Leaves `name` as "Error": the single triage route sends the stack to the client
class MissingApiKeyError extends Error {}

/** True for failures that retrying can't fix: no API key, or Groq refusing it. */
export function isAiServiceUnavailableError(error: unknown): boolean {
  return (
    error instanceof MissingApiKeyError ||
    error instanceof AuthenticationError ||
    error instanceof PermissionDeniedError
  );
}

function getGroqClient(): Groq {
  if (!groqClient) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new MissingApiKeyError(
        'GROQ_API_KEY not set. Get your free key at https://console.groq.com'
      );
    }
    groqClient = new Groq({ apiKey });
  }
  return groqClient;
}

/**
 * Triage a service request using AI
 *
 * Takes a service request description and returns:
 * - category: electrical, plumbing, hvac, structural, safety, general
 * - priority: emergency, urgent, routine, low
 * - skillLevel: junior, mid, senior, specialist
 * - suggestedResponse: Customer-friendly acknowledgment
 * - reasoning: Why the AI made this categorization
 * - confidence: integer 0-100, or null if the AI gave no valid value
 *
 * Identical descriptions are served from the cache (`cached: true`).
 * Throws if the AI reply fails validation; only valid results are cached.
 *
 * Uses Groq's openai/gpt-oss-20b (limits: https://console.groq.com/settings/limits)
 * `options` apply to the Groq request; the SDK defaults are used without them.
 */
export async function triageServiceRequest(
  description: string,
  options?: { signal?: AbortSignal; timeout?: number; maxRetries?: number }
): Promise<TriageOutcome> {
  const cachedResult = getCachedTriage(description);
  if (cachedResult) {
    return { result: cachedResult, cached: true };
  }

  const groq = getGroqClient();

  const completion = await groq.chat.completions.create({
    messages: [
      {
        role: 'system',
        content: `You are a field service triage assistant for a facilities management company. Analyze incoming service requests and classify them.

Return a JSON object with these fields:
- "category": one of "electrical", "plumbing", "hvac", "structural", "safety", "general"
- "priority": one of "emergency" (immediate danger/code violation), "urgent" (affects operations, needs same-day), "routine" (scheduled maintenance ok), "low" (can be planned)
- "skillLevel": one of "junior" (basic tasks), "mid" (standard repairs), "senior" (complex diagnostics), "specialist" (licensed/certified required)
- "suggestedResponse": A professional, empathetic customer acknowledgment message (2-3 sentences)
- "reasoning": Brief explanation of why you chose this categorization (1-2 sentences)
- "confidence": how confident you are in this classification, as an integer from 0 to 100 (for example 85, never a fraction such as 0.85)

Consider safety implications, code compliance, business impact, and technical complexity.`,
      },
      {
        role: 'user',
        content: `Triage this service request:\n\n${description}`,
      },
    ],
    model: 'openai/gpt-oss-20b',
    temperature: 0.3,
    max_tokens: 500,
    response_format: { type: 'json_object' },
  }, options);

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error('No response from AI model');
  }

  const reply = triageReplySchema.safeParse(JSON.parse(content));
  if (!reply.success) {
    // Log the details here: the route sends error messages to the client
    console.error('Invalid triage reply:', reply.error.issues);
    throw new Error('AI returned an unusable triage result. Please try again.');
  }

  cacheTriage(description, reply.data);

  return { result: reply.data, cached: false };
}
