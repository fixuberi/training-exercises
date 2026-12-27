export type Mode = 'single' | 'batch';

const MODES: { value: Mode; label: string }[] = [
  { value: 'single', label: 'Single' },
  { value: 'batch', label: 'Batch' },
];

interface ModeSwitchProps {
  mode: Mode;
  onChange: (mode: Mode) => void;
}

export default function ModeSwitch({ mode, onChange }: ModeSwitchProps) {
  return (
    <div role="group" aria-label="Triage mode" className="mb-4 flex gap-1 bg-white rounded-lg shadow-sm border p-1">
      {MODES.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          aria-pressed={mode === value}
          onClick={() => onChange(value)}
          className={`flex-1 py-2 px-4 rounded-md font-medium text-sm transition-colors ${
            mode === value ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-50'
          }`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
