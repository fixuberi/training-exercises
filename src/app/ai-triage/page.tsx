'use client';

import { useRef, useState } from 'react';
import { ApiResponse, BatchTriageItem, MAX_BATCH_SIZE, TriageResult } from '@/types';
import BatchInput from './_components/BatchInput';
import BatchResults from './_components/BatchResults';
import type { BatchRow, TriageEntry } from './_components/entry';
import ModeSwitch, { type Mode } from './_components/ModeSwitch';
import SingleInput from './_components/SingleInput';
import TriageHistory from './_components/TriageHistory';
import TriageResultCard from './_components/TriageResultCard';

const CONNECTION_ERROR = 'Failed to connect to AI service. Make sure GROQ_API_KEY is set in .env.local';

interface BatchLine {
  text: string;
  number: number;
}

function describeIssue(
  { path, message }: { path: string; message: string },
  lines: BatchLine[]
): string {
  const match = /^descriptions\.(\d+)$/.exec(path);
  return match ? `Line ${lines[Number(match[1])].number}: ${message}` : message;
}

export default function AITriagePage() {
  const [mode, setMode] = useState<Mode>('single');
  const [selected, setSelected] = useState<TriageEntry | null>(null);
  const [history, setHistory] = useState<TriageEntry[]>([]);
  const lastId = useRef(0);
  // Bumped by every submit, selection and mode switch, so a late response can tell it is stale
  const selectionVersion = useRef(0);

  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [batchText, setBatchText] = useState('');
  const [batchRows, setBatchRows] = useState<BatchRow[]>([]);
  const [batchLoading, setBatchLoading] = useState(false);
  const [batchErrors, setBatchErrors] = useState<string[]>([]);
  const batchLines: BatchLine[] = batchText
    .split('\n')
    .map((line, i) => ({ text: line.trim(), number: i + 1 }))
    .filter((line) => line.text);

  const nextId = () => `triage-${++lastId.current}`;

  const handleSelect = (entry: TriageEntry) => {
    selectionVersion.current++;
    setSelected(entry);
  };

  const handleModeChange = (next: Mode) => {
    if (next !== mode) selectionVersion.current++;
    setMode(next);
  };

  const handleTriage = async () => {
    const submitted = description.trim();
    if (!submitted) return;

    const version = ++selectionVersion.current;
    setLoading(true);
    setError(null);
    setSelected(null);

    try {
      const response = await fetch('/api/ai/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description }),
      });

      const data: ApiResponse<TriageResult> = await response.json();

      if (!data.success || !data.data) {
        setError(data.error || 'Triage failed');
        return;
      }

      const entry: TriageEntry = {
        id: nextId(),
        description: submitted,
        result: data.data,
        cached: data.cached === true,
        triagedAt: new Date(),
      };
      if (version === selectionVersion.current) setSelected(entry);
      setHistory((previous) => [entry, ...previous]);
    } catch {
      setError(CONNECTION_ERROR);
    } finally {
      setLoading(false);
    }
  };

  const handleBatchTriage = async () => {
    const lines = batchLines;
    if (lines.length === 0 || lines.length > MAX_BATCH_SIZE) return;
    const descriptions = lines.map((line) => line.text);

    selectionVersion.current++;
    setBatchLoading(true);
    setBatchErrors([]);
    setBatchRows([]);
    setSelected(null);

    try {
      const response = await fetch('/api/ai/triage/batch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ descriptions }),
      });

      const data: ApiResponse<BatchTriageItem[]> = await response.json();

      if (!data.success || !data.data) {
        setBatchErrors(
          data.issues?.map((issue) => describeIssue(issue, lines)) ?? [data.error || 'Batch triage failed']
        );
        return;
      }

      const triagedAt = new Date();
      const rows = data.data.map((item, i): BatchRow => {
        const id = nextId();
        return item.success
          ? {
              success: true,
              entry: { id, description: descriptions[i], result: item.data, cached: item.cached, triagedAt },
            }
          : { success: false, id, description: descriptions[i], error: item.error };
      });
      setBatchRows(rows);

      // Items are triaged in input order, so the last one is the newest
      const entries = rows.flatMap((row) => (row.success ? [row.entry] : [])).reverse();
      setHistory((previous) => [...entries, ...previous]);
    } catch {
      setBatchErrors([CONNECTION_ERROR]);
    } finally {
      setBatchLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold text-slate-900 mb-2">🤖 AI Service Request Triage</h1>
      <p className="text-slate-600 mb-6">
        Powered by Groq (openai/gpt-oss-20b). Enter a service request description and AI will
        automatically categorize, prioritize, and suggest a response.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <ModeSwitch mode={mode} onChange={handleModeChange} />

          {mode === 'single' ? (
            <SingleInput
              description={description}
              loading={loading}
              error={error}
              onChange={setDescription}
              onSubmit={handleTriage}
            />
          ) : (
            <BatchInput
              text={batchText}
              count={batchLines.length}
              loading={batchLoading}
              errors={batchErrors}
              onChange={setBatchText}
              onSubmit={handleBatchTriage}
            />
          )}

          <TriageHistory entries={history} selectedId={selected?.id} onSelect={handleSelect} />
        </div>

        <div>
          {mode === 'batch' && (
            <BatchResults rows={batchRows} selectedId={selected?.id} onSelect={handleSelect} />
          )}

          {selected ? (
            <TriageResultCard entry={selected} />
          ) : (
            <div className="bg-slate-100 rounded-lg p-8 text-center text-slate-500">
              <span className="text-4xl block mb-3">🤖</span>
              {mode === 'single' ? (
                <p>Enter a service request description and click &quot;Triage with AI&quot; to see the result.</p>
              ) : batchRows.length === 0 ? (
                <p>Enter one description per line and click &quot;Triage all with AI&quot; to see the results.</p>
              ) : (
                <p>Select a successful result to see its details.</p>
              )}
              <p className="text-xs mt-2">Requires GROQ_API_KEY in .env.local</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
