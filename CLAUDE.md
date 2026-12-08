# CLAUDE.md

This file provides guidance to Claude Code when working with code in this repository.

## Project Overview

**training-exercises**: the hands-on repo for the AI Tool Assistance System training curriculum. It contains a **Field Service Management Dashboard** (Next.js 14 App Router + TypeScript + Tailwind) that engineers use in exercises, plus per-session exercise instructions.

> ⚠️ Some code is **intentionally buggy or insecure** exercise material. Don't fix it unless the task asks you to:
>
> - `src/lib/legacy/`: messy code for refactoring exercises (Session 5; also excluded from ESLint)
> - `src/lib/scheduling.ts`: intentional bug (Session 5)
> - `src/app/api/**`: deliberate security issues (Session 10)

**Current Focus** (updated 2026-12-08): Session 3 setup done. Next: Session 4 start/end session loops, then the Session 5 exercises (Linear issues in project `Training-exercises`).

## Repository Structure

```text
src/
├── app/                  # App Router pages + layout
│   ├── api/              # Route handlers: ai/triage, service-requests, technicians
│   ├── dashboard/  service-requests/[id]/  technicians/  ai-triage/
├── components/           # Shared components (Navigation.tsx)
├── data/seed.json        # Seed data
├── lib/                  # groq.ts, seed.ts (better-sqlite3), scheduling.ts, utils.ts, legacy/
└── types/index.ts        # Shared types
exercises/session-*/      # Exercise instructions per training session
homework/                 # Session homework
docs/planning/            # Session plans and state (workflow system)
docs/specs/               # Technical specifications
knowledge/prd/            # Product requirements
knowledge/architecture/   # Architecture docs (IMPLEMENTATION-MAP.md)
knowledge/team/           # Team roster
```

## Development Guidelines

### Next.js Patterns

- Default to Server Components. Add `'use client'` only for event handlers, browser APIs, state/effects.
- API routes live in `src/app/api/<name>/route.ts`. Validate input with `zod`.
- Absolute imports via `@/` → `./src/*`.

### Code Style

- TypeScript, ESLint `next/core-web-vitals` + `next/typescript` (`npm run lint`). No Prettier config in repo.

## Environment

```bash
npm install
cp .env.example .env.local   # set GROQ_API_KEY (free at console.groq.com)
npm run dev                  # http://localhost:3000
npm run build && npm run start
```

There is no test script yet.

## Workflow Integration

This project uses the Claude Workflow System (variant **nextjs-development**). Installed components are listed in `.claude/workflow-manifest.json`.

Key commands: `/StartSession`, `/EndSession`, `/SessionStatus`, `/ImplementFeature`, `/FixBug`, `/RefactorCode`, `/CreateComponent`, `/CreateAPIRoute`, `/ReviewCode`, `/GenerateTests`, `/PRDIntake` … `/Breakdown`, `/CyclePlan`.

Session state is tracked in `docs/planning/session-state.json` and `docs/planning/CURRENT-STATE.md`.

## Integrations

IDs are in `projectMetadata` in `.claude/settings.json`. Scope every tracker or docs query to these.

| Service | Configuration |
|---------|--------------|
| Linear | Team: Training-exercises, Project: Training-exercises |
| Coda | Doc: training-exercises — Requirements, Page: Requirements (via the claude.ai "Superhuman Docs" connector) |
| GitHub | Repo: fixuberi/training-exercises (fork; `upstream` = course repo), via `gh` CLI |

## Agent Routing

This project uses the **nextjs-development** variant. For coding tasks:

- Prefer the variant's specialists for work in their domain:
  - `nextjs-specialist`: App Router, server components, full-stack Next.js
  - `react-component-writer`: React components with TypeScript and accessibility
  - `api-route-designer`: API routes with validation and error handling
- Fall back to the base `code-writer` for generic code that no specialist covers (build scripts, config, plain utility modules)
- Base agents are kept for review, testing, documentation, planning and analysis

## Conventions

- Conventional commits: `type(scope): description` (e.g. `docs(session-9): …`).
- Branches: `feature/{issue-id}-{desc}`, `fix/{issue-id}-{desc}`, `refactor/{desc}`.
- Code review: no `any` in new or changed code. Use types from `src/types/index.ts`, or `unknown` plus narrowing (e.g. a `zod` parse). Reviews flag any new `any` as a finding.
