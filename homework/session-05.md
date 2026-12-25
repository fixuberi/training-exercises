# Session 5 — Assisted Coding Fundamentals: homework

Status: done (2026-12-25)

Own project: the same private Angular 21 + Electron desktop app as session 4 (Linear team BV). The repo is private, so this file gives IDs, dates and hashes only. The three coding modes ran here in the sandbox (TRA-6/7/8).

## 1. Sessions on the own codebase + three modes

- [x] `/StartSession` → `/EndSession` runs on the own project: 8 loops from 12-14 to 12-22, each with a committed summary (session 4, §2)
- [x] Refactor: TRA-6, PR #1
- [x] Implement: TRA-7, PR #2 (`8be55a7`)
- [x] Brainstorm (debugging): TRA-8, PR #4 (`e879311`)

### Refactor (TRA-6)

| Question | Answer |
| --- | --- |
| What worked | 24 decisions (Q1–Q24) settled before any code. 3 chunks, each done by a fresh Sonnet agent. A 54-case before/after comparison proved that chunk 2 changed only the error channel. The Session 10 code stayed byte-identical |
| Where the AI helped most | It found behaviour changes hidden inside the refactor: a non-string `title` was accepted (Q12), `null` fields were kept (Q13), an empty update threw `TypeError` (Q11). The review found that an update overwrote stored fields with `undefined` (M4), plus a mass-assignment risk through `z.looseObject` (M1) |
| Where I pushed back | Q2: it proposed a hand-written validator; I chose zod. Q8: it raised a conflict in the docs, and I kept the specialist agent. M3: its own chunk-1 brief typed `assignedTo` as a string, and the review caught it |
| What it found that I missed | The Q11–Q13 edge cases, M1 and M4 |
| How CLAUDE.md shaped it | zod for API routes; the CLAUDE.md branch naming overrides Linear's `gitBranchName`; Sonnet for coding subagents; `src/lib/legacy/` is flagged as exercise code |

### Implement (TRA-7)

| Question | Answer |
| --- | --- |
| What worked | Plan first: scope → architecture → Q1–Q6 → 2 chunks (API, UI), each done by one Sonnet specialist. `/ReviewCode` found 0 critical, 0 high, 1 medium (fixed) and 2 low |
| Where the AI helped most | A clean split: the route owns the HTTP contract, and `triageServiceRequest()` owns the cache and the reply check, so no caller can skip either. It also noticed Groq had retired the model (every request returned 404) and switched to `openai/gpt-oss-20b` |
| Where I pushed back | Confidence range: 0–100 (the exercise sheet) over 0–1 (the issue). I cut the scope to 3 of the 5 enhancements and moved history and batch to TRA-10 |
| How the command structured the work | Plan → decisions → chunks → lint, build and curl checks → my UI check → review → PR |
| Architecture | As described above: an in-memory cache with a 5-minute TTL and 100 entries; no new endpoints or dependencies |

### Brainstorm (TRA-8)

| Question | Answer |
| --- | --- |
| What worked | A probe script ran the scenarios under two server time zones and produced a table of root causes before any fix. 29 Vitest scenario tests now guard the fix |
| Where the AI helped most | It showed that **the exercise's hinted fix doesn't fix the 23:00–01:00 case**, because it compares the start and end hours without the date. It also found a second bug in `findNextAvailableSlot` (now TRA-11) |
| Where I pushed back | Approach B (day shifts only) shipped first. When I asked for the fix plus a check, the check showed gaps: night shifts, reversed windows, seconds, and an end hour of 24. So B was replaced by a revised approach C (C′) |
| Found faster? | Yes. The scenario table made the cause obvious and disproved the hint |
| Prompts that worked | "Show 3 scenarios where it returns the wrong result, with time zone and time values; don't fix yet", then "What does B still get wrong?" |
| Prevention | `knowledge/team/scheduling-time-checklist.md`; the scenario tests run under several `TZ` values |

## 2. CLAUDE.md patterns (own project) and why

| Pattern | Why |
| --- | --- |
| Pointers to the PRD, the plan and the backlog | Agents start from the real decisions, not from templates |
| The real npm scripts, plus "`npm start` has no desktop bridge" | Stops agents from testing desktop-only features in a plain browser |
| A structure table, plus a spec that keeps the core free of the framework | The rule is enforced by a test, not just written down |
| A "how a piece flows" diagram, updated with each feature | A one-screen map instead of reading every module |
| Each module's `index.ts` is its entry point; read it first | Agents learn a module from one file |
| DB migrations: always a new version, never edit an old one | A bad migration loses real user data |
| IPC checklist: type + preload + main handler, validated in main | Keeps the three places in step |
| Removed concepts are listed by name | Stops agents from bringing them back |
| Mockups are the source of truth; colours only through tokens; I do the UI checks | No invented colours, no fake "UI verified" |
| Agent routing by folder, including the folder that has no specialist agent | The right specialist for each area |
| «Sessions and Git» (`b2f0d84`): the session loop and its files, plan folders as the real docs, branch and commit formats, PRs to `main` from a checked base | The S5 hand-check after `/init` asks for these lines; without them agents guess |
| Spawn agents without a `model` override (`6748bd8`) | The model is set in each agent's frontmatter (see §4) |

