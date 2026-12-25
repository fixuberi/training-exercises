# Code review: AI triage route and `groq.ts`

- **Date:** 2026-12-25
- **Commit:** `7d565a7` (TRA-7)
- **Files:** `src/app/api/ai/triage/route.ts`, `src/lib/groq.ts`
- **Focus:** architecture, security
- **Agent:** `reviewer`

## Summary

| Critical | High | Medium | Low | Passed |
|----------|------|--------|-----|--------|
| 0 | 0 | 1 (fixed) | 2 (open) | ✅ |

## Findings

| # | Sev | Where | Finding | Status |
|---|-----|-------|---------|--------|
| M1 | Medium | `groq.ts`, reply check | An AI reply with an unknown value (e.g. category `plumber`) sent the raw Zod issue list to the client, in every environment, and the page printed it. | ✅ Fixed: short error to the client, details in the server log |
| L1 | Low | `groq.ts`, reply schema | Enum values are case-sensitive, so `"Urgent"` fails the request. | Open. Trim and lowercase before the check |
| L2 | Low | `groq.ts`, `types/index.ts` | The allowed values are defined twice and `TriageResult` uses plain `string`, so the two can drift apart without a compile error. | Open. Reuse the union types and tie the schema to them |

M1 was checked before and after the fix with a local stub in place of Groq. The stub also confirmed that a bad reply is not cached and that confidence `0.85` becomes `null`.

## Known, left as is (Session 10 exercise)

- No rate limiting on the endpoint.
- Verbose 500 errors, with a stack trace in development.
