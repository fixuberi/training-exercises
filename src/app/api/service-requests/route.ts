import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import seedData from '@/data/seed.json';
import { SORT_COLUMNS, SORT_ORDERS, STATUSES, sortServiceRequests } from '@/lib/service-request-sort';
import { CATEGORIES, PRIORITIES } from '@/types';

function oneOf<const T extends readonly [string, ...string[]]>(name: string, values: T) {
  return z.enum(values, { error: `${name} must be one of: ${values.join(', ')}` });
}

function text(name: string, emptyMessage = `${name} is required`) {
  return z
    .string({
      error: (issue) =>
        issue.input === undefined ? `${name} is required` : `${name} must be a string`,
    })
    .trim()
    .min(1, emptyMessage);
}

const listParamsSchema = z.object({
  category: oneOf('category', CATEGORIES).optional(),
  priority: oneOf('priority', PRIORITIES).optional(),
  status: oneOf('status', STATUSES).optional(),
  sortBy: oneOf('sortBy', SORT_COLUMNS).optional(),
  sortOrder: oneOf('sortOrder', SORT_ORDERS).default('asc'),
});

const createRequestSchema = z.object(
  {
    title: text('Title'),
    description: text('Description'),
    location: text('Location'),
    category: oneOf('category', CATEGORIES).default('general'),
    priority: oneOf('priority', PRIORITIES).default('routine'),
    reportedBy: text('reportedBy', 'reportedBy cannot be empty').default('Anonymous'),
  },
  { error: 'Request body must be a JSON object' }
);

function badRequest(error: z.ZodError) {
  const issues = error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
  return NextResponse.json(
    { success: false, error: issues[0].message, issues },
    { status: 400 }
  );
}

// ⚠️ DELIBERATE VULNERABILITIES — Sessions 5 & 10 Security Exercises
// This file has intentional security issues for training purposes.

// ⚠️ VULNERABILITY: No authentication/authorization check
// Anyone can access all service requests

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q');
  const params = listParamsSchema.safeParse({
    category: searchParams.get('category') ?? undefined,
    priority: searchParams.get('priority') ?? undefined,
    status: searchParams.get('status') ?? undefined,
    sortBy: searchParams.get('sortBy') ?? undefined,
    sortOrder: searchParams.get('sortOrder') ?? undefined,
  });
  if (!params.success) return badRequest(params.error);
  const { category, priority, status, sortBy, sortOrder } = params.data;

  let results = [...seedData.serviceRequests];

  // ⚠️ DELIBERATE VULNERABILITY — Session 10 Security Exercise
  // In a real app with SQL, this would be SQL injection.
  // Here we simulate the pattern for educational purposes.
  if (query) {
    // This is the pattern to identify — string concatenation for queries
    // In production with a real DB, this would be:
    // const sql = `SELECT * FROM requests WHERE title LIKE '%${query}%'`
    // Instead of parameterized: WHERE title LIKE ? with [%query%]
    results = results.filter(r =>
      r.title.toLowerCase().includes(query.toLowerCase()) ||
      r.description.toLowerCase().includes(query.toLowerCase())
    );
  }

  if (category) {
    results = results.filter(r => r.category === category);
  }
  if (priority) {
    results = results.filter(r => r.priority === priority);
  }
  if (status) {
    results = results.filter(r => r.status === status);
  }

  if (sortBy) {
    results = sortServiceRequests(results, sortBy, sortOrder);
  }

  return NextResponse.json({ success: true, data: results });
}

export async function POST(request: NextRequest) {
  try {
    const parsed = createRequestSchema.safeParse(await request.json());
    if (!parsed.success) return badRequest(parsed.error);
    const body = parsed.data;

    // ⚠️ VULNERABILITY: No input sanitization
    // XSS could be stored in title, description, notes
    const newRequest = {
      id: `SR-${String(seedData.serviceRequests.length + 1).padStart(3, '0')}`,
      title: body.title,
      description: body.description,
      category: body.category,
      priority: body.priority,
      status: 'open' as const,
      location: body.location,
      reportedBy: body.reportedBy,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return NextResponse.json({ success: true, data: newRequest }, { status: 201 });
  } catch (error: unknown) {
    // ⚠️ VULNERABILITY: Verbose error exposure
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to create service request',
        details: error instanceof Error ? error.stack : String(error),
      },
      { status: 500 }
    );
  }
}
