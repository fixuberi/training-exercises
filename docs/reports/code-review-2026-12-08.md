# Code review: `src/lib/legacy/service-request-handler.ts`

- **Date:** 2026-12-08
- **Commit:** `ca5bbbd` (TRA-6)
- **Focus:** architecture, security
- **Agent:** `reviewer`

## Summary

| Files | Lines | Critical | High | Medium | Low | Passed |
|-------|-------|----------|------|--------|-----|--------|
| 1 | 380 | 0 | 0 | 0 | 2 | ✅ |

- `tsc --noEmit` is clean.
- `eslint --no-ignore` is clean.
- There is no `any`.
- Nothing in `src/` imports this module.

## New findings

| # | Sev | Lines | Finding | Fix |
|---|-----|-------|---------|-----|
| N1 | Low | 66–71 | Text fields that are only whitespace pass validation, because `.min(n)` runs without `.trim()`. For example, `title: '   '` is accepted. The original code had the same gap. | `z.string().trim().min(n)` |
| N2 | Low | 78, 86 | `createSchema` is a `looseObject`, so unknown keys survive in the `'create'` value. `processNewRequest` picks fields explicitly, so it is safe today. A future caller of the exported validator could get mass assignment. | `z.object` or `.pick()` for create; keep `reportedBy` explicit |

## Known (TRA-9), still open

- **M2:** the same-day flag trusts the `createdAt` the client sends.
- **M5:** there are no length caps, no id format check and no control-character stripping, and `TimeRange` isn't validated.
- **L1–L6:** unchanged.
- **L5:** also covers the assignment notification (lines 238–243).

## Intentional (Session 10), not counted

- **`searchRequests`:** SQL concatenation, and the SQL is logged.
- **`INTERNAL_API_KEY`:** hardcoded secret.
- **`getAdminDashboardData`:** no auth, and it leaks the key and the DB URL.

## Intended contract changes

These changes come from TRA-6 and the exercise, which asks to remove the callbacks:

- **Async API:** the API is now promise-based and throws `ValidationError`.
- **Messages:** one message per rule.
- **`updateRequest` keys:** only declared keys are returned.
- **`assignedTo`:** must be a positive integer.

No importers exist.

## Architecture verdict

- One validation entry point, with a shared message table and constants.
- A typed error, and the Session 10 code is fenced at the end of the file.
- There is no authorization or ownership check. That is acceptable for a stub lib; the future API route must enforce it.
