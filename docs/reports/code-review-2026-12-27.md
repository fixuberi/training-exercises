# Code review: AI triage batch endpoint and history (TRA-10)

- **Date:** 2026-12-27
- **Commits:** `a1b0b34`, `6ae573f`
- **Scope:** `main...feature/TRA-10-triage-history-batch`
- **Focus:** architecture, security
- **Agent:** `reviewer`; findings checked against the code by the main session

## Summary

| Critical | High | Medium | Low |
|----------|------|--------|-----|
| 0 | 0 | 1 (fixed) | 5 (fixed) |

## Findings

| # | Sev | Where | Finding | Status |
|---|-----|-------|---------|--------|
| M1 | Medium | `page.tsx`, `handleTriage` | A late single-mode response replaces the card the user has opened since, so they could copy the wrong customer response. It also appears in Batch mode after a switch. | ✅ Fixed: the result is selected only if the user has not navigated since submitting; it always goes to history |
| L1 | Low | `page.tsx`, `describeIssue` | "Description N" skips blank lines, so it can point to the wrong textarea line. | ✅ Fixed: errors read "Line N" with the real line number |
| L2 | Low | `batch/route.ts` | A missing or revoked key gives 200, and every row says "Please try again", which never helps. | ✅ Fixed: a missing key, 401 or 403 stops the batch; finished results are kept and the rest say the service is unavailable |
| L3 | Low | `batch/route.ts` | The loop has no overall deadline and doesn't check whether the client has gone, so it can keep spending quota. | ✅ Fixed: stops on disconnect; 60 s deadline for starting items; 15 s timeout and 1 retry per call |
| L4 | Low | Both `route.test.ts`, `page.tsx` | `response.json()` returns an implicit `any`. | ✅ Fixed in the tests. The page keeps its typed assignment, the pattern already on `main` |
| L5 | Low | `route.test.ts` (single) | The verbose 500 body (Session 10 material) and the cached response have no tests. | ✅ Fixed: both are tested |

## Known, left as is (Session 10 exercise)

- No rate limiting on either route; one batch request can make up to 10 triage calls.
- Verbose 500 errors in the single route.

## Not checked

- Screen readers. The page has no automated tests; the user checked M1 and L1 in the browser.

## Fix verification

- 68 tests, lint, type check and build pass.
- With a local stub in place of Groq under `next start`: a client disconnect cancelled the call in flight and started no more; a 401 on item 2 of 4 kept item 1 and made no further calls.
- Remaining limit: the 60 s deadline is not a hard cap. An item started just before it can still run its two attempts, and a `retry-after` wait inside `groq-sdk` ignores aborts.
