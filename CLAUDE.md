# CLAUDE.md

Guidance for Claude Code when working on this project.

## Project Overview

**FSD Management System** — a software development lifecycle management system
for opening and tracking development work items by type, with approval flow and status tracking.

Work Item Types:
- **Change Request (CR)** — request to change the system
- **Issue Ticket** — report a problem/bug
- **New Requirement** — a new requirement

Core Features:
- Select the target **System** from a dropdown (which application/system the work item belongs to); systems are managed as master data
- Open a work item + manually enter a reference document number (mandatory, must be unique) + file attachments
- **Search** work items by keyword (title / refNo / description) — debounced frontend search box + `?q=` API param
- **ClickUp sync**: when a work item is opened in the system, push it to ClickUp via API — the work item's **System** maps to a ClickUp **Space**, and the task is created in that Space's `Requirement / Change Request` folder → `Requirement` list
- Approval flow by maximum level, separated by work item type
- Status workflow: `Request → Approve → StartDev → QATest → CodeReview → Deploy`
  separated by type, separated by assignee, with Signature + per-step document attachment + logging
- User / Role / Permission management
- **Password reset via email** — secure token (1-hour TTL); user requests reset → receives link → sets new password
- Summary reports (filters: date range, type, etc.)
- Dashboard with charts + numbers, broken down by day

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js (App Router) + TypeScript |
| Styling | Tailwind CSS |
| Database | MySQL |
| ORM | Prisma |
| Auth | JWT (access + refresh token) |
| Container | Docker + Docker Compose |
| Reverse Proxy | Nginx |
| CI/CD | Bitbucket Pipelines |
| Integration | ClickUp API v2 (task sync) |

## Folder Structure

```
src/
├── app/
│   ├── (auth)/              # login, register, forgot-password, reset-password
│   ├── (dashboard)/         # authenticated back-office pages
│   │   ├── work-items/      # CR / Issue / Requirement
│   │   ├── approvals/       # items pending approval
│   │   ├── reports/
│   │   ├── dashboard/
│   │   └── admin/           # user, role, permission, flow config
│   └── api/                 # Route Handlers
├── components/
│   ├── ui/                  # buttons, inputs, etc. (reusable)
│   └── features/            # feature-specific components
├── lib/
│   ├── prisma.ts            # Prisma client (singleton)
│   ├── auth.ts              # JWT helper
│   └── utils.ts
├── server/
│   ├── services/            # business logic
│   └── repositories/        # data access layer
├── types/
└── middleware.ts            # auth guard
prisma/
├── schema.prisma
├── migrations/
└── seed.ts
```

## Coding Conventions

- **TypeScript strict mode** — do not use `any` (use `unknown` + type guard)
- **Naming**: component files = `PascalCase.tsx`, util/hook = `camelCase.ts`, DB tables = `snake_case`, Prisma models = `PascalCase`
- **Server logic** lives in `server/services` — do not write business logic directly in components or route handlers
- **Validation**: validate every input with Zod before reaching the service
- **Error handling**: throw typed errors → handle at the API layer → return a consistent response format `{ success, data, error }`
- **Async/await** always (no `.then()` chains)
- Use **Server Components** by default; `"use client"` only when necessary

## Do / Don't

✅ **Do**
- Use the Prisma client from `lib/prisma.ts` (singleton) only
- Check permissions on every API that mutates data
- Write an audit log whenever a work item status changes / is approved
- Always create migrations via `prisma migrate`
- Access environment variables via `.env` (never hardcode secrets)
- Keep the ClickUp call out of the request path that creates a work item — run it after the DB commit and never let a ClickUp failure roll back / block the work item (log + retry instead)
- Send password-reset emails via Nodemailer (server-side only in `server/services/email.ts`); never expose the raw token in a response

❌ **Don't**
- Don't commit `.env`, secrets, or `node_modules`
- Don't edit files in `prisma/migrations/` that have already been applied
- Don't write raw SQL if Prisma can do it
- Don't bypass the service layer to call the DB directly from a component
- Don't hard delete work items — use soft delete (`deletedAt`)
- Don't hardcode the ClickUp token or Space/List IDs — token via `.env`, IDs on the `System` master record
- Don't reveal whether an email exists on the forgot-password endpoint — always return 200 regardless

## API Endpoints (example structure)

