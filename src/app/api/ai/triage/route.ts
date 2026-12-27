import { NextRequest, NextResponse } from 'next/server';
import { triageServiceRequest } from '@/lib/groq';
import { parseRequest, triageRequestSchema } from '@/lib/triage-request';

// ⚠️ DELIBERATE VULNERABILITY — Session 10 Security Exercise
// No rate limiting on this endpoint. An attacker could exhaust
// the Groq API quota with rapid requests.

export async function POST(request: NextRequest) {
  try {
    const parsed = await parseRequest(request, triageRequestSchema);
    if (!parsed.ok) return parsed.response;

    const { result, cached } = await triageServiceRequest(parsed.data.description);

    return NextResponse.json({ success: true, data: result, cached });
  } catch (error: unknown) {
    // ⚠️ DELIBERATE VULNERABILITY — Session 10 Security Exercise
    // Verbose error messages expose internal details (stack traces, API keys in errors)
    const message = error instanceof Error ? error.message : 'Unknown error';
    const stack = error instanceof Error ? error.stack : undefined;
    
    console.error('Triage error:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: message,
        // ⚠️ Exposing stack trace to client
        debug: process.env.NODE_ENV === 'development' ? stack : undefined,
      },
      { status: 500 }
    );
  }
}
