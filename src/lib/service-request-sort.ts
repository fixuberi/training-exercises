import type seedData from '@/data/seed.json';
import { PRIORITIES } from '@/types';

export const SORT_COLUMNS = ['id', 'title', 'category', 'priority', 'status', 'location'] as const;
export const SORT_ORDERS = ['asc', 'desc'] as const;

export type SortColumn = (typeof SORT_COLUMNS)[number];
export type SortOrder = (typeof SORT_ORDERS)[number];
export type ServiceRequestRow = (typeof seedData)['serviceRequests'][number];

export const STATUSES = ['open', 'assigned', 'in-progress', 'completed'] as const;

const RANKS: Partial<Record<SortColumn, readonly string[]>> = {
  priority: PRIORITIES,
  status: STATUSES,
};

const idCollator = new Intl.Collator('en', { numeric: true });
const textCollator = new Intl.Collator('en', { sensitivity: 'accent' });

export function sortServiceRequests(
  rows: readonly ServiceRequestRow[],
  sortBy: SortColumn,
  sortOrder: SortOrder
): ServiceRequestRow[] {
  const direction = sortOrder === 'asc' ? 1 : -1;
  const ranks = RANKS[sortBy];

  function compare(a: ServiceRequestRow, b: ServiceRequestRow): number {
    if (sortBy === 'id') return direction * idCollator.compare(a.id, b.id);
    if (!ranks) return direction * textCollator.compare(a[sortBy], b[sortBy]);

    const rankA = ranks.indexOf(a[sortBy]);
    const rankB = ranks.indexOf(b[sortBy]);
    // Unknown values stay last whatever the direction
    if (rankA === -1 || rankB === -1) return Number(rankA === -1) - Number(rankB === -1);
    return direction * (rankA - rankB);
  }

  return [...rows].sort((a, b) => compare(a, b) || idCollator.compare(a.id, b.id));
}