```
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/forgot-password        # request password reset (always returns 200)
POST   /api/auth/reset-password         # set new password via token

GET    /api/systems                     # list systems for the dropdown

GET    /api/work-items?q=&type=&status=&systemId=&page=   # q = keyword search (title/refNo/description)
POST   /api/work-items
GET    /api/work-items/:id
PUT    /api/work-items/:id
DELETE /api/work-items/:id           # soft delete

POST   /api/work-items/:id/transition  # change step + signature
POST   /api/work-items/:id/attachments

GET    /api/approvals                  # items pending my approval
POST   /api/approvals/:id/approve
POST   /api/approvals/:id/reject

GET    /api/reports?type=&from=&to=
GET    /api/dashboard/summary?date=

GET/POST/PUT/DELETE /api/admin/users
GET/POST/PUT/DELETE /api/admin/roles
GET/POST/PUT/DELETE /api/admin/systems   # manage the system master list (incl. ClickUp Space/List mapping)

POST   /api/work-items/:id/clickup-sync   # (re)push a work item to ClickUp
```

## External Integration — ClickUp

When a work item is opened in the system, the service layer creates a matching task in ClickUp.

- **System → Space**: each `System` master record (EasyCash, GINKA, LineOA, BeWallet, KIOSK, CounterService, Compliance, Consent, UX/UI, EKYC, …) stores its ClickUp `spaceId` and the target `requirementListId`.
- **Where the task lands**: the Space's `Requirement / Change Request` folder → `Requirement` list.
- **Call**: `POST https://api.clickup.com/api/v2/list/{listId}/task` with header `Authorization: ${CLICKUP_API_TOKEN}`; body maps the work item (`name` = `refNo` + title, `description`, `status`, priority, due date).
- **Store back**: persist the returned `clickupTaskId` + `clickupTaskUrl` on the work item.
- **Resilience**: run after the DB commit; on failure log it and queue a retry — never block or roll back the work item.
- Logic lives in `server/services/clickup.ts`; env: `CLICKUP_API_TOKEN` (and optional `CLICKUP_TEAM_ID`).

## Common Commands

```bash
npm run dev                  # dev server
npm run build                # production build
npm run lint                 # ESLint
npm run typecheck            # tsc --noEmit

npx prisma migrate dev       # create + apply migration (dev)
npx prisma migrate deploy    # apply migration (prod)
npx prisma generate          # generate Prisma client
npx prisma studio            # DB GUI
npm run seed                 # seed initial data

docker compose up -d         # run the whole stack (app + mysql + nginx)
docker compose logs -f app
```

## Sub Agents

Specialized (read-only) sub agents live in `.claude/agents/` and are loaded automatically by Claude Code:

| Agent | Use when |
|-------|---------|
| **task-monitor** | Tracking work items that are not yet closed / stalled / past SLA |
| **data-qa** | Checking for data anomalies (duplicate refNo, skipped status step, missing signature, incomplete approval levels) |
| **urgent-approval** | Escalating Critical/High Issue cases that are stuck pending approval |

**Principle:** all agents are read-only — they inspect and report only. They must never modify data or approve on behalf of a user.
(Approval must always be performed by an authorized user with a signature.)

## Workflow — Commit at the End of Every Phase

Split work into phases and **commit at the end of each phase** (every phase must pass build + lint + typecheck before committing):

1. **Phase 1 – Setup**: Next.js + TS + Tailwind + Prisma + Docker → commit
2. **Phase 2 – Data Model**: Prisma schema (User, Role, Permission, System, WorkItem, ApprovalFlow, StatusLog, Attachment) + migration + seed → commit
3. **Phase 3 – Auth**: JWT login/refresh + middleware + RBAC + forgot/reset-password (Nodemailer) → commit
4. **Phase 4 – Work Item CRUD**: open item + user-entered reference number (unique, required) + attachments + keyword search (`?q=`) → commit
5. **Phase 5 – Approval Flow**: flow by level separated by type + approve/reject → commit
6. **Phase 6 – Status Workflow**: step transition + signature + log → commit
7. **Phase 7 – Report & Dashboard**: filtered reports + charts → commit
8. **Phase 8 – Admin**: user/role/permission management → commit
9. **Phase 9 – CI/CD**: Bitbucket pipeline + Nginx config → commit

Commit message format: `feat(phase-2): add prisma schema and migrations`
