import { NextRequest, NextResponse } from 'next/server';
import { triageServiceRequest } from '@/lib/groq';
import { batchTriageRequestSchema, parseRequest } from '@/lib/triage-request';
import { BatchTriageItem } from '@/types';

// No rate limiting, same as the single triage route (Session 10 material)

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseRequest(request, batchTriageRequestSchema);
    if (!parsed.ok) return parsed.response;

    const items: BatchTriageItem[] = [];
    // One at a time: duplicates hit the cache and Groq gets no request burst
    for (const description of parsed.data.descriptions) {
      try {
        const { result, cached } = await triageServiceRequest(description);
        items.push({ success: true, data: result, cached });
      } catch (error: unknown) {
        console.error(`Batch triage error (item ${items.length}):`, error);
        items.push({ success: false, error: 'Could not triage this description. Please try again.' });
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
