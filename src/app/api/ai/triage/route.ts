import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { triageServiceRequest } from '@/lib/groq';

const triageRequestSchema = z.object(
  {
    description: z
      .string({
        error: (issue) =>
          issue.input === undefined
            ? 'Description is required'
            : 'Description must be a string',
      })
      .trim()
      .min(1, 'Description is required')
      .max(5000, 'Description too long (max 5000 characters)'),
  },
  { error: 'Request body must be a JSON object' }
);

function badRequest(issues: { path: string; message: string }[]) {
  return NextResponse.json(
    { success: false, error: issues[0].message, issues },
    { status: 400 }
  );
}

// ⚠️ DELIBERATE VULNERABILITY — Session 10 Security Exercise
// No rate limiting on this endpoint. An attacker could exhaust
// the Groq API quota with rapid requests.

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return badRequest([{ path: '', message: 'Invalid JSON in request body' }]);
    }

    const parsed = triageRequestSchema.safeParse(body);
    if (!parsed.success) {
      return badRequest(
        parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }))
      );
    }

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
