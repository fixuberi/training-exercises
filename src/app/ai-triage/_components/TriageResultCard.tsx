import { getCategoryIcon, getConfidenceColor, getPriorityColor } from '@/lib/utils';
import type { TriageEntry } from './entry';

export default function TriageResultCard({ entry }: { entry: TriageEntry }) {
  const { result } = entry;

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6 space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="text-lg font-semibold text-slate-900">Triage Result</h2>
        {entry.cached && (
          <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-gray-100 text-gray-800">
            cached
          </span>
        )}
      </div>

      <div>
        <p className="text-xs text-slate-500 mb-1">Service Request</p>
        <p className="text-sm text-slate-900 bg-slate-50 rounded-lg p-3 whitespace-pre-wrap break-words">
          {entry.description}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="bg-slate-50 rounded-lg p-3">
          <p className="text-xs text-slate-500 mb-1">Category</p>
          <p className="font-medium text-slate-900">
            {getCategoryIcon(result.category)} {result.category}
          </p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3">
          <p className="text-xs text-slate-500 mb-1">Priority</p>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getPriorityColor(result.priority)}`}>
            {result.priority}
          </span>
        </div>
        <div className="bg-slate-50 rounded-lg p-3">
          <p className="text-xs text-slate-500 mb-1">Skill Level</p>
          <p className="font-medium capitalize text-slate-900">{result.skillLevel}</p>
        </div>
        <div className="bg-slate-50 rounded-lg p-3">
          <p className="text-xs text-slate-500 mb-1">Confidence</p>
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getConfidenceColor(result.confidence)}`}>
            {result.confidence === null ? 'n/a' : `${result.confidence}%`}
          </span>
        </div>
      </div>

      <div>
        <p className="text-xs text-slate-500 mb-1">AI Reasoning</p>
        <p className="text-sm text-slate-900 bg-slate-50 rounded-lg p-3">{result.reasoning}</p>
      </div>

      <div>
        <p className="text-xs text-slate-500 mb-1">Suggested Customer Response</p>
        <div className="text-sm text-slate-900 bg-blue-50 border border-blue-100 rounded-lg p-3 italic">
          {result.suggestedResponse}
        </div>
      </div>
    </div>
  );
}
