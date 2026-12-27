import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import seedData from '@/data/seed.json';
import { SORT_COLUMNS, sortServiceRequests, type ServiceRequestRow } from '@/lib/service-request-sort';
import type { ApiResponse } from '@/types';
import { GET } from './route';

async function get(query = '') {
  const response = await GET(
    new NextRequest(`http://localhost/api/service-requests${query}`)
  );
  const json: ApiResponse<ServiceRequestRow[]> = await response.json();
  return { status: response.status, json };
}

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
