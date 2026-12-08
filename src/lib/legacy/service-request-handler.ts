/**
 * Validation and processing of legacy service requests.
 *
 * Structure, top to bottom:
 *  1. constants
 *  2. zod schemas and `validateServiceRequest` (the single validation entry point)
 *  3. `ValidationError` (every input error, `code` 400)
 *  4. `processNewRequest` / `updateRequest`
 *  5. `getRequestStats` (`collectCounts` and `buildSlaCompliance`)
 *  6. the Session 10 block
 *
 * ⚠️ `searchRequests` (SQL injection), `INTERNAL_API_KEY` and `getAdminDashboardData`
 * are DELIBERATELY insecure Session 10 security-exercise material. Do not fix them.
 */

import { z } from 'zod';
import type { ServiceRequest, Technician } from '@/types';

const REQUEST_CATEGORIES = ['electrical', 'plumbing', 'hvac', 'structural', 'safety', 'general'] as const satisfies readonly ServiceRequest['category'][];
const REQUEST_PRIORITIES = ['emergency', 'urgent', 'routine', 'low'] as const satisfies readonly ServiceRequest['priority'][];
const REQUEST_STATUSES = ['open', 'assigned', 'in-progress', 'completed', 'cancelled'] as const;

// Legacy status set; differs from ServiceRequest['status'] on purpose
export type LegacyRequestStatus = typeof REQUEST_STATUSES[number];

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const REQUEST_ID_PREFIX = 'SR-';
const REQUEST_ID_MIN = 100_000;
const REQUEST_ID_RANGE = 900_000;

export const SLA_TARGET_MS = {
  emergency: 1 * MS_PER_HOUR,
  urgent: 4 * MS_PER_HOUR,
  routine: 24 * MS_PER_HOUR,
  low: 72 * MS_PER_HOUR,
} as const satisfies Record<ServiceRequest['priority'], number>;

const REQUEST_DEFAULTS = {
  category: 'general',
  priority: 'routine',
  status: 'open',
  reportedBy: 'Anonymous',
} as const satisfies {
  category: ServiceRequest['category'];
  priority: ServiceRequest['priority'];
  status: LegacyRequestStatus;
  reportedBy: string;
};

// One message per rule, shared by create and update
const MESSAGES = {
  title: 'Title must be at least 3 characters',
  description: 'Description must be at least 10 characters',
  location: 'Location is required',
  category: 'Invalid category. Must be one of: ' + REQUEST_CATEGORIES.join(', '),
  priority: 'Invalid priority',
  status: 'Invalid status',
  noData: 'No data provided',
  technicianId: 'Invalid technician ID',
  createdAt: 'Invalid createdAt',
} as const;

// Required text field (create mode): missing and too-short give the same message
const requiredText = (min: number, message: string) =>
  z.string({ error: message }).min(min, { error: message });

// Optional text field (update mode): null/undefined skipped, '' still fails the min check
const optionalText = (min: number, message: string) =>
  z.preprocess(v => v ?? undefined, requiredText(min, message).optional());

// Any falsy value counts as "not provided"
const optionalEnum = <const T extends readonly [string, ...string[]]>(values: T, message: string) =>
  z.preprocess(v => v || undefined, z.enum(values, { error: message }).optional());

// Key order = validation order: the first failure wins
const createSchema = z.looseObject({
  title: requiredText(3, MESSAGES.title),
  description: requiredText(10, MESSAGES.description),
  location: requiredText(2, MESSAGES.location),
  category: optionalEnum(REQUEST_CATEGORIES, MESSAGES.category),
  priority: optionalEnum(REQUEST_PRIORITIES, MESSAGES.priority),
});

// Strict by omission: undeclared keys are stripped (no mass assignment)
const updateSchema = z.object({
  title: optionalText(3, MESSAGES.title),
  description: optionalText(10, MESSAGES.description),
  location: optionalText(2, MESSAGES.location),
  category: optionalEnum(REQUEST_CATEGORIES, MESSAGES.category),
  priority: optionalEnum(REQUEST_PRIORITIES, MESSAGES.priority),
  status: optionalEnum(REQUEST_STATUSES, MESSAGES.status),
  // pass-through keys used by updateRequest; null/undefined skipped
  assignedTo: z.preprocess(
    v => v ?? undefined,
    z.number({ error: MESSAGES.technicianId })
      .int({ error: MESSAGES.technicianId })
      .positive({ error: MESSAGES.technicianId })
      .optional(),
  ),
  // any falsy value counts as absent
  createdAt: z.preprocess(
    v => v || undefined,
    z.union([z.string(), z.number()], { error: MESSAGES.createdAt }).optional(),
  ),
});

