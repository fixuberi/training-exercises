import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import seedData from '@/data/seed.json';
import { SORT_COLUMNS, sortServiceRequests, type ServiceRequestRow } from '@/lib/service-request-sort';
import type { ApiResponse } from '@/types';
import { GET, POST } from './route';

async function get(query = '') {
  const response = await GET(
    new NextRequest(`http://localhost/api/service-requests${query}`)
  );
  const json: ApiResponse<ServiceRequestRow[]> = await response.json();
  return { status: response.status, json };
}

async function post(body: string) {
  const response = await POST(
    new NextRequest('http://localhost/api/service-requests', { method: 'POST', body })
  );
  const json: ApiResponse<Record<string, string>> & { details?: string } = await response.json();
  return { status: response.status, json };
}

const required = { title: 'Leak', description: 'Water under sink', location: 'Room 4' };

const ids = (rows: ServiceRequestRow[] = []) => rows.map((r) => r.id);
const seedIds = ids(seedData.serviceRequests);

describe('GET /api/service-requests', () => {
  it.each(SORT_COLUMNS)('sorts by %s, ascending by default', async (column) => {
    const { status, json } = await get(`?sortBy=${column}`);
    expect(status).toBe(200);
    expect(ids(json.data)).toEqual(
      ids(sortServiceRequests(seedData.serviceRequests, column, 'asc'))
    );
  });

  it('sorts descending', async () => {
    const { json } = await get('?sortBy=id&sortOrder=desc');
    expect(ids(json.data)).toEqual([...seedIds].reverse());
  });

  it.each(['', '?sortOrder=desc'])('keeps the current order without sortBy (%s)', async (query) => {
    const { status, json } = await get(query);
    expect(status).toBe(200);
    expect(ids(json.data)).toEqual(seedIds);
  });

  it('filters before sorting', async () => {
    const { json } = await get('?status=open&sortBy=id&sortOrder=desc');
    const open = seedData.serviceRequests.filter((r) => r.status === 'open');
    expect(open.length).toBeGreaterThan(1);
    expect(ids(json.data)).toEqual(ids(open).reverse());
  });

  it.each([
    ['category', 'plumbing'],
    ['priority', 'urgent'],
    ['status', 'open'],
    ['status', 'in-progress'],
  ] as const)('filters by %s=%s', async (field, value) => {
    const { status, json } = await get(`?${field}=${value}`);
    const expected = seedData.serviceRequests.filter((r) => r[field] === value);
    expect(status).toBe(200);
    expect(expected.length).toBeGreaterThan(0);
    expect(ids(json.data)).toEqual(ids(expected));
  });

  it('searches q in descriptions, ignoring case', async () => {
    const matches = (text: string) => text.toLowerCase().includes('building');
    const expected = seedData.serviceRequests.filter((r) => matches(r.description));
    expect(expected.length).toBeGreaterThan(1);
    expect(expected.some((r) => matches(r.title))).toBe(false);
    const { status, json } = await get('?q=bUiLdInG');
    expect(status).toBe(200);
    expect(ids(json.data)).toEqual(ids(expected));
  });

  it.each([
    ['a very long', 'a'.repeat(5000)],
    ['an injection-like', "' OR 1=1--"],
  ])('does not validate %s q', async (_case, q) => {
    const { status, json } = await get(`?q=${encodeURIComponent(q)}`);
    expect(status).toBe(200);
    expect(json.success).toBe(true);
  });

  it.each([
    ['?category=banana', 'category'],
    ['?category=', 'category'],
    ['?category=Plumbing', 'category'],
    ['?priority=high', 'priority'],
    ['?priority=', 'priority'],
    ['?priority=URGENT', 'priority'],
    ['?priority=%20urgent%20', 'priority'],
    ['?status=in_progress', 'status'],
    ['?status=', 'status'],
    ['?status=OPEN', 'status'],
    ['?sortBy=createdAt', 'sortBy'],
    ['?sortBy=', 'sortBy'],
    ['?sortBy=id&sortOrder=up', 'sortOrder'],
    ['?sortOrder=up', 'sortOrder'],
    ['?sortOrder=', 'sortOrder'],
  ])('rejects %s', async (query, path) => {
    const { status, json } = await get(query);
    const message = expect.stringContaining(`${path} must be one of`);
    expect(status).toBe(400);
    expect(json).toEqual({ success: false, error: message, issues: [{ path, message }] });
  });
});

