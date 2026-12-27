import type { SortOrder } from '@/lib/service-request-sort';

interface SortableHeaderProps {
  label: string;
  /** null when the table is sorted by another column */
  order: SortOrder | null;
  onSort: () => void;
}

const ARIA_SORT = { asc: 'ascending', desc: 'descending' } as const;

export default function SortableHeader({ label, order, onSort }: SortableHeaderProps) {
  return (
    <th
      scope="col"
      aria-sort={order ? ARIA_SORT[order] : 'none'}
      className="px-4 py-3 text-left text-xs font-medium text-slate-500 uppercase"
    >
      <button
        type="button"
        onClick={onSort}
        className="uppercase rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
      >
        {label}
        {/* Always rendered so the column keeps its width when the arrow appears */}
        <span aria-hidden="true" className={`inline-block w-3 ml-1 ${order ? '' : 'invisible'}`}>
          {order === 'desc' ? '▼' : '▲'}
        </span>
      </button>
    </th>
  );
}