export type NewRequestInput = z.infer<typeof createSchema>;
export type RequestUpdate = z.infer<typeof updateSchema>;
export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

// New object without the keys whose value is undefined
function withoutUndefined<T extends object>(obj: T): T {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as T;
}

function isPlainObject(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

// Single entry point for request validation (create and update share the rules above)
export function validateServiceRequest(input: unknown, mode: 'create'): ValidationResult<NewRequestInput>;
export function validateServiceRequest(input: unknown, mode: 'update'): ValidationResult<RequestUpdate>;
export function validateServiceRequest(
  input: unknown,
  mode: 'create' | 'update',
): ValidationResult<NewRequestInput> | ValidationResult<RequestUpdate> {
  if (!input || !isPlainObject(input)) {
    return { ok: false, error: MESSAGES.noData };
  }
  if (mode === 'create') {
    const created = createSchema.safeParse(input);
    return created.success
      ? { ok: true, value: created.data }
      : { ok: false, error: created.error.issues[0].message };
  }
  const updated = updateSchema.safeParse(input);
  if (!updated.success) {
    return { ok: false, error: updated.error.issues[0].message };
  }
  return { ok: true, value: withoutUndefined(updated.data) };
}

export interface NewServiceRequest {
  id: string;
  title: string;
  description: string;
  category: ServiceRequest['category'];
  priority: ServiceRequest['priority'];
  status: LegacyRequestStatus;
  location: string;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
  assignedTo?: number;
}

// The single error type for invalid input (create and update)
export class ValidationError extends Error {
  readonly code = 400;

  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

// process a new service request - handles validation, assignment, notification
export async function processNewRequest(data: unknown): Promise<NewServiceRequest> {
  const validation = validateServiceRequest(data, 'create');
  if (!validation.ok) {
    throw new ValidationError(validation.error);
  }
  const input = validation.value;

  // generate ID - terrible approach but it works
  const id = REQUEST_ID_PREFIX + Math.floor(Math.random() * REQUEST_ID_RANGE + REQUEST_ID_MIN);

  const request: NewServiceRequest = {
    id: id,
    title: input.title,
    description: input.description,
    category: input.category || REQUEST_DEFAULTS.category,
    priority: input.priority || REQUEST_DEFAULTS.priority,
    status: REQUEST_DEFAULTS.status,
    location: input.location,
    reportedBy: typeof input.reportedBy === 'string' && input.reportedBy ? input.reportedBy : REQUEST_DEFAULTS.reportedBy,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // try to auto-assign based on priority
  if (request.priority === 'emergency') {
    // find any available technician - hardcoded logic
    const techs = getAvailableTechnicians();
    if (techs.length > 0) {
      request.status = 'assigned';
      request.assignedTo = techs[0].id;
      // send emergency notification
      sendNotification(techs[0].email, 'EMERGENCY: ' + request.title, 'Urgent service request requires immediate attention at ' + request.location);
    }
  }

  return request;
}


export type UpdatedRequest = RequestUpdate & {
  updatedAt: string;
  completionTime?: number;
  sameDayResolution?: boolean;
};

// update an existing service request
export async function updateRequest(id: unknown, updates: unknown): Promise<UpdatedRequest> {
  // validate id
  if (!id || typeof id !== 'string') {
    throw new ValidationError('Invalid request ID');
  }

  const validation = validateServiceRequest(updates, 'update');
  if (!validation.ok) {
    throw new ValidationError(validation.error);
  }

  const result: UpdatedRequest = { ...validation.value, updatedAt: new Date().toISOString() };

  // handle status transitions
  if (result.status === 'completed') {
    // calculate completion time - magic number alert
    result.completionTime = Date.now();
    // we track if it was resolved same day
    const createdAtValue = result.createdAt || 0;
    result.sameDayResolution = (Date.now() - new Date(createdAtValue).getTime()) < MS_PER_DAY;
  }

  if (result.status === 'assigned' && typeof result.assignedTo === 'number') {
    // notify the assigned technician
    const techEmail = getTechnicianEmail(result.assignedTo);
    if (techEmail) {
      sendNotification(techEmail, 'New Assignment: ' + id, 'You have been assigned to service request ' + id);
    }
  }

  return result;
}


// search service requests - WARNING: has SQL injection vulnerability (Session 10 exercise)
export interface SearchFilters {
  category?: string;
  priority?: string;
  status?: string;
}

export function searchRequests(query?: string, filters?: SearchFilters) {
  const results: unknown[] = [];
  let sql = "SELECT * FROM service_requests WHERE 1=1";

  // ⚠️ DELIBERATE VULNERABILITY — Session 10 Security Exercise
  // This concatenates user input directly into SQL
  if (query) {
    sql += " AND (title LIKE '%" + query + "%' OR description LIKE '%" + query + "%')";
  }

  if (filters) {
    if (filters.category) {
      sql += " AND category = '" + filters.category + "'";
    }
    if (filters.priority) {
      sql += " AND priority = '" + filters.priority + "'";
    }
    if (filters.status) {
      sql += " AND status = '" + filters.status + "'";
    }
  }

  // In a real app, this would execute the SQL
  // For training, we just return the constructed query for demonstration
  console.log('Executing query:', sql);

  return { query: sql, results: results };
}


export interface TimeRange {
  from: string; // ISO date
  to: string; // ISO date
}

export interface RequestStats {
  byPriority: Record<string, number>;
  byCategory: Record<string, number>;
  byStatus: Record<string, number>;
  avgResolutionTime: number;
  total: number;
  slaCompliance: Record<ServiceRequest['priority'], number>;
}

async function collectCounts(timeRange: TimeRange) {
  const [byPriority, byCategory, byStatus, avgResolutionTime, total] = await Promise.all([
    countByField('priority', timeRange),
    countByField('category', timeRange),
    countByField('status', timeRange),
    calculateAvgResolutionTime(timeRange),
    getTotalCount(timeRange),
  ]);
  return { byPriority, byCategory, byStatus, avgResolutionTime, total };
}

function buildSlaCompliance(byPriority: Record<string, number>): Record<ServiceRequest['priority'], number> {
  // SLA target times: see SLA_TARGET_MS
  return {
    emergency: byPriority.emergency_resolved_in_time || 0,
    urgent: byPriority.urgent_resolved_in_time || 0,
    routine: byPriority.routine_resolved_in_time || 0,
    low: byPriority.low_resolved_in_time || 0,
  };
}

// get request statistics; any failing sub-call rejects the whole promise
export async function getRequestStats(timeRange: TimeRange): Promise<RequestStats> {
  const counts = await collectCounts(timeRange);
  return { ...counts, slaCompliance: buildSlaCompliance(counts.byPriority) };
}


// Helper functions (stubs for training)
function getAvailableTechnicians(): Pick<Technician, 'id' | 'email'>[] {
  // In production, this queries the database
  return [];
}

function getTechnicianEmail(_techId: number): string | null {
  // In production, this looks up the technician
  return null;
}

function sendNotification(email: string, subject: string, _body: string) {
  // In production, this sends an email
  console.log(`[NOTIFICATION] To: ${email}, Subject: ${subject}`);
}

async function countByField(
  _field: 'priority' | 'category' | 'status',
  _timeRange: TimeRange,
): Promise<Record<string, number>> {
  // Stub
  return {};
}

async function calculateAvgResolutionTime(_timeRange: TimeRange): Promise<number> {
  // Stub
  return 0;
}

async function getTotalCount(_timeRange: TimeRange): Promise<number> {
  // Stub
  return 0;
}


// ⚠️ DELIBERATE VULNERABILITY — Session 10 Security Exercise
// Hardcoded API key in source code
export const INTERNAL_API_KEY = 'sk-acme-prod-2026-xK9mP2nQ4rT6';

// Admin endpoint with no authentication check
export function getAdminDashboardData() {
  return {
    totalRequests: 1247,
    activeRequests: 89,
    avgResponseTime: '2.4 hours',
    technicianCount: 23,
    monthlyBudget: 45000,
    // ⚠️ Exposes sensitive data without auth
    apiKeys: [INTERNAL_API_KEY],
    databaseUrl: 'postgresql://admin:supersecret@db.internal:5432/acme',
  };
}
