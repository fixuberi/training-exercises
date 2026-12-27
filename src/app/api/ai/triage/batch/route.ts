import { NextRequest, NextResponse } from 'next/server';
import { isAiServiceUnavailableError, triageServiceRequest } from '@/lib/groq';
import { batchTriageRequestSchema, parseRequest } from '@/lib/triage-request';
import { BatchTriageItem } from '@/types';

// No rate limiting, same as the single triage route (Session 10 material)

const ITEM_ERROR = 'Could not triage this description. Please try again.';
const UNAVAILABLE_ERROR = 'The AI service is unavailable. Please contact support.';

const GROQ_TIMEOUT_MS = 15_000;
const GROQ_MAX_RETRIES = 1;
const BATCH_DEADLINE_MS = 60_000;

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseRequest(request, batchTriageRequestSchema);
    if (!parsed.ok) return parsed.response;

    const items: BatchTriageItem[] = [];
    const deadline = Date.now() + BATCH_DEADLINE_MS;
    const options = {
      signal: request.signal,
      timeout: GROQ_TIMEOUT_MS,
      maxRetries: GROQ_MAX_RETRIES,
    };
    let unavailable = false;
    // One at a time: duplicates hit the cache and Groq gets no request burst
    for (const description of parsed.data.descriptions) {
      // The client has gone, so nobody will read the rest
      if (request.signal.aborted) break;

      if (unavailable || Date.now() >= deadline) {
        items.push({ success: false, error: unavailable ? UNAVAILABLE_ERROR : ITEM_ERROR });
        continue;
      }

      try {
        const { result, cached } = await triageServiceRequest(description, options);
        items.push({ success: true, data: result, cached });
      } catch (error: unknown) {
        console.error(`Batch triage error (item ${items.length}):`, error);
        unavailable = isAiServiceUnavailableError(error);
        items.push({ success: false, error: unavailable ? UNAVAILABLE_ERROR : ITEM_ERROR });
      }
    }

    return NextResponse.json({ success: true, data: items });
  } catch (error: unknown) {
    console.error('Batch triage error:', error);
    return NextResponse.json(
      { success: false, error: 'Batch triage failed. Please try again.' },
      { status: 500 }
    );
  }
}
