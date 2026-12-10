---
description: Start an engineering session with context and task loading
---

# StartSession

Start a new engineering session by loading project context and active tasks.

## Arguments

- `focus`: Optional session focus (`feature` | `bug` | `refactor` | `maintenance` | `homework`). See "Focus modes" below.
- `budget`: Optional time budget for this session (e.g. `"1h"`, `"30m"`). A phrase like "I only have one hour" in the request counts as a budget. Without one, use the capacity statement below.

## Capacity

Solo developer on course work: about 2 hours per session and about 3 story points per day. Plan only what fits. If the recommended task is bigger than the budget, split it, say which part fits today, and list the rest under "Next".

## Focus modes

Focus changes which issue is recommended and what extra context is shown. The Active Issues list is the same for every focus.

| Focus | Rank first | Also show |
|-------|-----------|-----------|
| `feature` | Feature and enhancement issues | Title of the Coda requirements page (from `projectMetadata.coda`); say "empty" if it has no content |
| `bug` | Bug issues, then anything blocked | Commits from the last 10 that touch the affected area |
| `refactor` | Refactor and tech-debt issues | Files the issue names |
| `maintenance` | Follow-ups, dependency and backlog issues | Uncommitted changes, local branches already merged into `main` |
| `homework` | The lowest-numbered open exercise issue | The exercise file for it (`exercises/session-N/…`) and its first command; which homework item the task advances |
| none | Highest-priority in-progress or unblocked issue | Nothing extra |

## Execution

### Step 1: Gather context (single parallel batch)

Make ALL of these calls simultaneously in one tool-call round:

1. **Read** `/docs/planning/session-state.json` — previous session state
2. **Read** `/docs/planning/CURRENT-STATE.md` — project status summary
3. **Run** `git log --oneline -10` — recent commits
4. **Run** `git status` — working tree state
5. **Query task management** for issues assigned to me in the configured project (use project/team filters from CLAUDE.md), limited to 10 issues in open states only (not Done or Canceled)
6. **Run** version check (include in the same parallel batch):
   ```bash
   LOCAL=$(cat .claude/VERSION 2>/dev/null || echo "unknown"); REMOTE=$(curl -sf --max-time 2 https://raw.githubusercontent.com/svitla-internal/claude-workflow/main/base/VERSION || echo ""); echo "$LOCAL|$REMOTE"
   ```
7. **Only for `focus="feature"` or `focus="homework"`:** read the Coda requirements page from `projectMetadata.coda` in the same batch

> If `session-state.json` does not exist, skip it — you will create one at the end.

### Step 2: Display session summary

If the version check returned a remote version newer than the local version, include this at the top of the summary:
```
> Workflow update available: {local} → {remote}. Run `/claude-workflow:update` to update.
```
If the curl failed or versions match, show nothing — do not mention versions.

Combine the results into a single summary. Format:

```
## Session Started

**Date:** YYYY-MM-DD | **Branch:** {branch} | **Focus:** {focus or "general"} | **Budget:** {budget or "capacity default"}

### Previous Session (carried over from session-state.json)
- Last: {session.endedAt or session.startedAt} — focus: {session.focus}
- Completed: {work.completed[] as "title (issueId)"}
- In progress / carried over: {work.inProgress[] as "title (issueId)"}
- Blocked: {work.blocked[] as "title (issueId) — reason"}
- Open blockers: {blockers[] as "description (issueId)"}
- Recent decisions: {decisions[].description}
- Notes: {notes[]}

### Active Issues (from task management)

| Priority | ID | Title | State |
|----------|----|-------|-------|
| ... | ... | ... | ... |

### Recommended First Task
{Pick by the focus ranking above. With no focus, use work.currentTask from session-state if set (with its issueId), otherwise the highest-priority in-progress or unblocked issue.}
- Fits the budget? {estimate vs budget; if not, the part that fits today}
- Next: {what is left, if split}
- Focus extras: {the "Also show" items for this focus}

### Working Tree
{Clean or summary of uncommitted changes}
```

### Step 3: Write session plan file

Write the displayed summary to `/docs/planning/session-plan-YYYY-MM-DD.md` so it is available as a human-readable reference during the session. This file is cleaned up by `/EndSession`.

### Step 4: Update session state

Update `/docs/planning/session-state.json` with:
- `session.id` (format: `session-YYYY-MM-DD-HHMM`)
- `session.startedAt` timestamp, `session.status: "active"`, and `session.focus` if provided
- **Preserve the carried-over handoff fields** from the previous state so nothing is lost between sessions: `work` (`currentTask`, `inProgress`, `completed`, `blocked` — including each task's `issueId` ticket key), the top-level `blockers`, `decisions`, and `notes`
- Update `mcpConnections` based on whether the Step 1 task-management query succeeded
- Refresh the cached project context — `project`, `integrations`, and `testAccounts` — from `.claude/settings.json` / `CLAUDE.md` when available, otherwise preserve the previously cached values so the session has them available offline (store only non-secret references in `testAccounts` — no passwords or tokens)

## What NOT to Do

These are the specific anti-patterns that cause slow execution:

- **Do NOT spawn subagents or invoke task definitions** — use direct tool calls only
- **Do NOT verify MCP connections separately** — the task management query IS the verification; if it works, the connection is healthy
- **Do NOT read CLAUDE.md** — it is already loaded in your system context
- **Do NOT scan .claude/commands/, .claude/tasks/, or .claude/agents/** — not needed for session start
- **Do NOT read package.json** or check framework versions
- **Do NOT update CURRENT-STATE.md** — that happens at `/EndSession`
- **Do NOT run `gh auth status`** — unnecessary verification
- **Do NOT modify source files, create branches or commit** — session start only reads and plans
- **Do NOT invent** ticket IDs, estimates, requirements or handoff details that are not in the sources. If something is missing, say "unknown".

## Output Files

- `/docs/planning/session-plan-YYYY-MM-DD.md` (human-readable session plan, deleted by `/EndSession`)
- `/docs/planning/session-state.json` (updated with new session)

## Error Handling

- If task management query fails: display the error, continue with local state only, note "Task management: offline" in the summary
- If session-state.json is missing: create a minimal one from CLAUDE.md project metadata
- If CURRENT-STATE.md is missing: skip the "Previous Session" section

### Ask, don't guess

Show the summary first, then ask one short question at the end. Do not pick an answer silently:

- **The handoff and git disagree** (e.g. "branch not pushed" but it is already merged, or "done" with no matching commit): show both and ask which is true
- **Unknown `focus` value:** list the modes and ask which one is meant
- **No issue matches the focus, or two tie:** list the candidates and ask
- **The task is bigger than the budget and there is no obvious split:** ask what to cut
- **The Coda page is empty or unreachable for `feature`/`homework`:** say so and ask whether to continue without requirements

## Example

```
/StartSession focus="feature"
/StartSession focus="bug" budget="1h"
/StartSession focus="homework"
```

## Related

- `/EndSession` - Close session with handoff notes and state updates
- `/SessionStatus` - Check state without modification
- `/SyncLinear` - Sync with task management manually
- `/SetupProjectMeta` - Configure project integrations (run once per project)