describe('POST /api/service-requests', () => {
  it('creates a request from all fields', async () => {
    const fields = { ...required, category: 'plumbing', priority: 'urgent', reportedBy: 'Sam' };
    const { status, json } = await post(JSON.stringify(fields));
    expect(status).toBe(201);
    expect(json).toEqual({
      success: true,
      data: {
        ...fields,
        id: expect.stringMatching(/^SR-\d{3,}$/),
        status: 'open',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      },
    });
  });

  it('applies defaults and ignores unknown keys', async () => {
    const { status, json } = await post(JSON.stringify({ ...required, id: 'x', extra: 1 }));
    expect(status).toBe(201);
    expect(json.data).toMatchObject({
      ...required,
      category: 'general',
      priority: 'routine',
      reportedBy: 'Anonymous',
    });
    expect(json.data?.id).not.toBe('x');
    expect(json.data).not.toHaveProperty('extra');
  });

  it('trims strings', async () => {
    const { json } = await post(
      JSON.stringify({
        title: '  Leak ',
        description: '\nWater under sink\t',
        location: ' Room 4 ',
        reportedBy: ' Sam ',
      })
    );
    expect(json.data).toMatchObject({ ...required, reportedBy: 'Sam' });
  });

  it.each(['<script>alert(1)</script>', '<img src=x onerror=alert(1)>'])(
    'keeps HTML unchanged (%s)',
    async (html) => {
      const fields = { title: html, description: html, location: html, reportedBy: html };
      const { status, json } = await post(JSON.stringify(fields));
      expect(status).toBe(201);
      expect(json.data).toMatchObject(fields);
    }
  );

  async function expectRejected(body: unknown, issues: { path: string; message: string }[]) {
    const { status, json } = await post(JSON.stringify(body));
    expect(status).toBe(400);
    expect(json).toEqual({ success: false, error: issues[0].message, issues });
  }

  describe.each([
    ['title', 'Title'],
    ['description', 'Description'],
    ['location', 'Location'],
  ])('required field %s', (path, label) => {
    it.each([
      ['missing', undefined, 'is required'],
      ['empty', '', 'is required'],
      ['blank', '   ', 'is required'],
      ['only non-breaking spaces', '\u00a0\u00a0', 'is required'],
      ['an object', { a: 1 }, 'must be a string'],
      ['null', null, 'must be a string'],
    ])('rejects it when %s', async (_case, value, problem) => {
      await expectRejected({ ...required, [path]: value }, [{ path, message: `${label} ${problem}` }]);
    });
  });

  it.each([
    ['category', 'banana', 'category must be one of'],
    ['category', '', 'category must be one of'],
    ['category', null, 'category must be one of'],
    ['category', 'Plumbing', 'category must be one of'],
    ['priority', 'high', 'priority must be one of'],
    ['priority', '', 'priority must be one of'],
    ['priority', null, 'priority must be one of'],
    ['priority', 'URGENT', 'priority must be one of'],
    ['priority', ' urgent ', 'priority must be one of'],
    ['reportedBy', '', 'reportedBy cannot be empty'],
    ['reportedBy', '  ', 'reportedBy cannot be empty'],
    ['reportedBy', 7, 'reportedBy must be a string'],
    ['reportedBy', null, 'reportedBy must be a string'],
  ])('rejects %s = %j', async (path, value, problem) => {
    await expectRejected({ ...required, [path]: value }, [
      { path, message: expect.stringContaining(problem) },
    ]);
  });

  it.each([null, [], 'text', 5, true])('rejects the non-object body %j', async (body) => {
    await expectRejected(body, [{ path: '', message: 'Request body must be a JSON object' }]);
  });

  it('reports several issues at once', async () => {
    await expectRejected({ title: { a: 1 }, category: 'banana' }, [
      { path: 'title', message: 'Title must be a string' },
      { path: 'description', message: 'Description is required' },
      { path: 'location', message: 'Location is required' },
      { path: 'category', message: expect.stringContaining('category must be one of') },
    ]);
  });

  it('still returns 500 with a stack for malformed JSON', async () => {
    const { status, json } = await post('{');
    expect(status).toBe(500);
    expect(json.error).toBe('Failed to create service request');
    expect(json.details).toMatch(/SyntaxError[\s\S]*\n\s+at /);
  });
});
