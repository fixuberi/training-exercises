import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiResponse, BatchTriageItem } from '@/types';

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock('groq-sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('groq-sdk')>()),
  default: class {
    chat = { completions: { create } };
  },
}));

const REPLY = {
  category: 'plumbing',
  priority: 'urgent',
  skillLevel: 'mid',
  suggestedResponse: 'We are on it.',
  reasoning: 'Leak.',
  confidence: 80,
};

interface CreateParams {
  messages: { content: string }[];
}

function completion(reply: object) {
  return { choices: [{ message: { content: JSON.stringify(reply) } }] };
}

function descriptionOf(params: CreateParams): string {
  return params.messages[1].content.split('\n\n')[1];
}

function echo(params: CreateParams) {
  return completion({ ...REPLY, reasoning: descriptionOf(params) });
}

// A fresh module graph per test empties the triage cache and the Groq client
async function post(body: unknown, signal?: AbortSignal) {
  const { POST } = await import('./route');
  const response = await POST(
    new NextRequest('http://localhost/api/ai/triage/batch', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
      signal,
    })
  );
  const json: ApiResponse<BatchTriageItem[]> = await response.json();
  return { status: response.status, json };
}

const items = (count: number) => Array.from({ length: count }, (_, i) => `item ${i}`);

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('GROQ_API_KEY', 'test-key');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  create.mockReset();
  create.mockImplementation(async (params: CreateParams) => echo(params));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('POST /api/ai/triage/batch: results', () => {
  it('returns results in input order', async () => {
    const { status, json } = await post({ descriptions: ['  first ', 'second', 'third'] });
    expect(status).toBe(200);
    expect(json.success).toBe(true);
    expect(json.data).toEqual(
      ['first', 'second', 'third'].map((reasoning) => ({
        success: true,
        data: { ...REPLY, reasoning },
        cached: false,
      }))
    );
  });

  it('continues past a failed item without leaking its error', async () => {
    create.mockImplementation(async (params: CreateParams) => {
      if (descriptionOf(params) === 'bad') throw new Error('secret gsk_leak');
      return echo(params);
    });
    const { status, json } = await post({ descriptions: ['one', 'bad', 'three'] });
    expect(status).toBe(200);
    expect(json.data?.map((item) => item.success)).toEqual([true, false, true]);
    expect(json.data?.[1]).toEqual({
      success: false,
      error: 'Could not triage this description. Please try again.',
    });
    expect(JSON.stringify(json)).not.toContain('secret');
    expect(console.error).toHaveBeenCalled();
  });

  it('calls Groq once for duplicate descriptions', async () => {
    const { json } = await post({ descriptions: ['Leaking tap', ' leaking   TAP '] });
    expect(create).toHaveBeenCalledTimes(1);
    expect(json.data?.map((item) => item.success && item.cached)).toEqual([false, true]);
  });

  it('runs items one at a time', async () => {
    let running = 0;
    let peak = 0;
    create.mockImplementation(async (params: CreateParams) => {
      peak = Math.max(peak, ++running);
      await new Promise((resolve) => setTimeout(resolve, 5));
      running--;
      return echo(params);
    });
    await post({ descriptions: items(4) });
    expect(create).toHaveBeenCalledTimes(4);
    expect(peak).toBe(1);
  });

  it.each([1, 10])('accepts %i items', async (count) => {
    const { status, json } = await post({ descriptions: items(count) });
    expect(status).toBe(200);
    expect(json.data).toHaveLength(count);
  });
});

describe('POST /api/ai/triage/batch: validation', () => {
  it.each([
    [{}, 'descriptions', 'Descriptions are required'],
    [{ descriptions: 'leak' }, 'descriptions', 'Descriptions must be an array'],
    [{ descriptions: [] }, 'descriptions', 'At least one description is required'],
    [{ descriptions: items(11) }, 'descriptions', 'Too many descriptions (max 10)'],
    [{ descriptions: ['a', 'b', 'c', '   '] }, 'descriptions.3', 'Description is required'],
    [{ descriptions: ['a', 5] }, 'descriptions.1', 'Description must be a string'],
    [
      { descriptions: ['x'.repeat(5001)] },
      'descriptions.0',
      'Description too long (max 5000 characters)',
    ],
    [[], '', 'Request body must be a JSON object'],
    ['{not json', '', 'Invalid JSON in request body'],
  ])('rejects %j', async (body, path, message) => {
    const { status, json } = await post(body);
    expect(status).toBe(400);
    expect(json).toEqual({ success: false, error: message, issues: [{ path, message }] });
    expect(create).not.toHaveBeenCalled();
  });

  it('returns a generic 500 on an unexpected error', async () => {
    const { batchTriageRequestSchema } = await import('@/lib/triage-request');
    vi.spyOn(batchTriageRequestSchema, 'safeParse').mockImplementation(() => {
      throw new Error('secret');
    });
    const { status, json } = await post({ descriptions: ['a'] });
    expect(status).toBe(500);
    expect(json).toEqual({ success: false, error: 'Batch triage failed. Please try again.' });
  });
});

