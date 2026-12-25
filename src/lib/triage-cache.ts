import { TriageResult } from '@/types';

// Per-process, in-memory: a restart clears it and instances do not share it
const TTL_MS = 5 * 60 * 1000;
const MAX_ENTRIES = 100;

const cache = new Map<string, { result: TriageResult; expiresAt: number }>();

function toKey(description: string): string {
  return description.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getCachedTriage(description: string): TriageResult | undefined {
  const key = toKey(description);
  const entry = cache.get(key);
  if (!entry) return undefined;

  if (Date.now() >= entry.expiresAt) {
    cache.delete(key);
    return undefined;
  }

  return entry.result;
}

export function cacheTriage(description: string, result: TriageResult): void {
  const key = toKey(description);
  // Re-inserting moves the key to the end, so the first key is always the oldest
  cache.delete(key);
  cache.set(key, { result, expiresAt: Date.now() + TTL_MS });

  if (cache.size > MAX_ENTRIES) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
}
