# Code review: Session 6 review scenario (junior "search" PR)

- **Date:** 2026-12-27
- **Scope:** `GET` in `src/app/api/service-requests/route.ts`, on the scratch branch `scratch/review-scenario` (never committed, deleted after the exercise)
- **Agent:** `reviewer`; main findings checked by the main session

## Review 1: junior PR as written (architecture, security)

**Verdict: request changes.** The reviewer caught the SQL injection without being told about it.

| Sev | Finding |
|-----|---------|
| Critical | Doesn't compile: `query +=` reassigns a `const`, so `npm run build` fails for the whole app |
| High | Wrong logic even with `let`: `query` is the `q` search text, not SQL, so every search returns an empty list |
| Medium | SQL injection pattern. Not exploitable today (the route runs no SQL); Critical with a real database |
| Medium | Overlaps `q`, reuses a variable from the Session 10 code, skips the Zod schema |
| Medium | No input validation |
| Medium | No tests; the 15 existing tests still passed |

## Review 2: secure version (security)

**Verdict: approve.** No security problem found in the running code. 112 tests, lint, type check and build passed.

- `search` is in the route's Zod schema: trimmed, max 100 characters, structured 400
- In-memory, case-insensitive title filter; `'`, `%` and `_` are plain text
- For a real database, bind an escaped term: `WHERE title LIKE ? ESCAPE '\'`

| Sev | Finding | Status |
|-----|---------|--------|
| Low | SQLite's `LIKE` stops reading the pattern at a NUL character, so the example SQL would match every row for `?search=%00`. The in-memory filter is not affected | Not fixed; reject NUL in the schema before using the SQL |

Not tested through a running server; the handler was called directly.

## Takeaways

- Passing tests and lint did not catch a PR that breaks the build. Run `tsc --noEmit` as well.
- The deliberate Session 10 items were unchanged in both versions.
