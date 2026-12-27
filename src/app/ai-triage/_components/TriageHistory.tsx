import type { TriageEntry } from './entry';
import TriageRow from './TriageRow';

interface TriageHistoryProps {
  entries: TriageEntry[];
  selectedId: string | undefined;
  onSelect: (entry: TriageEntry) => void;
}

export default function TriageHistory({ entries, selectedId, onSelect }: TriageHistoryProps) {
  return (
    <section aria-labelledby="triage-history-heading" className="mt-4 bg-white rounded-lg shadow-sm border p-6">
      <h2 id="triage-history-heading" className="text-sm font-medium text-slate-700 mb-3">
        History
      </h2>
      {entries.length === 0 ? (
        <p className="text-sm text-slate-500">No triaged requests yet.</p>
      ) : (
        <ul className="max-h-96 overflow-y-auto space-y-2 p-1">
          {entries.map((entry) => (
            <li key={entry.id}>
              <TriageRow entry={entry} selected={entry.id === selectedId} showTime onSelect={onSelect} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
