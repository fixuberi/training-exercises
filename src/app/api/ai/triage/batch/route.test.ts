import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock('groq-sdk', () => ({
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
async function post(body: unknown) {
  const { POST } = await import('./route');
  const response = await POST(
    new NextRequest('http://localhost/api/ai/triage/batch', {
      method: 'POST',
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })
  );
  return { status: response.status, json: await response.json() };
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
    expect(json.data.map((item: { success: boolean }) => item.success)).toEqual([true, false, true]);
    expect(json.data[1]).toEqual({
      success: false,
      error: 'Could not triage this description. Please try again.',
    });
    expect(JSON.stringify(json)).not.toContain('secret');
    expect(console.error).toHaveBeenCalled();
  });

  it('calls Groq once for duplicate descriptions', async () => {
    const { json } = await post({ descriptions: ['Leaking tap', ' leaking   TAP '] });
    expect(create).toHaveBeenCalledTimes(1);
    expect(json.data.map((item: { cached: boolean }) => item.cached)).toEqual([false, true]);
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

describe('enum values in the AI reply', () => {
  it('accepts mixed case and padding', async () => {
    create.mockResolvedValue(
      completion({ ...REPLY, category: ' Plumbing ', priority: 'URGENT', skillLevel: 'Mid\n' })
    );
    const { json } = await post({ descriptions: ['a'] });
    expect(json.data[0]).toEqual({ success: true, data: REPLY, cached: false });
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
    expect(json.data[0].success).toBe(false);
  });
});
