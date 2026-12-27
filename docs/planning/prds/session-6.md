---
title: "Session 6: Sortable Columns for Service Requests"
slug: session-6
status: feasibility-assessed
complexity: S
provenance: "reconstructed, Coda PRD not accessible"
created: 2026-12-27
updated: 2026-12-27
---

# PRD: Session 6

> ⚠️ **Reconstructed, Coda PRD not accessible.** Rebuilt from [exercises/session-6/README.md](../../../exercises/session-6/README.md) and the current code. The original is [PRD: Session 6](https://coda.io/d/_dk2U-31c43Y/PRD-Session-6_sucfiFW5) in the course doc.
>
> Source tags: **[README]** stated there, **[code]** seen in the repo, **[inferred]** my reading, **[answer]** decided by the user.

## 1. Feature: Sortable Columns for Service Requests

### Problem
- The Service Requests table shows rows in seed-file order and can't be sorted. [code]
- Users can't bring the most important requests to the top. [inferred]

### User story
As a facility manager, I want to sort the Service Requests table by a column, so that I can find the requests that need attention first. [inferred]

### Requirements
- **R1** `GET /api/service-requests` accepts `sortBy` and `sortOrder` query params. [README]
- **R2** The Service Requests page becomes a client component with sortable table headers. [README]
- **R3** Clicking a header re-renders the table in the new order. [README]
- **R4** Priority sorts by rank, not alphabetically. [README: "priority ordering logic"] Rank: emergency, urgent, routine, low. [code: `PRIORITIES`]
- **R5** Unknown priority values sort to the bottom. [README]
- **R6** Empty results and rapid sort toggling are handled. [README]
- **R7** Invalid `sortBy` / `sortOrder` values return 400, validated with `zod`. [inferred from the CLAUDE.md convention]
- **R8** All six visible columns are sortable: ID, Request, Category, Priority, Status, Location. [answer Q1]
- **R9** On page load the table is sorted by priority, emergency first. [answer Q2]
- **R10** Ties are broken by ID ascending, in both sort directions. [answer Q3]
- **R11** Status sorts in workflow order: open, assigned, in-progress, completed. Unknown values go last. [answer Q4]
- **R12** Unknown priority and status values stay last in both directions. [inferred from R5]
- **R13** Without `sortBy`, the API keeps its current order; the page requests its default sort explicitly. [inferred]

### Out of scope
- Fixing the deliberate Session 10 vulnerabilities in the route. [code]
- Inline AI triage, which has its own PRD. [README 1.4]
- Pagination and multi-column sort. [inferred]

### Acceptance criteria
- [x] API returns correctly ordered data for each valid sort param
- [x] Existing `q`, `category`, `priority` and `status` filters still work with sorting
- [x] The active column and direction are visible, and exposed through `aria-sort` [inferred]
- [x] Unknown priorities are last
- [x] First load shows emergency requests on top
- [x] Tied rows are in ID order in both directions
- [x] An invalid `sortBy` or `sortOrder` returns 400
- [x] After rapid toggling, the table matches the last click

### Questions and answers (2026-12-27)

| # | Question | Answer |
|---|----------|--------|
| Q1 | Which columns are sortable? | All six shown |
| Q2 | What is the default order on page load? | Priority, emergency first |
| Q3 | How are ties broken? | ID ascending, in both directions |
| Q4 | How does Status sort? | Workflow order, unknown last |

### Technical enrichment

**Complexity: S** (confidence: medium, because the PRD is reconstructed)

- **Reuse:** `PRIORITIES` in `src/types/index.ts` gives the rank. The `fetch` and loading/error pattern is in `src/app/ai-triage/page.tsx`, and zod handling is in `src/lib/triage-request.ts`.
- **New:** a pure sort helper (rank maps, tie-break, unknown last), used by the API route.
- **Consumers:** nothing in `src/` fetches `GET /api/service-requests` today, so the page becomes its first caller.
- **Conflict:** the `ServiceRequest` type doesn't match the seed data (numeric ID, `created_at`, other status names). Type the helper from the seed shape, and don't change the shared type here.
- **Test gap:** Vitest covers route handlers and pure functions. There is no jsdom or Testing Library, so header clicks can't be tested automatically yet.

## 2. Bug fix: Add Zod Validation to API Routes

Separate work item, handled in README Section 2. **Not part of the feasibility assessment.**

- `POST /api/service-requests`: no validation; accepts empty titles and invalid categories or priorities. [README]
- `GET /api/service-requests`: invalid param values silently return empty results. [README]
- `POST /api/ai/triage`: the README reports manual `if` checks, but this is already fixed: the route uses `triageRequestSchema`. Leave it out of the bug ticket. [code]
