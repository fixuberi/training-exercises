# Feasibility Report: session-6

**Feature:** Sortable Columns for Service Requests ([PRD](session-6.md), section 1 only)
**Date:** 2026-12-27
**Team:** 1 FE, a full-stack solo developer
**Source:** supplied by the user; the template roster is ignored, so no velocity weighting
**Timeline:** 1 session (about 2 h)

> The PRD is reconstructed from the exercise README; the Coda original was not accessible. `/PRDValidate` and `/PRDEnrich` were not run separately: the enrichment was done inline.

## Technical Feasibility: HIGH

The current stack covers it: no new services, dependencies or migration.

## Resource Estimate

- **Size:** S, about 2 story points (my estimate, not from Linear)
- **Effort:** up to about 1.5 h, or 0.25 person-days at 6 h/day
- **Basis:** the TRA-10 session took 1 h 24 min for a batch endpoint, batch UI, history panel and review fixes. This feature is smaller.
- **Timeline fit:** YES, with about 30 min spare

| Work | Role | Share |
|------|------|-------|
| Sort helper, `sortBy`/`sortOrder` and zod validation in the GET route | API | 30% |
| Client component, sortable headers, loading and error states | UI | 35% |
| Unit and route tests | Testing | 20% |
| Review and manual UI check | Review | 15% |

## Integration Touchpoints

Complexity: 2/10

1. `GET /api/service-requests`: low risk; nothing in `src/` calls it yet
2. `src/app/service-requests/page.tsx`: medium risk; moves from server rendering to client fetching
3. `src/data/seed.json`: read-only, low risk

## Prerequisites

1. A feature branch from an updated `main` (the current branch is already merged)
2. A Linear issue for the feature; none exists yet
3. No infrastructure, access or spikes needed

## Risk Summary

- **RED:** none
- **AMBER:** the original PRD may differ from the reconstruction. Compare them if you get access.
- **AMBER:** moving to client fetching adds loading and error states, and fast clicks can return out of order. Ignore or abort stale responses.
- **AMBER:** the route holds deliberate Session 10 vulnerabilities. Validate only the two new params and leave the rest as it is.
- **AMBER:** the `ServiceRequest` type doesn't match the seed data. Don't use it for the sort helper.
- **AMBER:** header clicks have no automated coverage, so they need a manual check.
- **GREEN:** 8 rows, so performance is not a concern.
- **GREEN:** baseline is healthy: 68 Vitest tests pass.

## Recommendation: PROCEED

Conditions:

- [x] Put the sort logic in a pure helper with unit tests (ranks, ties, unknown last, both directions)
- [x] Keep the API order unchanged when `sortBy` is missing
- [x] Leave the Session 10 vulnerabilities and the PRD's Zod bug fix out of this change
- [x] Check the UI by hand: first load, each header, rapid toggling

**If time runs short:** finish the helper, API and tests first, then the UI.
