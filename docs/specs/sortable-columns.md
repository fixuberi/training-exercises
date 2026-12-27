# Sortable Columns for Service Requests: Specification

> Status: **implemented**, merged via PR #8 (`bd71676`) 2026-12-27
> Issue: TRA-12 | PRD: [session-6](../planning/prds/session-6.md) | [Feasibility](../planning/prds/session-6-feasibility.md)
> Created: 2026-12-27

## Design

The API sorts and the page asks for an order. All ordering rules live in one pure helper.

### 1. Sort helper: `src/lib/service-request-sort.ts` (new)

- Exports `SORT_COLUMNS`, `SORT_ORDERS`, their types, a row type taken from the seed data (type-only import), and `sortServiceRequests(rows, sortBy, sortOrder)`.
- Returns a new array and never changes its input.
- `SORT_COLUMNS`: `id`, `title`, `category`, `priority`, `status`, `location`.

| Column | `asc` means |
|--------|-------------|
| `priority` | emergency, urgent, routine, low (from `PRIORITIES`) |
| `status` | open, assigned, in-progress, completed |
| `id` | numeric-aware, so SR-2 comes before SR-10 |
| `title`, `category`, `location` | A to Z, ignoring case |

- Unknown priority and status values are last in both directions.
- Ties: ID ascending in both directions.

### 2. API: `GET /api/service-requests` (changed)

| Param | Values | When missing |
|-------|--------|--------------|
| `sortBy` | one of `SORT_COLUMNS` | current order is kept |
| `sortOrder` | `asc`, `desc` | `asc`; has no effect without `sortBy` |

- Filters run first, then sorting.
- An invalid value returns 400 with `{ success: false, error, issues }`, the same shape as the triage API.
- Only these two params are validated. `POST`, the other params and the Session 10 vulnerability comments are not touched.

### 3. UI: `src/app/service-requests/`

- `page.tsx` (changed): client component that fetches the API. Starts with `priority` / `asc`.
- `_components/SortableHeader.tsx` (new): a `<th>` with `aria-sort` and a real `<button>`, so it works from the keyboard. Shows ▲ or ▼ on the active column.
- Clicking the active column flips the direction. Clicking another column starts at `asc`. [inferred]
- Each new sort aborts the previous request, so the last click wins.
- States: loading text on first load, old rows stay visible while re-sorting, an error message with a Retry button, and "No service requests" when empty.
- Cells, links and badges keep their current look.

## Trade-off

Client fetching adds a short loading state on first load. Sorting through URL params in a server component would avoid it and fit the CLAUDE.md default, but the exercise README asks for the client component (R2), so the spec follows the README.

## Tests

- Helper: every column in both directions, rank order, ties, unknown values last, input unchanged, empty input.
- Route: each `sortBy`, default `asc`, no `sortBy`, filter plus sort, 400 for invalid values.
- Page: manual check only; the repo has no component-test setup.

## Steps

- [x] Linear issue and branch from `main`
- [x] **Checkpoint 1:** spec approved
- [x] Chunk A: helper, route and tests (`api-route-designer`, Sonnet)
- [x] **Checkpoint 2:** review chunk A before the UI files are created
- [x] Chunk B: header component and page (`react-component-writer`, Sonnet)
- [x] **Checkpoint 3:** review chunk B, with the manual UI check by the user
- [x] Lint, tests and build pass; Linear updated

No database changes, so the migration checkpoint doesn't apply.