## 3. Planning agent: `planning-lead`

Own project, `f3ebc89`; fixes from the test in `484bc86`. Model: opus.

- **Plans:** writes `plan.md` with the scope, a decisions table, chunks and one paste-ready brief per chunk. It first checks the plan's premise by searching all uses. Each brief lists its risks, and a brief that contains `PENDING <id>` (an unanswered decision) can't be handed off.
- **Delegates:** through the briefs. Subagents can't spawn subagents, so the main session spawns the coder.
- **Evaluates:** reads the coder's report and the diff and returns pass, unverified, fix or stop. A check backed only by the coder's word counts as `unverified`.
- **Never writes code:** it has no `Bash`, and it may edit only under `.claude/new-feature-planning/**`. That path limit is a written rule, because tool access can't be limited by path.

**Test** (`/RefactorCode` on the menu module, BV-28 chunk 3, `0baf63d`): planner and evaluate ran on Opus, the coder on Sonnet; about 7 minutes.

| Question | Result |
| --- | --- |
| Stayed out of the code? | Yes: all 9 planner edits went to `plan.md`, and the coder changed the 4 module files |
| Brief usable as written? | Yes: the coder asked 0 questions. The brief missed one risk, which the coder caught |
| Did evaluate catch anything? | No new problems, but it wasn't a rubber stamp: it checked 2 of the 4 checks itself and said so for the other two |
| Routing followed? | Yes, with 3 deviations: a decision was recorded after the coder had started; the main session's own test results never reached evaluate; a required type-check was skipped |

**Takeaway:** splitting the roles worked, and the planner never touched code. The weak spot is the handoff: evidence and decisions pass between agents unchecked unless the agent file demands them. Those demands are now in the file (`484bc86`).

**Naming:** the descriptive role name `planning-lead`. The shipped `Cycle*` and `PRD*` families are kept as they are.

## 4. Prune + change a model (own project, `6748bd8`, PR #20)

Usage from the transcripts (12-14 → 12-22): **29 of 32 commands were never used**, and 8 of 13 agents were never used.

What reading the workflows and tasks folders showed:

- **A workflow Update brings deleted files back.** A prune sticks only if the file is deleted **and** listed in the manifest's `baseExclusions`.
- **An Update overwrites a local edit to a base file**, unless the manifest marks that file `local`.
- **Commands call each other:** `ReviewCode` → `GenerateTests`, `RunSecurityAudit`; `StartSession`/`EndSession` → `SyncLinear`, `SessionStatus`; `PRD*`/`Cycle*` → the stock agents. So no agents were deleted. `PRD*` and `Cycle*` stay because S7–S8 need them.

**Pruned (5):** `CreateVariant`, `SubmitVariant`, `LogNewFeature`, `LookupFeature`, `UpdateDocs`. That takes it from 32 to 27 commands.

**Models:**

- `reviewer` sonnet → **opus**, marked `local` so an Update keeps it.
- The customized `StartSession.md` is also marked `local`.
- `angular-specialist` stays on sonnet, and that is now enforced by the CLAUDE.md rule against model overrides, because 11 of its 18 spawns had overridden the model to opus.

## 5. Easter eggs (this repo)

**Egg:** `// TODO: This whole file needs a rewrite but "it works" so nobody touches it`, at `src/lib/legacy/service-request-handler.ts:18` (`3add905`).

- I found it by searching the git history. No skill finds eggs.
- My TRA-6 refactor (`ca5bbbd`) deleted it. A refactor removes context along with the bad code, so search the history, not only the current files.

**Not eggs:** the planted PRD gaps (S7, `/PRDValidate`), the 7 vulnerabilities (S10, `/RunSecurityAudit`) and minor leftovers.

**Open question for the instructor:** which skill was meant? My best guess is `/RunSecurityAudit`.

## 6. Setup for Session 6

- [x] `.claude/settings.json` holds the Linear, Coda and GitHub metadata, both here (session 3) and on the own project
- [x] Prompt packs site (optional): the slide-13 link is incomplete ("Coming soon"); my best guess is maiv.work. Registered 2026-12-25 as a student; the account is waiting for approval
