# FSD Management System

A software development lifecycle management system for opening and tracking development
work items by type (Change Request / Issue Ticket / New Requirement), with an approval
flow, a signed status workflow, reporting, and ClickUp sync.

> This README is the entry point. Detailed guidance lives in [CLAUDE.md](CLAUDE.md) and
> [ARCHITECTURE.md](ARCHITECTURE.md); the work plan is in [todo.md](todo.md).

## Features

- **Work items** by type: Change Request (CR), Issue Ticket, New Requirement
- **System dropdown** (master data) — selects which application the work item belongs to
- User-entered **reference number** (unique, required) + file attachments
- **Search** work items by keyword (refNo / title / description) — debounced input, `?q=` API param
- **Approval flow** by maximum level, separated by work item type, with e-signature
- **Status workflow**: `Request → Approve → StartDev → QATest → CodeReview → Deploy`
  (per type, per assignee, signature + per-step attachment + audit log)
- **User / Role / Permission** management
- **Password reset via email** — secure token link (1-hour TTL), Nodemailer
- **Reports** (date range, type filters) + **Dashboard** with charts, broken down by day
- **ClickUp sync** — on creation, a task is pushed to the matching ClickUp Space's
  `Requirement / Change Request` folder → `Requirement` list

## Tech Stack

Next.js (App Router) + TypeScript · Tailwind CSS · MySQL + Prisma · JWT auth ·
Docker + Docker Compose · Nginx · Bitbucket Pipelines · ClickUp API v2

## Quick Start

```bash
npm install
npm run dev        # http://localhost:3000  (login screen → click "เข้าสู่ระบบ")

npm run build      # production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

> Current state: the **frontend prototype** (UI from the Claude Design handoff, mock data)
> is implemented and builds clean. The Prisma/MySQL/JWT backend and ClickUp sync are
> planned — see [todo.md](todo.md).

## Project Structure

```
src/
├── app/                     # Next.js App Router (entry, globals)
├── components/              # FsdApp (client app), Icons
└── lib/                     # css parser, mock data + metadata
prisma/                      # schema, migrations, seed (planned)
.claude/
├── agents/                  # read-only sub-agents (auto-loaded)
├── agents-backup/           # Thai originals of the agents
├── skills/                  # custom skills (invocable via /skill)
└── skills-backup/           # Thai originals of the skills
```

## Documentation

| File | Purpose |
|------|---------|
| [CLAUDE.md](CLAUDE.md) | Guidance for Claude Code: conventions, do/don't, API, ClickUp integration, workflow |
| [ARCHITECTURE.md](ARCHITECTURE.md) | System architecture, data model, integration flow, key decisions |
| [todo.md](todo.md) | Phased work plan + checklists |
| [sample-requirement.md](sample-requirement.md) | Original requirement (source of truth) |

## AI Tooling (Claude Code)

Read-only sub-agents and matching custom skills assist with monitoring and QA — they
**inspect and report only**, never modify data or approve on a user's behalf.

| Agent | Skill | Purpose |
|-------|-------|---------|
| [task-monitor](.claude/agents/task-monitor.md) | [task-monitor](.claude/skills/task-monitor/SKILL.md) | Track work items not yet closed / stalled / past SLA |
| [data-qa](.claude/agents/data-qa.md) | [data-qa](.claude/skills/data-qa/SKILL.md) | Detect data anomalies (duplicate refNo, skipped step, missing signature, …) |
| [urgent-approval](.claude/agents/urgent-approval.md) | [urgent-approval](.claude/skills/urgent-approval/SKILL.md) | Escalate stuck Critical/High Issue cases |

## Backups (Thai originals)

The working docs are in English; the Thai originals are kept as `*_backup.md`:
`README_backup.md`, `CLAUDE_backup.md`, `ARCHITECTURE_backup.md`, `todo_backup.md`,
and `.claude/agents-backup/`, `.claude/skills-backup/`.
