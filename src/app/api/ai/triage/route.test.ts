import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ApiResponse, TriageResult } from '@/types';

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock('groq-sdk', async (importOriginal) => ({
  ...(await importOriginal<typeof import('groq-sdk')>()),
  default: class {
    chat = { completions: { create } };
  },
}));

const REPLY = {
  category: 'hvac',
  priority: 'routine',
  skillLevel: 'junior',
  suggestedResponse: 'We are on it.',
  reasoning: 'Filter.',
  confidence: 70,
};

type SingleBody = ApiResponse<TriageResult> & { debug?: string };

async function post(body: string) {
  const { POST } = await import('./route');
  const response = await POST(
    new NextRequest('http://localhost/api/ai/triage', { method: 'POST', body })
  );
  const json: SingleBody = await response.json();
  return { status: response.status, json };
}

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv('GROQ_API_KEY', 'test-key');
  vi.spyOn(console, 'error').mockImplementation(() => {});
  create.mockReset();
  create.mockResolvedValue({ choices: [{ message: { content: JSON.stringify(REPLY) } }] });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('POST /api/ai/triage', () => {
  it('returns the triage result', async () => {
    const { status, json } = await post(JSON.stringify({ description: 'Change filter' }));
    expect(status).toBe(200);
    expect(json).toEqual({ success: true, data: REPLY, cached: false });
    // No request options, so the SDK defaults apply
    expect(create.mock.calls[0][1]).toBeUndefined();
  });

  it('serves a repeated description from the cache', async () => {
    const body = JSON.stringify({ description: 'Change filter' });
    await post(body);
    const { status, json } = await post(body);
    expect(status).toBe(200);
    expect(json).toEqual({ success: true, data: REPLY, cached: true });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['development', true],
    ['production', false],
  ])('returns the real error in a 500 (NODE_ENV %s)', async (nodeEnv, withStack) => {
    vi.stubEnv('NODE_ENV', nodeEnv);
    const failure = new Error('Groq exploded');
    create.mockRejectedValue(failure);
    const { status, json } = await post(JSON.stringify({ description: 'Change filter' }));
    expect(status).toBe(500);
    expect(json).toStrictEqual({
      success: false,
      error: 'Groq exploded',
      ...(withStack && { debug: failure.stack }),
    });
  });

  it.each([
    ['{not json', '', 'Invalid JSON in request body'],
    ['[]', '', 'Request body must be a JSON object'],
    ['{}', 'description', 'Description is required'],
    ['{"description":"  "}', 'description', 'Description is required'],
    ['{"description":5}', 'description', 'Description must be a string'],
    [
      JSON.stringify({ description: 'x'.repeat(5001) }),
      'description',
      'Description too long (max 5000 characters)',
    ],
  ])('rejects %s', async (body, path, message) => {
    const { status, json } = await post(body);
    expect(status).toBe(400);
    expect(json).toEqual({ success: false, error: message, issues: [{ path, message }] });
    expect(create).not.toHaveBeenCalled();
  });
});
