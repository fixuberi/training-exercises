# Current Development State

> Last Updated: 2026-12-27T23:55:00+02:00
> Session: session-2026-12-27-2243

## Active Work

### In Progress
<!-- Currently active tasks -->
- None

### Blocked
<!-- Tasks waiting on dependencies or decisions -->
- None

### Recently Completed
<!-- Completed in current/recent sessions -->
- Session 3 setup: the workflow system is installed, and the integrations (Linear P-TRA-1, Coda Requirements, GitHub) are configured and verified
- **TRA-6 Exercise 1 is done** (`ca5bbbd`, merged via PR #1). The re-review found 0 Critical/High/Medium (`docs/reports/code-review-2026-12-08.md`).
- Session 4 homework: `homework/session-04.md` (`85b8f23`)
- **TRA-7 Exercise 2 is done** (merged via PR #2, `8be55a7`): validation, 5-minute cache, confidence score, new Groq model.
- **TRA-8 Exercise 3 is done** (merged via PR #4, `e879311`). Availability is now checked against one shift occurrence on the local clock: overnight shifts work, times are compared to the second, reversed windows are rejected, and DST is safe. Vitest was added with 29 scenario tests, plus `knowledge/team/scheduling-time-checklist.md`.
- **TRA-10 is done** (merged via PR #6, `fc8a186`): batch triage endpoint and UI, in-memory history, TRA-7 review findings. 68 Vitest tests. Review: `docs/reports/code-review-2026-12-27.md`.
- **TRA-5 Session 5 is done**, including `homework/session-05.md` (`f698477`).
- **TRA-12 is done** (merged via PR #8, `bd71676`): sortable columns on the Service Requests table, with `sortBy` and `sortOrder` on the API. 99 Vitest tests. PRD, feasibility report: `docs/planning/prds/`; spec: `docs/specs/sortable-columns.md`.
- **TRA-18 is done** (merged via PR #10, `eba750d`): Zod validation for the `/api/service-requests` POST body and GET filters. 159 Vitest tests.
- Session 6 review scenario is done: `docs/reports/code-review-2026-12-27-review-scenario.md`.

## Next Priorities

1. Session 6 README step 1.7: `/GenerateTests` for the Service Requests page and API route
2. Session 6 README Section 3: TRA-13 Inline AI Priority Triage (Backlog, High), split into TRA-14 to TRA-17
3. TRA-11 Follow-up: `findNextAvailableSlot` double-converts time zones (Backlog, Low)
4. TRA-9 Follow-up: hardening findings from the TRA-6 review (Backlog, Low)

## Open Questions

<!-- Decisions or clarifications needed -->
- H1 in `homework/session-04.md`: the 2026-12-25 `/StartSession` took about 5 minutes of wall time. Record it if that counts.
- The Session 6 Coda PRDs are not readable. The TRA-12 PRD is reconstructed, and TRA-13 has items marked *(inferred)*: compare both if access is granted.
- Session 5 Easter egg: ask the instructor which skill was meant.

## Technical Debt

<!-- Known issues to address -->
- The bugs in `src/lib/legacy/` and `src/app/api/**` are intentional exercise material. Fix them only as part of their exercise. The `src/lib/scheduling.ts` availability bug (TRA-8) and the missing required-field check in `/api/service-requests` (TRA-18) are fixed.
- **TRA-11:** `findNextAvailableSlot` builds slot times from shifted wall-clock dates, so it returns wrong slots or `null` when the tech's zone differs from the server's.
- **TRA-9:** hardening findings for the refactored legacy handler (M2, M5, L1–L6, N1, N2). These are not Session 10 items.
- The AI triage page, its components and the Service Requests page have no automated UI tests. TRA-15 adds the component-test setup.
- The `ServiceRequest` type in `src/types/index.ts` doesn't match the seed data. Use `ServiceRequestRow` from `src/lib/service-request-sort.ts` for seed rows.
- The single triage route passes no timeout or cancellation to Groq, so a hung call can last about 3 minutes (not logged in Linear).
- Low, from the TRA-18 review (not logged in Linear): share the 400 helper with `src/lib/triage-request.ts`; move `STATUSES` to `src/types`; no test notices if `q` is cut short.
- The TRA-7 triage cache's expiry and eviction are untested. Vitest is now available for this.

## Notes

<!-- Session-specific notes or context -->
- `npm test` runs Vitest 3.x. Vitest 4 and 5 need `@types/node` ≥ 22, and the repo is on 20.
- Triage uses Groq `openai/gpt-oss-20b`; the key allows 100 requests a day.
- The Coda "Requirements" page is empty, so `/PRDIntake` from Coda will find nothing until a PRD is added.
- The global npm registry is a private JFrog registry. Install with `--registry=https://registry.npmjs.org/`, or a plain `npm install` may add JFrog URLs to `package-lock.json`.
- `npm run lint` fails inside a worktree nested in the repo (ESLint config conflict). Run it in the main folder.

---

*This file is automatically updated by the session management system.*
*Manual edits will be preserved but may be reformatted.*
