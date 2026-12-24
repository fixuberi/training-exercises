# Session 4 — Session Start & Context-Aware Development: homework

Status: in progress (2026-12-22) · H2–H8 done; H1 still needs a start-up time measurement

Own project: a private Angular 21 + Electron desktop app. It runs on a new local workflow variant, `angular-electron` (built from `electron-desktop`), with Linear team BV, a Coda requirements doc and GitHub. The repo is private, so this file gives IDs, dates and hashes only.

## 1. Three-day log

Consecutive days 2026-12-14 → 12-16, on the own project.

| Day | Start-up time | Loaded | Missing | Recommendation |
|---|---|---|---|---|
| 12-14 | not measured | CLAUDE.md, Linear BV issues (E1 milestone), git state; no previous session | No handoff yet (first session after setup) | E1: BV-01/02 (remove hands); done, PR #1 merged |
| 12-15 | not measured | 12-14 handoff: "Next: BV-4 wireframes, then BV-5 routing"; CI failure note; merged branch to delete | Linear IDs (BV-1…) and the backlog's story refs (BV-00…) differ, so I mapped them by hand | BV-4 → BV-5 → BV-9 → BV-10; 4 issues done, PRs #2–#3 merged, #4 open |
| 12-16 | not measured | 12-15 handoff: PR #4 waiting; next BV-7 or BV-11; Dexie schema 4; bundle budget near the limit | The UI-check state of merged work had no field of its own and lived in free text | BV-7 (done, UI check passed), then BV-11 (code done, my UI check carried over) |

The start-up time was never measured. To do: time the next `/StartSession` and add it here.

## 2. Full loops with different focus modes

- [x] ≥ 5 loops: 3 in this sandbox (12-08) + 8 on the own project (12-14 → 12-22), all with committed `session-summary-*.md`
- [x] ≥ 1 own focus: `debt` (own project), plus `homework` in this sandbox (§4)
- [x] ≥ 1 handoff for myself: 12-20 `debt` session → 12-22 session as the recipient

**What the recipient saw:** a 10-row debt table, each row with its source (`file:line` or doc), impact, effort and risk. The top 3 were marked **"proposed, not approved"**, with two open questions. Two facts saved a re-scan: no debt labels in Linear, no TODO/FIXME in the code. Result: BV-28 was created and 3 of the items were fixed in one session (PR #17).

**What can be passed along:** the ranked table with `file:line` links; plan, PR and issue links; a "Carried Over" checklist; how to reproduce the flaky test and its cause; the env vars for the smoke run.

**What to improve:**
- Mode drift: the 12-22 session ran as `focus=debt` but fixed code, which breaks the mode's "no fixes" rule. Hand over to `refactor`, or skip the scan when an open debt table already exists.
- The Linear `refactor`/`tech-debt` source returned nothing. Create the label, or drop that source.
- The table is buried in a session summary. Move it to a persistent doc, because CURRENT-STATE has already drifted from it.
- An empty one-minute session got logged, and `/EndSession` left the handoff docs uncommitted.

## 3. Adapt the integrations

- [x] Linear + Coda + GitHub are the course defaults, so the `/SetupProjectMeta` copy is not needed
- [x] `projectMetadata` scoped: Linear team/project, Coda doc + requirements page, GitHub repo (sandbox: TRA, see session 3; own project: BV)
- [x] Coda runs through the claude.ai "Superhuman Docs" connector, because the direct MCP fails OAuth (session 3, issue 4)

## 4. Customize `StartSession.md`

- Sandbox (`dbcbdac`, `6fc48e9`): `homework` focus, `budget` argument, capacity statement, "Ask, don't guess", issue cap of 10
- Own project: a Focus modes table (each focus now changes the ranking), a `debt` focus (5 sources → table → top 3 by impact ÷ effort → confirm → Linear issues, no fixes), a capacity statement (solo, ~3–4 h a session), "Ask, don't guess"

Finding: the stock file only labels `focus` and never uses it to rank, so every focus recommends the same task until you add a ranking table.

## 5. Sub-page change list (multi-page Coda scope)

Today the scope is one page (`coda.{docId, docName, pageId, pageName}`). Slide 23: "get all sub-pages" (`[*]`) or "list the pages in scope" explicitly. Read in `claude-workflow` base 2.4.0.

| File | Today | Must change |
|---|---|---|
| `base/templates/.claude/settings.json.template` | One `pageId` / `pageName` | Add `pages: [{pageId, pageName}]` + `includeSubPages`; keep `pageId` as the primary page |
| `base/tasks/mcp-sync.md` (`syncCoda.fetchPRD`) | One page in, one PRD out | Take `pageIds[]` + `includeSubPages`, list children, return content per page with its source; writes still target one page |
| `base/tasks/project-metadata.md` | Setup stores one page; `getCodaContext` / `ensureCodaPage` know one page | Multi-select pages + a sub-page question; return the list; check every page |
| `base/commands/SetupProjectMeta.md` | Step 3: pick or create **one** page | Multi-select + sub-page question; the summary lists all pages. Also: it calls `mcp__coda__*`, but the connector exposes `mcp__claude_ai_Superhuman_Docs__*` |
| `base/tasks/requirement-discovery.md` | `fetchPRD` "for known PRD pages"; `sources.external` is one object | Loop over the pages in scope; `sources.external` becomes an array; flag conflicts between pages |

Test the parent → children behaviour before relying on it (Procedure 4, step 4).

## 6. One workflow pattern + summaries as stand-up

**Pattern (solo desktop app): plan → critic → chunks → my UI check.**
1. `/StartSession` → next story from the backlog / Linear.
2. Write a plan in `.claude/new-feature-planning/<feature>/plan.md`. Ask open questions one at a time and give each decision a status (proposed / approved).
3. A critic subagent writes its objections, and the plan answers each one.
4. Split into reviewable chunks, with a fresh agent for each: Sonnet for simple chunks, Opus for hard ones (the variant's Angular and Electron specialists).
5. I do the UI and hardware checks myself. Agents never do them.
6. `/EndSession message="…"` lists what is merged, what is unchecked, and what is proposed but not approved.

It works for 3–4 h evening sessions because the plan survives between sessions, the critic catches gaps before code is written, and small chunks keep each review short.

**Summary as stand-up (solo):** every session summary already answers the stand-up questions. *Done* = Work Completed, *next* = Carried Over, *blockers* = Handoff Notes. The "colleague" is me in the next session: `/StartSession` reads it back. Not tried with a colleague, because I'm the only one on the project.

## 7. Advanced session patterns (slides 32–35)

| Pattern | My setup | Used? |
|---|---|---|
| Bug `focus="bug"` | Ranks bug issues first and shows the last 10 commits in the area | Not as a focus. The flaky test (12-22) went reproduce → cause → fix inside BV-28 |
| Code review `focus="review"` | No focus: I'm solo, so nobody requests reviews. The equivalents are a self-review before merge (`/EndSession codeReview=true`) and the CI review workflows | Partly. The CI review is broken (no API key secret) |
| Planning `focus="planning"` | No focus yet. The §6 pattern does this by hand. The capacity statement is in place; Linear cycles are not used | Every feature, by hand. Next focus to add |
| Maintenance `focus="maintenance"` | Follow-ups, dependencies, uncommitted changes, merged branches | Yes: 16 merged branches deleted (12-22) |
| Tech-debt prioritization | Own `debt` focus (§4) | Yes: 12-20 → 12-22 (§2) |

## 8. Accounts + fork

- [x] Linear and Coda accounts, this fork (session 1)
