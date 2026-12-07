# Session 1 — The AI-Enhanced SDLC: homework

Status: writing done (2026-12-01); homework actions open · evidence: paste the pain points into the cohort channel

## 1. Confidence baseline

Score (1–10) that AI tools will meaningfully improve the team's process in six months:

- Start of course: 8
- Why: an AI agent codes far faster than I can and is very good at consolidating information, the work that comes right before implementation, so almost every part of development can be strengthened with AI agents.

## 2. Knowledge checks

| # | Question | My answer |
| --- | --- | --- |
| 1 | Last month: structured AI use (commands, skills, instruction files) or improvised chat? | Structured: my own skills and commands for decomposition, structured plans, watching the context window, delegating plan tasks to fresh subagents on a simpler model, and saving intermediate artifacts to disk instead of keeping them in context |
| 2 | True/false: with AI you write fewer tests because AI code is reliable | False |
| 3 | New feature request — first step: prototype, PRD validation, story points, or planning meeting? | Run PRD validation |
| 4 | The three systems the workflow pulls context from | Project management (tracker), documentation/requirements (e.g. Confluence), code repository |
| 5 | True/false: expect to be faster with AI from day one | False: AI agents and their capabilities have to be brought into the SDLC step by step, which takes time |

## 3. Context-loss map

Where the team loses context today (mark all that apply):

- [x] Planning → development
- [x] Between developers on the same feature
- [x] Between sprints or cycles
- [x] Between teams (QA, DevOps, front end / back end)
- [ ] Other: _

All four happen, to different degrees.

## 4. Top three workflow pain points

Feeds the Session 12 rollout plan. Keep revising.

1. **Requirements arrive incomplete.** Tickets carry intent but no acceptance criteria, security or edge cases; gaps surface mid-development, after the requester has moved on.
2. **Context is lost between planning and coding.** Decisions made in refinement or calls don't reach the ticket or docs, so developers rebuild the reasoning or guess.
3. **Handoffs between people and teams are weak.** When work moves between developers, or to QA or DevOps, what's done, what's left and what's risky has to be rediscovered.

Team discussion: done solo (no team discussion held).

## Channel post

Paste into the cohort channel as evidence:

```text
Session 1 homework — top 3 workflow pain points
1. Requirements arrive incomplete: intent without acceptance criteria, security or edge cases.
2. Context is lost between planning and coding: decisions don't reach the ticket or docs.
3. Handoffs between people and teams are weak: done / left / risky gets rediscovered.

Confidence that AI improves our process in 6 months: 8/10.
```

## Homework actions

From the Session 1 homework list. Mark as you go.

- [x] 1. Write the top 3 workflow pain points (section 4)
- [ ] 2. Post the channel text (below) in the cohort channel — waiting on which channel (plan D3)
- [ ] 3. Read `c:\dev\claude-workflow\README.md` (the workflow system, v2.4.0)
- [ ] 4. Browse `c:\dev\claude-workflow\base\`: `agents\`, `commands\`, `tasks\`, `github-workflows\` (code-review.yml, security-review.yml), and `variants\`
- [ ] 5. Read `c:\dev\claude-workflow-plugin\README.md` and `commands\` (setup, status, update, variants, check-update)
- [ ] 6. Write questions for Session 3 (section 5) — don't install anything yet
- [x] 7. Sandbox running: `c:\dev\training-exercises`, `npm run dev` → http://localhost:3000 (Groq key can wait)
- [ ] 8. Create a free Linear account: workspace + one team
- [ ] 9. Create a free Coda account + one doc for the training
- [ ] 10. Confirm a personal GitHub account (needed for the Session 4 fork)
- [ ] 11. Install `gh` (`winget install GitHub.cli`), then `gh auth login` → GitHub.com → HTTPS → browser
- [ ] 12. Linear MCP: `claude plugin install linear` → browser OAuth → check with `/mcp`
- [ ] 13. Coda MCP: claude.ai/settings → Connectors → Coda → Connect → restart Claude Code → `mcp__coda__*` tools appear
- [ ] 14. Write one line each: authentication (the MCP server can reach the tool) vs authorization (settings limit it to one project or doc) — section 6
- [ ] 15. Read about CLAUDE.md: `ai-engenering\lessons\03-environment-setup\downloads\claude-md-master-guide.md` and `training-exercises\docs\ebooks\session 3\claude_md-best-practices.md`
- [ ] 16. Read about AGENTS.md (link was in the follow-up email — not in the saved materials)

## 5. Questions for Session 3

- _

## 6. Authentication vs authorization

- Authentication: _
- Authorization: _
