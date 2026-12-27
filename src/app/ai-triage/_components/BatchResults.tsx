import type { BatchRow, TriageEntry } from './entry';
import TriageRow from './TriageRow';

interface BatchResultsProps {
  rows: BatchRow[];
  selectedId: string | undefined;
  onSelect: (entry: TriageEntry) => void;
}

function summarize(total: number, failed: number): string {
  if (failed === 0) return `${total} of ${total} triaged.`;
  if (failed === total) return `None of the descriptions could be triaged (${failed} failed).`;
  return `${total - failed} of ${total} triaged, ${failed} failed.`;
}

export default function BatchResults({ rows, selectedId, onSelect }: BatchResultsProps) {
  const failed = rows.filter((row) => !row.success).length;

  return (
    // Stays mounted while empty so screen readers pick up the summary when it appears
    <div className={rows.length > 0 ? 'mb-4 bg-white rounded-lg shadow-sm border p-6' : undefined}>
      {rows.length > 0 && <h2 className="text-lg font-semibold text-slate-900 mb-2">Batch Results</h2>}
      <p role="status" className={`text-sm ${failed > 0 ? 'text-red-700' : 'text-slate-600'}`}>
        {rows.length > 0 && summarize(rows.length, failed)}
      </p>
      {rows.length > 0 && (
        <ol className="mt-3 space-y-2">
          {rows.map((row) =>
            row.success ? (
              <li key={row.entry.id}>
                <TriageRow entry={row.entry} selected={row.entry.id === selectedId} onSelect={onSelect} />
              </li>
            ) : (
              <li key={row.id} className="p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
                <p className="line-clamp-2 break-words">{row.description}</p>
                <p className="mt-1 font-medium">{row.error}</p>
              </li>
            )
          )}
        </ol>
      )}
    </div>
  );
}
