import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { MAX_BATCH_SIZE } from '@/types';

const NOT_AN_OBJECT = 'Request body must be a JSON object';

const descriptionSchema = z
  .string({
    error: (issue) =>
      issue.input === undefined ? 'Description is required' : 'Description must be a string',
  })
  .trim()
  .min(1, 'Description is required')
  .max(5000, 'Description too long (max 5000 characters)');

export const triageRequestSchema = z.object(
  { description: descriptionSchema },
  { error: NOT_AN_OBJECT }
);

export const batchTriageRequestSchema = z.object(
  {
    descriptions: z
      .array(descriptionSchema, {
        error: (issue) =>
          issue.input === undefined ? 'Descriptions are required' : 'Descriptions must be an array',
      })
      .min(1, 'At least one description is required')
      .max(MAX_BATCH_SIZE, `Too many descriptions (max ${MAX_BATCH_SIZE})`),
  },
  { error: NOT_AN_OBJECT }
);

function badRequest(issues: { path: string; message: string }[]) {
  return NextResponse.json(
    { success: false, error: issues[0].message, issues },
    { status: 400 }
  );
}

/** Reads and validates a JSON body; on failure returns the 400 response to send. */
export async function parseRequest<T>(
  request: NextRequest,
  schema: z.ZodType<T>
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return { ok: false, response: badRequest([{ path: '', message: 'Invalid JSON in request body' }]) };
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: badRequest(
        parsed.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        }))
      ),
    };
  }

  return { ok: true, data: parsed.data };
}
