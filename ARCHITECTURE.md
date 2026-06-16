# ARCHITECTURE.md

Architecture document for the **FSD Management System** (based on `sample-requirement.md`)

---

## 1. System Overview

A software development management system that handles 3 work item types (Change Request, Issue Ticket, New Requirement)
through a lifecycle with an approval flow and a status workflow that includes signatures + audit logs.

```
┌──────────────┐     HTTPS      ┌──────────────┐
│   Browser    │ ─────────────▶ │    Nginx     │  (reverse proxy, TLS, static cache)
│  (Next.js)   │ ◀───────────── │              │
└──────────────┘                └──────┬───────┘
                                       │
                                ┌──────▼───────┐
                                │  Next.js App │  (SSR + API Route Handlers)
                                │  (Node.js)   │
                                └──────┬───────┘
                          ┌────────────┼────────────┐
                          │            │            │
                   ┌──────▼─────┐ ┌────▼─────┐ ┌────▼──────┐
                   │   MySQL    │ │  File    │ │   JWT     │
                   │ (Prisma)   │ │ Storage  │ │  Auth     │
                   └────────────┘ └──────────┘ └───────────┘
```

---

## 2. Layered Architecture

```
┌─────────────────────────────────────────────┐
│  Presentation Layer                          │
│  - Server Components (default)               │
│  - Client Components ("use client")          │
│  - Tailwind UI                               │
├─────────────────────────────────────────────┤
│  API Layer (app/api/* Route Handlers)        │
│  - receive request, check auth, Zod validate │
│  - map error → response { success,data,error}│
├─────────────────────────────────────────────┤
│  Service Layer (server/services)             │
│  - Business logic (approval, transition)     │
│  - Permission check, audit logging           │
├─────────────────────────────────────────────┤
│  Repository Layer (server/repositories)      │
│  - Data access through Prisma only           │
├─────────────────────────────────────────────┤
│  Data Layer — MySQL + Prisma ORM             │
└─────────────────────────────────────────────┘
```

**Key rule:** requests flow down one layer at a time; never skip layers (e.g. a component must not call Prisma directly).

---

## 3. Data Model (core entities)

```
User ──< UserRole >── Role ──< RolePermission >── Permission

System (master data — dropdown source + ClickUp mapping)
 ├─ id, name              : system/application name shown in the dropdown
 ├─ code                  : short code (used in refNo prefix, optional)
 ├─ clickupSpaceId        : ClickUp Space this system maps to
 ├─ clickupRequirementListId : target "Requirement" list id inside the Space
 └─ isActive              : show in dropdown or not

System ──< WorkItem

WorkItem
 ├─ type            : CHANGE_REQUEST | ISSUE | NEW_REQUIREMENT
 ├─ systemId        : selected System (dropdown, required)
 ├─ refNo           : reference document number (unique, user-entered, required)
 ├─ title, detail
 ├─ severity        : CRITICAL | HIGH | MEDIUM | LOW
 ├─ dueDate         : SLA / due date
 ├─ status          : current step
 ├─ clickupTaskId   : id of the synced ClickUp task (nullable)
 ├─ clickupTaskUrl  : link to the ClickUp task (nullable)
 ├─ createdBy       : User
 ├─ Attachment[]    : attachments (work item level)
 ├─ ApprovalStep[]  : approval steps by level
 └─ StatusLog[]     : history of step changes

ApprovalFlow                    StatusLog (audit)
 ├─ type (bound to work type)    ├─ workItemId
 ├─ level (1..N max)             ├─ fromStatus → toStatus
 └─ approverRole                 ├─ actor (User)
                                 ├─ signature (e-sign)
                                 ├─ attachment (per step)
                                 └─ timestamp

PasswordResetToken
 ├─ id, token (unique, secure random)
 ├─ userId (FK → User)
 ├─ expiresAt (DateTime — 1-hour TTL)
 ├─ usedAt (DateTime, nullable — marked when token is consumed)
 └─ createdAt
```

### Status Workflow
```
Request → Approve → StartDev → QATest → CodeReview → Deploy
   │         │ reject
   │         └─────────▶ (return to Request)
   └─ each step: actor + signature + attachment + log
```

### Approval Flow
- Defined **by maximum level, separated by work item type** — an item must pass all levels to clear `Approve`
- Supports **reject** → returns to the previous status + writes a log

---

## 4. Authentication & Authorization

