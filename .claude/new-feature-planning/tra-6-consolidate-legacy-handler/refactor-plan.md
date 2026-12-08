# TRA-6 — Consolidate legacy service-request-handler

- **Issue:** [TRA-6](https://linear.app/training-exercises/issue/TRA-6) (parent TRA-5, Session 5 Exercise 1)
- **Branch:** `refactor/TRA-6-legacy-handler` (from `main` @ `497df44`)
- **Target:** [`src/lib/legacy/service-request-handler.ts`](../../../src/lib/legacy/service-request-handler.ts)
- **Command:** `/RefactorCode goal="consolidate"`
- **Status:** DONE — chunks 1–3 and the review fixes are verified and committed. Follow-up: TRA-9.

## 1. Current code analysis

### Usages and safety checks

| Check | Result |
| --- | --- |
| Callers in `src/` | **None.** Only docs and exercises reference the file, so public signatures can change without breaking any call site. |
| Server/client boundary | n/a: plain TS module, no React, not imported by any route |
| Tests | None (no test script in repo) |
| Lint | `src/lib/legacy/**` is ignored by ESLint (`.eslintrc.json`) |
| Type-check baseline | `npx tsc --noEmit` exits 0 (2026-12-08) |
| External deps | None. Stubs: `getAvailableTechnicians`, `getTechnicianEmail`, `sendNotification`, `countByField`, `calculateAvgResolutionTime`, `getTotalCount` |
| Out-of-scope code (Session 10) | `searchRequests` (SQL injection), `INTERNAL_API_KEY`, `getAdminDashboardData` are referenced by `exercises/session-10/*`. Leave them unchanged. |

### Duplication inventory (the "consolidate" targets)

| # | Duplication | Where |
| --- | --- | --- |
| D-1 | Field rules title ≥3, description ≥10, location ≥2, category ∈ set, priority ∈ set, written twice | `processNewRequest` L30–53, `updateRequest` L95–123 |
| D-2 | Same rules, **different messages** (e.g. "Title is required and must be at least 3 characters" vs "Title must be at least 3 characters"; the category message lists the valid values only on create) | same |
| D-3 | Priority list inlined twice; status list inlined; only categories is a constant | L20, L50, L120, L126 |
| D-4 | Five copies of `if (err) { callback(null, err); return; }` in nested callbacks | `getRequestStats` L189–243 |
| D-5 | Error channel differs per function: create → `callback(null, {error, code: 400})`; update → `Promise.reject('string')` **and** `throw new Error`; stats → `callback(null, err)`. Callbacks use a `(result, error)` order, the reverse of the Node `(err, result)` convention. | whole file |
| D-6 | Magic numbers: `86400000` (same-day), `900000 + 100000` (ID range), SLA ms in a comment (not used in code) | L56, L138, L229–230 |

### Behaviour to preserve (parity contract)

- Create: fields are required, so missing or empty `title`/`description`/`location` fails. `category`/`priority` are optional, and an empty string counts as absent. Defaults: `category='general'`, `priority='routine'`, `status='open'`, `reportedBy='Anonymous'`.
- Update: a field is checked only when it is not `undefined`/`null` (`category`/`priority`/`status` only when truthy), and `status` ∈ {open, assigned, in-progress, completed, cancelled}.
- Validation order: title → description → location → category → priority (→ status). The first failure wins.
- Side effects are unchanged: emergency auto-assign plus notification on create; `updatedAt`, `completionTime`, `sameDayResolution` and the assignment notification on update.

## 2. Proposed design

One shared zod-based validator. Each public function keeps one error channel. The code stays in one file (Q5), split into sections.

```text
service-request-handler.ts
├── constants      REQUEST_CATEGORIES / PRIORITIES / STATUSES (as const), RULE_MESSAGES, time constants
├── types          RequestCategory/Priority (from src/types), LegacyRequestStatus, NewRequestInput, RequestUpdate (z.infer)
├── schemas        createRequestSchema = z.looseObject(fields); updateRequestSchema = fields made optional + status
├── validateServiceRequest(input: unknown, mode: 'create' | 'update'): ValidationResult   ← single entry for D-1..D-3
├── processNewRequest / updateRequest   → call validateServiceRequest, then map the result to their own channel
├── getRequestStats                     → (chunk 2) flat async/await over promisified stubs (D-4)
└── Session 10 block                    → untouched
```

zod parity notes (Q2):

- Enum fields (`category`, `priority`, `status`): `z.preprocess(v => v || undefined, z.enum(...).optional())`, because the old code skipped falsy values in both modes.
- Text fields in update mode: `z.preprocess(v => v ?? undefined, …optional())`. `null`/`undefined` are skipped, `''` still fails.
- Text fields in create mode: `z.string({ error: msg }).min(n, { error: msg })`, so missing and too-short give the same message (Q3).
- `z.looseObject`, so the update keeps pass-through keys (`assignedTo`, `createdAt`, `reportedBy`).
- The error is `issues[0].message`. Shape key order (title → description → location → category → priority → status) keeps "first failure wins".

## 3. Decisions

| # | Decision | Options | Proposed | Answer |
| --- | --- | --- | --- | --- |
| Q1 | Scope | (a) consolidate only; (b) full TRA-6 AC in chunks, chunk 1 = consolidate | (b) | ✅ (b) full TRA-6 in 3 chunks |
| Q2 | Validator implementation | (a) hand-written rule table with `unknown` narrowing; (b) zod schemas (`base` + `.partial()`) | (a): exact parity for null/empty-string handling; zod is the convention for API routes | ✅ (b) zod, with the preprocessing listed in §2 |
| Q3 | Validation messages | (a) one message per rule, same in create and update; (b) keep the current mode-specific wording | (a): small wording change on the create path | ✅ (a) one message per rule |
| Q4 | Status type | (a) reuse category/priority from `src/types`, keep a local `LegacyRequestStatus` (open/assigned/in-progress/completed/cancelled); (b) align to `ServiceRequest['status']` | (a): the status sets differ, so (b) would change behaviour | ✅ (a) local `LegacyRequestStatus` |
| Q5 | File layout | (a) keep the single file; (b) split into a `service-request-handler/` folder | (a): exercises and Session 10 docs point at this path | ✅ (a) single file |
| Q6 | Session 10 code | Leave unchanged (set by TRA-6: "Do NOT fix the SQL injection or hardcoded API key") | unchanged | Given by TRA-6 |
| Q7 | Coding agent per chunk | `code-writer` (generic) vs the variant specialist whose expertise matches | Chunks 1–2 → `api-route-designer` (zod validation and error-handling patterns); chunk 3 → `code-writer` and `/ReviewCode` (`reviewer`) | ✅ specialists; all coding agents on Sonnet; chunk 3 agent → Q8 |
| Q8 | Chunk 3 agent | `.claude/tasks/feature-workflow.md` says "This variant does NOT use the base `code-writer` agent", while `/RefactorCode` and `CLAUDE.md` allow it as a fallback. (a) `api-route-designer` for chunk 3 too; (b) `code-writer` | (a): same file, same agent, and no doc conflict | ✅ (a) `api-route-designer` |
| Q9 | Exact merged messages (Q3) | title "Title must be at least 3 characters"; description "Description must be at least 10 characters"; location "Location is required" (already identical); category "Invalid category. Must be one of: …" (list kept); priority "Invalid priority"; status "Invalid status" | as listed | ✅ as listed |
| Q10 | `updateRequest` return value | (a) return a new validated object and leave the input alone; (b) keep mutating and returning the caller's `updates` object | (a): zod returns a copy; there are no callers that depend on the mutation | ✅ (a) new object |
| Q11 | `updateRequest(id, undefined/null)` | Today it throws a `TypeError`. (a) validation error "No data provided" (same as create); (b) keep the `TypeError` | (a) | ✅ (a) "No data provided" |
| Q12 | Create with a non-string `title` (e.g. `5`) | Old code accepted it (`(5).length < 3` is false). New: rejected with the title message. (a) accept (bug fix); (b) coerce or allow it | (a) | ✅ (a) accept |
| Q13 | Update with `null` text fields, or `''`/`0`/`null` enums | Old: the key stays in the result with that value. New: the key is dropped ("not provided"). (a) accept the drop; (b) preserve the original values | (a): the old code could null out required fields | ✅ (a) accept the drop |
| Q14 | `processNewRequest` shape | (a) `async (data: unknown): Promise<NewServiceRequest>`, callback dropped; (b) keep the callback as a wrapper | (a) | ✅ (a) |
| Q15 | Input-error type | (a) `ValidationError extends Error` with `code: 400`, used for create, update and bad id; (b) plain `Error` | (a) | ✅ (a) |
| Q16 | `timeRange` type | (a) `{ from: string; to: string }` (ISO); (b) preset union; (c) `unknown` | (a) | ✅ (a) |
| Q17 | Stats sub-queries | (a) `Promise.all`, SLA logic unchanged; (b) sequential | (a) | ✅ (a) |
| Q18 | SLA thresholds (only in a comment today) | (a) exported `SLA_TARGET_MS` record replacing the comment, not wired into the logic; (b) keep the comment only | (a): TRA-6 asks for named constants for all magic numbers | ✅ (a) |
| Q19 | File header | (a) rewrite it: a short structure description plus the kept Session 10 warning, with "YOUR TASK" and the `// TODO` line removed; (b) keep it and add a "refactored in TRA-6" note | (a) | ✅ (a) |
| Q21 | Review M4: update result has keys set to `undefined` (confirmed at runtime; `{...stored, ...result}` wipes stored fields), which contradicts Q13's "dropped" | (a) strip `undefined` keys from the validated update; (b) leave it | (a): this is what Q13 approved | ✅ (a) |
| Q22 | Review M3: notification only fires for a string `assignedTo` (my chunk 1 brief), but `Technician.id`/`NewServiceRequest.assignedTo` are `number` | (a) positive int only, and `getTechnicianEmail(number)`; (b) number or non-empty string | (a) | ✅ (a); a non-number gives "Invalid technician ID" |
| Q23 | Review M1: `z.looseObject` passes any client key (`id`, `createdAt`, `completionTime`) through update, a mass-assignment risk that already existed in `HEAD` | (a) strict `z.object` with `assignedTo`/`createdAt` declared, so unknown keys are stripped; (b) keep it loose and document | (a) | ✅ (a); `createdAt` is a string or number, otherwise "Invalid createdAt". The create schema stays loose. |
| Q24 | Remaining review items: M2 trusted `createdAt`, M5 length caps/log injection/`TimeRange` validation, L1–L6 | (a) record them in the plan and open one Linear follow-up issue under TRA-5; (b) record them in the plan only | (a) | ✅ (a) |
| Q20 | `searchRequests` | (a) only `var` → `const`/`let` and typed params; the SQL concatenation and `console.log` stay byte-identical; (b) leave it fully untouched, so TRA-6's "all `var` replaced" is not met there | (a) | ✅ (a) |

## 4. Implementation steps

Each chunk is one review unit, run by a fresh agent (Q7):

All coding agents run on **Sonnet**. Ambiguities in a chunk's brief are settled with the user before the agent is spawned (see "Clarifications before handoff" in each chunk).

| Chunk | Agent | Model | Why |
| --- | --- | --- | --- |
| 1 | `api-route-designer` | Sonnet | Its expertise is zod input validation and error-handling patterns. The edge cases are pinned down in the brief, not left to the agent. |
| 2 | `api-route-designer` | Sonnet | Unifying the error channel and async/await (its error-handling utility pattern). |
| 3 | `api-route-designer` (Q8), then `reviewer` via `/ReviewCode` | Sonnet | Same file and agent, and no conflict with `feature-workflow.md`'s "no `code-writer`". Then a separate review pass. |

Brief for `api-route-designer`: **this is a plain lib module, not a route.** Don't use `NextRequest`/`NextResponse`, prisma or auth, and don't add HTTP-shaped responses. Apply only its zod and error-handling guidance.

`nextjs-specialist`, `react-component-writer` and `schema-designer` don't fit, because there are no App Router, React or DB concerns in this file.

### Chunk 1 — Consolidate validation (goal = consolidate) ✅

- [x] 1.0 ✅ Clarifications before handoff: Q9, Q10, Q11 answered and copied verbatim into the agent brief.
- [x] 1.1 ✅ Characterization script: 53 cases, old snapshot vs new (scratchpad `tra6/char.mts`)
- [x] 1.2 ✅ `as const` constants with `satisfies`, plus a `MESSAGES` map (one message per rule)
- [x] 1.3 ✅ zod `createSchema`/`updateSchema` (`z.looseObject`) and an overloaded `validateServiceRequest(input: unknown, mode)`
- [x] 1.4 ✅ `processNewRequest` and `updateRequest` use the shared validator; the inline checks are removed
- [x] 1.5 ✅ No `var` and no `any` in the touched code; `getAvailableTechnicians` is typed
- [x] 1.6 ✅ Verified: `tsc` exits 0. ESLint shows no `no-explicit-any`; the 5 remaining errors are pre-existing, in the untouched `searchRequests`/`getRequestStats`/stubs. The Session 10 regions have no diff hunks. Differences beyond the expected list → Q12, Q13.
- [x] 1.7 ✅ Q12 (a) and Q13 (a) accepted; the code needs no changes. Commit pending (you commit).

### Chunk 2 — Async and error handling (Q1 = b) ✅

- [x] 2.0 ✅ Clarifications before handoff: Q14–Q17 answered and copied into the agent brief

- [x] 2.1 ✅ Stats stubs are async (`_`-prefixed unused params). `getRequestStats(timeRange: TimeRange): Promise<RequestStats>` uses `Promise.all` (D-4).
- [x] 2.2 ✅ `processNewRequest(data): Promise<NewServiceRequest>`. Every input error, including the bad id, throws `ValidationError` (`code: 400`) (D-5).
- [x] 2.3 ✅ Split into module-private `collectCounts` and `buildSlaCompliance`, with the SLA logic unchanged.
- [x] 2.4 ✅ Verified: 54-case comparison of chunk 1 vs chunk 2 shows only the error channel changed. `tsc` exits 0. ESLint shows exactly the 4 pre-existing errors. The chunk-2 diff has no hunks in Session 10, the header or the validator.

### Chunk 3 — Constants and wrap-up ✅

- [x] 3.0 ✅ Clarifications before handoff: Q18–Q20 all (a), copied into the brief

- [x] 3.1 ✅ Added `MS_PER_HOUR`/`MS_PER_DAY`, `REQUEST_ID_*`, exported `SLA_TARGET_MS` (not wired) and `REQUEST_DEFAULTS` (D-6)
- [x] 3.2 ✅ Header rewritten (structure plus Session 10 warning), `// TODO` removed. `searchRequests` is typed with `var` gone and its SQL lines identical to `HEAD`. Stub params are `_`-prefixed.
- [x] 3.2a ✅ Verified: 57-case comparison of chunk 2 vs chunk 3 shows 0 differences. `tsc` exits 0, ESLint reports 0 problems, `npm run build` passes. The Session 10 block and SQL lines are byte-identical to `HEAD`, and there are no `any`/`var` tokens left.
- [x] 3.3 ✅ `npm run build` passes. `/ReviewCode` (`reviewer`): refactored code has 0 Critical, 0 High, 5 Medium, 6 Low. Session 10 has 2 Critical and 1 High, as expected. Acceptance criteria are all met except "named constants", which is partly met (`SLA_TARGET_MS` unused, as decided in Q18).
- [x] 3.4 ✅ Review fixes: Q21 (no `undefined` keys, merge-safe), Q22 (positive-int `assignedTo`), Q23 (strict `updateSchema`). Follow-up TRA-9 created for Q24. 81-case comparison: 20 expected differences, 0 unexpected. `tsc` and ESLint are clean, Session 10 is still identical to `HEAD`.
- [x] 3.5 Your review and commit ✅

## 5. Risk assessment

| Risk | Level | Mitigation |
| --- | --- | --- |
| Validation behaviour drifts (null/empty/order) | Medium | Characterization script before and after (1.1, 1.6) |
| zod strips or reorders fields, or misses a falsy-skip case | Medium | `z.looseObject`, preprocess rules in §2, characterization cases for `null`, `''`, `0` |
| Public signature change (chunk 2) | Low | No callers in `src/` |
| Session 10 material accidentally "fixed" | Medium | Q6. The diff for that block must be empty. Reviewed at 3.3. |
| ESLint can't see the file | Low | Run eslint with `--no-ignore` on the file |

## 6. Progress log

| Date | Entry |
| --- | --- |
| 2026-12-08 | Analysis and plan written. Waiting for Q1–Q5. |
| 2026-12-08 | Q1–Q5 answered (Q2 → zod, the rest as proposed). Plan updated. Waiting for the go-ahead on chunk 1. |
| 2026-12-08 | Plan accepted. Agent routing changed from `code-writer` to specialists (Q7). |
| 2026-12-08 | Q7 approved, with Sonnet for every coding agent. Pre-handoff questions Q8–Q11 raised. |
| 2026-12-08 | Q8 (a), Q9 as listed, Q10 (a) answered. Q11 is waiting for confirmation. |
| 2026-12-08 | Q11 (a) confirmed. Chunk 1 handed to `api-route-designer` (Sonnet). |
| 2026-12-08 | Chunk 1 done. tsc, eslint and diff regions verified independently. The agent found 5 differences outside the expected list → Q12, Q13. Waiting for user review. |
| 2026-12-08 | Q12 (a) and Q13 (a) accepted. Chunk 1 is closed in code. Next: chunk 2 clarifications. |
| 2026-12-08 | Q14–Q17 all (a). Chunk 2 handed to `api-route-designer` (Sonnet). Chunk 1 is not committed yet, so the agent snapshots the chunk-1 state for a chunk-2-only diff. |
| 2026-12-08 | Chunk 2 done. tsc, eslint, the chunk-2 diff regions and node_modules verified independently. Chunk 3 questions Q18–Q20 raised. |
| 2026-12-08 | Q18–Q20 all (a). Chunk 3 (3.1–3.2 plus `npm run build`) handed to `api-route-designer` (Sonnet). `/ReviewCode` follows. |
| 2026-12-08 | Chunk 3 code done and verified independently against `HEAD`. Running `/ReviewCode` (3.3). |
| 2026-12-08 | Review done: 0 Critical/High in refactored code. M4 confirmed at runtime: Q13's "dropped" keys are really present as `undefined`, which the chunk 1 comparison missed because JSON hides `undefined`. M3 traced to my chunk 1 brief. Q21–Q24 raised. |
| 2026-12-08 | Q21–Q24 all (a) ("full recommendations"). Fixes handed to `api-route-designer` (Sonnet). Follow-up Linear issue being created. |
| 2026-12-08 | Q24: follow-up [TRA-9](https://linear.app/training-exercises/issue/TRA-9) created (Backlog, Low, parent TRA-5, related to TRA-6) with M2, M5 and L1–L6. |
| 2026-12-08 | Review fixes verified independently (tsc, eslint, Session 10 vs `HEAD`, M4 merge check passes). `assignedTo: 0` and falsy `createdAt` follow from the brief: 0 is rejected as an invalid technician ID, and falsy `createdAt` is dropped. Code complete; waiting for your review and commit. |
| 2026-12-08 | Committed on `refactor/TRA-6-legacy-handler` (handler + this plan). |
