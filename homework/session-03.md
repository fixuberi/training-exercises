# Session 3 — Environment Setup & Configuration: homework

Status: in progress (2026-12-08) · setup verified; three loops and CLAUDE.md customization pending

## 1. Setup on a real project

- [x] Plugin installed from a local marketplace, local scope; `/claude-workflow:setup` → Update, variant `nextjs-development`, workflow base 2.4.0
- [x] MCP integrations: GitHub via `gh`, Linear (plugin), Coda (claude.ai connector "Superhuman Docs")
- [x] `projectMetadata` bound: GitHub fork, Linear team TRA / project `Training-exercises`, Coda doc + Requirements page
- [ ] CLAUDE.md customized with real details (Current Focus line, Integrations block, one code-review convention)
- [ ] Three full loops: `/StartSession` → work → `/EndSession`
- [ ] Adapt `/SetupProjectMeta` for Jira/Confluence — not applicable (Linear + Coda used)

## 2. `/claude-workflow:status` output

Run before the GitHub binding was moved to the fork and before the setup commit; both are fixed since.

```
Plugin Version:    1.3.1 (couldn't check for updates: gh account can't reach the private plugin org)
Workflow Version:  2.4.0 ✓ (same as the local source)

Installation:      ✓ Full Setup
Variant:           nextjs-development (origin: repo)
Manifest:          ✓ .claude/workflow-manifest.json (55 base + 11 variant, 2 local)
Layout:            ✓ Flat (no .claude/variants/, no nested folders)
Agent Routing:     ✓ Variant-aware (base exclusions applied)

Components:
  Commands:   31 (26 base + 5 variant)
  Agents:     13 (10 base + 3 variant)
  Tasks:      22 (19 base + 3 variant)
  Workflows:   2 (local: code-review.yml, security-review.yml)

Variant components:
  Agents:    nextjs-specialist, react-component-writer, api-route-designer
  Commands:  CreateComponent, CreateAPIRoute, ImplementFeature, FixBug, RefactorCode
  Tasks:     feature-workflow, bug-workflow, nextjs-build

Base Exclusions:
  Agents:    none (base agents stay; variant commands route to specialists)
  Commands:  ImplementFeature, FixBug, RefactorCode → variant versions
  Tasks:     feature-workflow, bug-workflow → variant versions

Project Integrations:
  GitHub:  ✓ RedBlueAI/training-exercises   (now: fork)
  Linear:  ✓ Training-exercises (TRA) / P-TRA-1
  Coda:    ✓ training-exercises — Requirements / Requirements

Directory Structure:  ✓ .claude/{commands,agents,tasks}  ✓ .github/workflows  ✓ docs/planning  ✓ knowledge/prd  ✓ CLAUDE.md
Session Status:  no active session; no previous session recorded
```

## 3. Issues hit and how I solved them

| # | Issue | Cause | Fix |
| --- | --- | --- | --- |
| 1 | Private plugin marketplace unreachable | `gh` account has no access to the org | Cloned workflow + plugin repos locally; marketplace added from the local path; setup clones the workflow from `file:///` |
| 2 | `git fetch`/`push` fails: `SSL peer certificate or SSH remote key was not OK` | System gitconfig uses `http.sslBackend=openssl` | `git config http.sslBackend schannel` (Windows certificate store) |
| 3 | Coda missing from claude.ai connectors | Coda renamed **Superhuman Docs** | Connected the "Superhuman Docs" connector; it accepts Coda docs |
| 4 | Direct `claude mcp add` of the Coda MCP fails OAuth: `InvalidHTTPResponse` | Server's OAuth metadata endpoint sends `transfer-encoding: chunked` with an unchunked body (reproduced with curl) | Used the claude.ai connector instead |
| 5 | `GROQ_API_KEY` in `.env` would be committed | `.gitignore` covers only `.env*.local` | Moved the key to `.env.local` (Next.js loads it, git ignores it) |
| 6 | Setup asked Update vs Replace | `.claude/` already held the Linear plugin's `settings.json` | Chose Update; Replace would have moved it to a backup |