- **JWT**: access token (short-lived) + refresh token (long-lived)
- `middleware.ts` checks the token on every request entering `(dashboard)`
- **RBAC**: checks `Permission` at the service layer before performing an action
- Every mutation that changes status → writes a `StatusLog` / audit entry
- **Password reset flow**: `POST /api/auth/forgot-password` generates a secure token, persists it in `PasswordResetToken` (1-hour TTL), and emails a reset link. `POST /api/auth/reset-password` verifies the token, hashes the new password, and marks the token as used. The forgot-password endpoint always returns 200 to avoid leaking whether an email is registered. Email is sent via Nodemailer (`server/services/email.ts`); config via `EMAIL_HOST / EMAIL_USER / EMAIL_PASS / EMAIL_FROM` in `.env`.
- **Search**: `GET /api/work-items?q=` performs a case-insensitive `contains` filter across `title`, `refNo`, and `description` via Prisma. No schema migration required — uses existing fields.

---

## 5. External Integration — ClickUp

When a work item is opened in the system, the service layer mirrors it as a ClickUp task.

### System → ClickUp Space mapping
Each `System` master record maps to one ClickUp Space. Within that Space, tasks are created in the
`Requirement / Change Request` folder → `Requirement` list (`clickupRequirementListId`).

```
System (dropdown)        →  ClickUp Space  →  folder            →  list
EasyCash / GINKA / LineOA /                   Requirement /
BeWallet / KIOSK /          (per system)      Change Request       Requirement
CounterService / Compliance /
Consent / UX/UI / EKYC ...
```

### Sync flow (work item created)
```
POST /api/work-items
  → validate (Zod) → permission check
  → workItemService.create()  ── DB commit (source of truth) ──┐
  → respond 201 to client                                       │
                                                                ▼  (after commit, non-blocking)
  clickupService.createTask(system.clickupRequirementListId, payload)
    POST https://api.clickup.com/api/v2/list/{listId}/task
      Authorization: ${CLICKUP_API_TOKEN}
      body: { name: "<refNo> <title>", description, status, priority, due_date }
    → on success: save clickupTaskId + clickupTaskUrl on the work item
    → on failure: log + enqueue retry (never roll back the work item)
```

- Implementation: `server/services/clickup.ts` (HTTP client + payload mapping), called from `workItemService`.
- Re-sync endpoint: `POST /api/work-items/:id/clickup-sync` for manual retry.
- Config: `CLICKUP_API_TOKEN` in `.env`; Space/List IDs live on the `System` record (admin-managed).

---

## 6. Deployment Structure

```
docker-compose:
 ├─ nginx        : reverse proxy + TLS termination
 ├─ app          : Next.js (production build)
 └─ mysql        : database (persistent volume)

CI/CD (Bitbucket Pipelines):
  lint → typecheck → build → test → docker build → deploy
```

| Environment | Usage |
|-------------|--------|
| Development | `docker compose up` + `prisma migrate dev` |
| UAT         | branch `uat` → auto deploy |
| Production  | branch `main` → `prisma migrate deploy` |

---

## 7. Key Architectural Decisions

| Topic | Choice | Reason |
|--------|----------|--------|
| Routing | Next.js App Router | SSR + Route Handlers in one place |
| Data access | Prisma + Repository | type-safe, clear data layer separation |
| Auth | JWT (stateless) | easy to scale, fits API-first |
| Delete | Soft delete (`deletedAt`) | keep work history, audit |
| Validation | Zod | validates together with TypeScript types |
| Approval | Config by type + level | flexible per work item type |
| ClickUp sync | After-commit, non-blocking + retry | work item creation never depends on an external API being up |
| Password reset | Secure token in DB (1-hour TTL) | stateless JWT can't be revoked; token table gives single-use + expiry control |
| Search | Prisma `contains` on title/refNo/description | no extra index/FTS needed at this scale; upgrade to full-text index if performance requires |

---

## 8. Sub Agents (operational, read-only)

Specialized agents in `.claude/agents/` support monitoring and QA without modifying data:

| Agent | Responsibility |
|-------|----------------|
| **task-monitor** | Track work items not yet closed / stalled / past SLA |
| **data-qa** | Detect data anomalies (duplicate/empty refNo, skipped step, missing signature, incomplete approval levels, orphaned FKs) |
| **urgent-approval** | Escalate Critical/High Issue cases stuck pending approval |

All agents are read-only: they report findings and never approve or mutate data.

---

## 9. Future / Out of current scope

- **Notification** (email / in-app) when items are pending approval or change status
- **SLA / due date** enforcement + overdue alerts
- **Delegation** of approval authority
- **2FA**, rate limiting, advanced password policy (complexity, history)
- Move file storage to object storage (S3) + virus scan

> See the requirement review / conversation for the detailed gap analysis.
