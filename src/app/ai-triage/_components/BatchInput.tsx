import { MAX_BATCH_SIZE } from '@/types';

interface BatchInputProps {
  text: string;
  count: number;
  loading: boolean;
  errors: string[];
  onChange: (text: string) => void;
  onSubmit: () => void;
}

export default function BatchInput({ text, count, loading, errors, onChange, onSubmit }: BatchInputProps) {
  const tooMany = count > MAX_BATCH_SIZE;

  return (
    <div className="bg-white rounded-lg shadow-sm border p-6">
      <label htmlFor="triage-batch" className="block text-sm font-medium text-slate-700 mb-2">
        Service Request Descriptions (one per line)
      </label>
      <textarea
        id="triage-batch"
        value={text}
        onChange={(e) => onChange(e.target.value)}
        rows={10}
        aria-describedby="triage-batch-count"
        aria-invalid={tooMany}
        className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        placeholder="Describe one service request per line..."
      />
      <p id="triage-batch-count" className="mt-1 text-xs text-slate-500">
        {count} / {MAX_BATCH_SIZE} descriptions
      </p>
      {tooMany && (
        <p role="alert" className="mt-2 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
          Too many descriptions. Remove lines until there are {MAX_BATCH_SIZE} or fewer.
        </p>
      )}
      <button
        type="button"
        onClick={onSubmit}
        disabled={loading || count === 0 || tooMany}
        className="mt-3 w-full bg-blue-600 text-white py-2 px-4 rounded-md font-medium text-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? '🔄 Analyzing...' : '🤖 Triage all with AI'}
      </button>

      {errors.length > 0 && (
        <div role="alert" className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
          {errors.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}
    </div>
  );
}
