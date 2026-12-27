import { getCategoryIcon, getConfidenceColor, getPriorityColor } from '@/lib/utils';
import type { TriageEntry } from './entry';

interface TriageRowProps {
  entry: TriageEntry;
  selected: boolean;
  showTime?: boolean;
  onSelect: (entry: TriageEntry) => void;
}

export default function TriageRow({ entry, selected, showTime = false, onSelect }: TriageRowProps) {
  const { category, priority, confidence } = entry.result;

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={() => onSelect(entry)}
      className={`w-full text-left p-2 rounded border transition-colors ${
        selected ? 'bg-blue-50 border-blue-100' : 'border-transparent hover:bg-slate-50 hover:border-slate-200'
      }`}
    >
      <span className="block text-sm text-slate-900 line-clamp-2 break-words">{entry.description}</span>
      <span className="mt-1 flex flex-wrap items-center gap-2">
        <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-800">
          <span aria-hidden="true">{getCategoryIcon(category)} </span>
          <span className="sr-only">Category: </span>
          {category}
        </span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getPriorityColor(priority)}`}>
          <span className="sr-only">Priority: </span>
          {priority}
        </span>
        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getConfidenceColor(confidence)}`}>
          <span className="sr-only">Confidence: </span>
          {confidence === null ? 'n/a' : `${confidence}%`}
        </span>
        {showTime && (
          <time dateTime={entry.triagedAt.toISOString()} className="ml-auto text-xs text-slate-500">
            {entry.triagedAt.toLocaleTimeString()}
          </time>
        )}
      </span>
    </button>
  );
}
