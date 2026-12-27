import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { create } = vi.hoisted(() => ({ create: vi.fn() }));

vi.mock('groq-sdk', () => ({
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

async function post(body: string) {
  const { POST } = await import('./route');
  const response = await POST(
    new NextRequest('http://localhost/api/ai/triage', { method: 'POST', body })
  );
  return { status: response.status, json: await response.json() };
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