const UNAVAILABLE = {
  success: false,
  error: 'The AI service is unavailable. Please contact support.',
};
const ITEM_FAILED = {
  success: false,
  error: 'Could not triage this description. Please try again.',
};

describe('POST /api/ai/triage/batch: AI service unavailable', () => {
  it('fails every item without calling Groq when the key is missing', async () => {
    vi.stubEnv('GROQ_API_KEY', '');
    const { status, json } = await post({ descriptions: items(3) });
    expect(status).toBe(200);
    expect(json).toEqual({ success: true, data: [UNAVAILABLE, UNAVAILABLE, UNAVAILABLE] });
    expect(create).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it.each([401, 403])('stops after a %i and keeps earlier results', async (code) => {
    const { APIError } = await import('groq-sdk');
    create
      .mockImplementationOnce(async (params: CreateParams) => echo(params))
      .mockRejectedValue(APIError.generate(code, undefined, 'secret gsk_leak', {}));
    const { status, json } = await post({ descriptions: ['one', 'two', 'three'] });
    expect(status).toBe(200);
    expect(json.data).toEqual([
      { success: true, data: { ...REPLY, reasoning: 'one' }, cached: false },
      UNAVAILABLE,
      UNAVAILABLE,
    ]);
    expect(create).toHaveBeenCalledTimes(2);
    expect(JSON.stringify(json)).not.toContain('secret');
  });
});

describe('POST /api/ai/triage/batch: limits', () => {
  it('passes the signal, timeout and retry limit to Groq', async () => {
    await post({ descriptions: ['a'] });
    expect(create.mock.calls[0][1]).toEqual({
      signal: expect.any(AbortSignal),
      timeout: 15_000,
      maxRetries: 1,
    });
  });

  it('stops calling Groq once the request is aborted', async () => {
    const controller = new AbortController();
    let inFlight: AbortSignal | undefined;
    create.mockImplementation(async (_params: CreateParams, options: { signal: AbortSignal }) => {
      inFlight = options.signal;
      controller.abort();
      throw new Error('aborted');
    });
    await post({ descriptions: items(3) }, controller.signal);
    expect(create).toHaveBeenCalledTimes(1);
    expect(inFlight?.aborted).toBe(true);
  });

  it('does not start items after the deadline', async () => {
    let now = 1_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    create.mockImplementation(async (params: CreateParams) => {
      now += 30_000;
      return echo(params);
    });
    const { status, json } = await post({ descriptions: items(4) });
    expect(status).toBe(200);
    expect(json.data?.map((item) => item.success)).toEqual([true, true, false, false]);
    expect(json.data?.slice(2)).toEqual([ITEM_FAILED, ITEM_FAILED]);
    expect(create).toHaveBeenCalledTimes(2);
  });
});

describe('enum values in the AI reply', () => {
  it('accepts mixed case and padding', async () => {
    create.mockResolvedValue(
      completion({ ...REPLY, category: ' Plumbing ', priority: 'URGENT', skillLevel: 'Mid\n' })
    );
    const { json } = await post({ descriptions: ['a'] });
    expect(json.data?.[0]).toEqual({ success: true, data: REPLY, cached: false });
  });

  it.each([
    { category: 'roofing' },
    { priority: 'asap' },
    { skillLevel: 'expert' },
    { category: 3 },
    { priority: null },
    { skillLevel: ['mid'] },
  ])('rejects %j', async (override) => {
    create.mockResolvedValue(completion({ ...REPLY, ...override }));
    const { json } = await post({ descriptions: ['a'] });
    expect(json.data?.[0].success).toBe(false);
  });
});
