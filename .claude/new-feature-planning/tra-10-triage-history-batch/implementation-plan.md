# TRA-10: triage history, batch endpoint, review findings

Status: **approved** (2026-12-27), merged (2026-12-27) · Branch: `feature/TRA-10-triage-history-batch` from `main`
Sources: Linear TRA-10, [exercise 2](../../../exercises/session-5/exercise-2-implement.md), [TRA-7 plan](../tra-7-ai-triage-enhancements/implementation-plan.md), [TRA-7 review](../../../docs/reports/code-review-2026-12-25.md). The Coda Requirements page is empty.

## Scope

- **In:** history panel, batch endpoint and batch input, L1 (enum case), L2 (one source for allowed values), `tailwind.config` scanning `src/lib`.
- **Out, Session 10 material that stays as it is:** no rate limiting and verbose 500 errors in the existing [route.ts](../../../src/app/api/ai/triage/route.ts).

## Architecture

```text
page.tsx ─ single → POST /api/ai/triage ───────┐
         └ batch  → POST /api/ai/triage/batch ─┴→ triageServiceRequest() → cache or Groq
         └ history: client state, filled by both modes
```

`triageServiceRequest()` stays the only path to the cache and Groq. The batch route calls it per item.

| File | Change |
|---|---|
| `src/types/index.ts` | Allowed values as constants, unions derived from them; `TriageResult` uses the unions (L2); batch item type |
| `src/lib/groq.ts` | Schema built from those constants (L2); trim and lowercase enum values before the check (L1) |
| `src/lib/triage-request.ts` (new) | Request schemas, JSON parsing and the 400 response, shared by both routes |
| `src/app/api/ai/triage/route.ts` | Import the shared schema; behaviour unchanged |
| `src/app/api/ai/triage/batch/route.ts` (new) | Batch endpoint |
| `src/app/ai-triage/` | `page.tsx` owns state and requests; `_components/` holds the mode switch, inputs, batch results, history and result card |
| `tailwind.config.ts` | Add `./src/lib/**` to `content` |
| `vitest.config.ts` (new) | Resolves `@/` imports in tests |

## Batch contract

- Request: `{ descriptions: string[] }`, 1–10 items, each under the same rules as a single description.
- Any invalid item → 400 for the whole request, before any Groq call. `issues[].path` names the item, e.g. `descriptions.3`.
- Unexpected errors return a short message; details go to the server log. The new route doesn't copy the Session 10 flaws, except that it has no rate limit either.

## Decisions

| # | Question | Recommendation | Answer |
|---|---|---|---|
| Q1 | One item fails at Groq: what happens to the rest? | Return 200 with a success or error per item | As recommended |
| Q2 | Run items one at a time or in parallel? | One at a time: duplicates hit the cache, no request bursts; slower for 10 items | As recommended |
| Q3 | Does history survive a page refresh? | No: React state only, as TRA-10 says | As recommended |
| Q4 | How are batch descriptions entered? | One textarea, one description per line | As recommended |

## Steps

- [x] 0. Q1–Q4 answered, plan approved
- [x] 1. API chunk: types, L1, L2, shared schema, batch route, Vitest tests with Groq stubbed (`api-route-designer`, Sonnet)
- [x] 2. UI chunk: history panel, batch mode, Tailwind config (`react-component-writer`, Sonnet)
- [x] 3. `npm test`, `npm run lint`, `npm run build`, `curl` checks of the batch route
- [x] 4. UI check (user)
- [x] 5. `/ReviewCode`, fix findings, PR
- [x] 6. Browser look at M1 and L1 (user)
- [x] 7. Merge (user); TRA-10 → Done

If time runs out, stop after step 1: it can be merged alone.

## Progress log

- 2026-12-27: plan written; TRA-10 → In Progress.
- 2026-12-27: Q1–Q4 answered as recommended; plan approval pending.
- 2026-12-27: plan approved; branch created from `main` (`f698477`); API chunk started.
- 2026-12-27: API chunk done and diff reviewed. 59 tests (30 new), lint, type check and build pass. Not tested: real Groq calls, `curl` (step 3). For the UI chunk: the limit of 10 is private to `triage-request.ts`, a server module; the page needs it from a shared place.
- 2026-12-27: API chunk reviewed by the user and committed (`a1b0b34`); UI chunk started.
- 2026-12-27: UI chunk done and diff reviewed; `MAX_BATCH_SIZE` moved to `src/types`. 59 tests, lint, type check and build pass. `curl` against real Groq passes: valid, duplicate (cached), blank item, empty, 11 items, malformed JSON. The UI has no automated tests; user check pending.
- 2026-12-27: UI chunk committed (`6ae573f`); UI check done by the user; code review started.
- 2026-12-27: code review done: 0 Critical, 0 High, 1 Medium, 5 Low, all open, see [report](../../../docs/reports/code-review-2026-12-27.md).
- 2026-12-27: all 6 review findings fixed and verified (68 tests, disconnect and 401 against a stub); M1 and L1 need a browser look before merging. PR opened.
- 2026-12-27: M1 and L1 UI check done by the user.
- 2026-12-27: merged via PR #6 (`fc8a186`); TRA-10 → Done.
