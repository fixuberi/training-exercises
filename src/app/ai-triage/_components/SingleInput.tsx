const EXAMPLE_REQUESTS = [
  "Water is flooding the server room from a burst pipe above. Electrical equipment at risk.",
  "The thermostat in conference room 3B seems miscalibrated. Room temperature reads 68°F but feels much warmer.",
  "Need to install a new badge reader at the loading dock entrance. Not urgent — planning for next month.",
  "Smoke detector in stairwell B keeps triggering false alarms at 3 AM. Building security has to respond each time.",
];

interface SingleInputProps {
  description: string;
  loading: boolean;
  error: string | null;
  onChange: (description: string) => void;
  onSubmit: () => void;
}

export default function SingleInput({ description, loading, error, onChange, onSubmit }: SingleInputProps) {
  return (
    <>
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <label htmlFor="triage-description" className="block text-sm font-medium text-slate-700 mb-2">
          Service Request Description
        </label>
        <textarea
          id="triage-description"
          value={description}
          onChange={(e) => onChange(e.target.value)}
          rows={6}
          className="w-full border border-slate-300 rounded-md px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Describe the service request..."
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={loading || !description.trim()}
          className="mt-3 w-full bg-blue-600 text-white py-2 px-4 rounded-md font-medium text-sm hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
        >
          {loading ? '🔄 Analyzing...' : '🤖 Triage with AI'}
        </button>

        {error && (
          <div role="alert" className="mt-3 p-3 bg-red-50 border border-red-200 rounded-md text-sm text-red-700">
            {error}
          </div>
        )}
      </div>

      <div className="mt-4 bg-white rounded-lg shadow-sm border p-6">
        <h3 className="text-sm font-medium text-slate-700 mb-3">Try these examples:</h3>
        <div className="space-y-2">
          {EXAMPLE_REQUESTS.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => onChange(example)}
              className="w-full text-left text-sm text-slate-600 p-2 rounded hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-colors"
            >
              &quot;{example}&quot;
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
