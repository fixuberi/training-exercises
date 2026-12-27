import type { TriageOutcome } from '@/types';

/** A successful triage, as kept in history and shown in the result card. */
export interface TriageEntry extends TriageOutcome {
  id: string;
  description: string;
  triagedAt: Date;
}

export type BatchRow =
  | { success: true; entry: TriageEntry }
  | { success: false; id: string; description: string; error: string };
