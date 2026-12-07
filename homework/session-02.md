# Session 2 — Roles & Responsibilities: homework

Status: done (2026-12-01) · evidence: paste the role map and gap list into the cohort channel

## 1. Opening poll

- Role that will change the most because of AI: Scrum Master. Once an AI agent handles planning and information consolidation, little of the role is left. Product owners change to a degree, in how they approach their work.
- Role that will change the least: DBA and DevOps.

## 2. Knowledge checks

| # | Question | My answer |
| --- | --- | --- |
| 1 | If AI can check PRDs for completeness, why do we need product owners? | Someone has to be accountable. AI knows only the context we give it; the PO brings intuition and the rest of human judgment that a machine lacks. |
| 2 | Share of the week on status work vs judgment calls — which is higher? | Judgment calls dominate; status work is a few hours a week. |
| 3 | One Scrum Master duty that should be automated (not ceremony summaries) | Blocker detection: flag tickets stalled beyond expected cycle time or marked blocked, and ping the assignee and lead. |
| 4 | A junior is stuck two days with no stand-up — what catches it? | Automatic status reports from Jira to Slack, with an AI agent's summary and evaluation that flags the stall. |
| 5 | Which skill am I most worried about losing to AI? | Design and architecture |
| 6 | A junior ships a passing, approved feature but can't explain its state management — what next? | The senior teaches it, and the merge waits until the junior can explain it: being able to explain the code is part of done. |

## 3. Closing poll

- Did my opening answers move? Why: Yes, on the Scrum Master. Its duties get redistributed across the team, the team lead and automation; the role isn't simply removed.

## 4. Role map

| Role | AI handles | AI assists | Stays human |
| --- | --- | --- | --- |
| Senior front-end engineer (incl. front-end code review) | Boilerplate components and styling from a spec; test scaffolding; first-pass PR review (conventions, obvious bugs); PR descriptions; mechanical refactors and dependency upgrades | Feature implementation from a ticket (I steer, read every file); debugging UI and state issues; accessibility and performance audits; estimates; docs | Front-end architecture and state-management design; final approval on reviews; trade-offs with design and product; judging UI against the mockups; mentoring juniors; accountability for what ships |

Check: "Stays human" must hold more than "review the AI output".

## 5. Gaps

| Duty with unclear ownership | Current owner | Proposed owner | Human gate |
| --- | --- | --- | --- |
| Keeping front-end conventions and CLAUDE.md current | Nobody | Me (senior front end), monthly | Changes go through a PR the team reviews |

Team discussion: done solo (no team discussion held).

## Channel post

Paste into the cohort channel as evidence:

```text
Session 2 homework — role map (senior front-end engineer, incl. FE code review)
- AI handles: boilerplate components/styling, test scaffolding, first-pass PR review, PR descriptions, mechanical refactors.
- AI assists: feature implementation (I steer and read every file), UI/state debugging, a11y/perf audits, estimates, docs.
- Stays human: FE architecture and state design, final review approval, trade-offs with design/product, UI vs mockups, mentoring, accountability.

Gap: keeping FE conventions and CLAUDE.md current. Owner today: nobody. Proposed: me, monthly. Human gate: team-reviewed PR.
Poll: Scrum Master changes most (duties redistributed, not removed); DBA/DevOps least.
Automation pick: blocker detection.
```
