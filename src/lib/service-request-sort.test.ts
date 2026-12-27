import { describe, expect, it } from 'vitest';
import {
  SORT_COLUMNS,
  SORT_ORDERS,
  sortServiceRequests,
  type ServiceRequestRow,
  type SortColumn,
} from './service-request-sort';

type Fields = Partial<Pick<ServiceRequestRow, Exclude<SortColumn, 'id'>>>;

function row(id: string, fields: Fields = {}): ServiceRequestRow {
  return {
    id,
    title: 'Title',
    description: 'Description',
    category: 'general',
    priority: 'routine',
    status: 'open',
    location: 'Location',
    reportedBy: 'Tester',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-01-01T00:00:00Z',
    ...fields,
  };
}

const ids = (rows: ServiceRequestRow[]) => rows.map((r) => r.id);

describe('sortServiceRequests', () => {
  it.each<[SortColumn, string[]]>([
    ['id', ['SR-1', 'SR-2', 'SR-10']],
    ['title', ['alpha', 'Bravo', 'charlie']],
    ['category', ['electrical', 'HVAC', 'plumbing']],
    ['location', ['annex', 'Basement', 'roof']],
    ['priority', ['emergency', 'urgent', 'routine', 'low']],
    ['status', ['open', 'assigned', 'in-progress', 'completed']],
  ])('sorts %s in both directions', (column, ascending) => {
    // IDs follow the ascending order; the input is reversed so the sort has work to do
    const rows = ascending
      .map((value, i) =>
        column === 'id' ? row(value) : row(`SR-${i + 1}`, { [column]: value })
      )
      .reverse();
    const expected = ids([...rows].reverse());

    expect(ids(sortServiceRequests(rows, column, 'asc'))).toEqual(expected);
    expect(ids(sortServiceRequests(rows, column, 'desc'))).toEqual([...expected].reverse());
  });

  it.each(SORT_COLUMNS.filter((column) => column !== 'id'))(
    'breaks %s ties by ID ascending in both directions',
    (column) => {
      const rows = [row('SR-10'), row('SR-2'), row('SR-1')];
      for (const order of SORT_ORDERS) {
        expect(ids(sortServiceRequests(rows, column, order))).toEqual(['SR-1', 'SR-2', 'SR-10']);
      }
    }
  );

  it('treats values differing only in case as ties', () => {
    const rows = [row('SR-2', { title: 'pump' }), row('SR-1', { title: 'Pump' })];
    for (const order of SORT_ORDERS) {
      expect(ids(sortServiceRequests(rows, 'title', order))).toEqual(['SR-1', 'SR-2']);
    }
  });

  it.each([
    ['priority', 'emergency', 'low'],
    ['status', 'open', 'completed'],
  ] as const)('puts unknown %s values last in both directions', (column, first, last) => {
    const rows = [
      row('SR-4', { [column]: 'bogus' }),
      row('SR-3', { [column]: last }),
      row('SR-2', { [column]: '' }),
      row('SR-1', { [column]: first }),
    ];

    expect(ids(sortServiceRequests(rows, column, 'asc'))).toEqual(['SR-1', 'SR-3', 'SR-2', 'SR-4']);
    expect(ids(sortServiceRequests(rows, column, 'desc'))).toEqual(['SR-3', 'SR-1', 'SR-2', 'SR-4']);
  });

  it('returns a new array and leaves the input unchanged', () => {
    const rows = [row('SR-2'), row('SR-1')];
    const sorted = sortServiceRequests(rows, 'id', 'asc');
    expect(sorted).not.toBe(rows);
    expect(ids(rows)).toEqual(['SR-2', 'SR-1']);
  });

  it('handles empty input', () => {
    expect(sortServiceRequests([], 'priority', 'asc')).toEqual([]);
  });
});
