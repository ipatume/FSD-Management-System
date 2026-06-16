# TODO — FSD Management System

A phased work plan (commit at the end of each phase after build + lint + typecheck pass).
References: [CLAUDE.md](CLAUDE.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [sample-requirement.md](sample-requirement.md)

Status: `[ ]` not started · `[~]` in progress · `[x]` done

---

## Frontend Prototype (UI from Claude Design handoff — mock data)
Implemented from `FSD Management System.dc.html` — orange/white/grey, IBM Plex Sans Thai. Build + lint + typecheck pass.
- [x] scaffold Next.js (App Router) + TypeScript (strict) + Tailwind
- [x] shared lib: css string parser (`src/lib/css.ts`), mock data + meta (`src/lib/data.ts`)
- [x] all 9 screens in `src/components/FsdApp.tsx`: Login, Dashboard, Work Items list, Detail + Status timeline, New item, Approvals, Reports, Admin (Users/Roles/Perms/Flow)
- [x] signature/confirm modal with real canvas signing (approve/reject/transition)
- [x] bump Next.js to 15.5.4 (clear CVE-2025-66478)
- [ ] split single client component into App Router routes (`(dashboard)/dashboard`, `work-items`, …)
- [ ] replace mock arrays with real data via `server/services` once backend lands
- [ ] add `systemId` (System dropdown) into the new-item form + list filter

> **Backend status (all phases):** code implemented; `npm run typecheck` + `npm run build`
> pass (19 API routes + middleware compiled). Items needing a **running MySQL** are marked
> `[~]` — run `docker compose up -d mysql`, then `npm run db:migrate` + `npm run seed`.
> Git commits are not done (repo is not initialized yet).

## Phase 1 — Project Setup
- [x] init Next.js (App Router) + TypeScript (strict mode)
- [x] configure Tailwind CSS
- [x] install Prisma + MySQL datasource (`prisma/schema.prisma`); connect via `DATABASE_URL`
- [x] configure ESLint (next) + Prettier (`.prettierrc.json`)
- [x] Dockerfile + docker-compose (app + mysql + nginx) + `nginx/nginx.conf`
- [x] `.gitignore` + `.env.example`
- [ ] **commit:** `chore(phase-1): project setup`

## Phase 2 — Data Model
- [x] Prisma schema: User, Role, Permission, UserRole, RolePermission
- [x] Prisma schema: System (name, code, isActive)
- [x] add `clickupSpaceId` + `clickupRequirementListId` to System — ClickUp Space/List mapping
- [x] Prisma schema: WorkItem, Attachment, ApprovalFlow, ApprovalStep, StatusLog
- [x] add `systemId` (required, FK → System) to WorkItem
- [x] add `clickupTaskId` + `clickupTaskUrl` (nullable) to WorkItem
- [x] add `severity` (CRITICAL/HIGH/MEDIUM/LOW) to WorkItem
- [x] add `dueDate` field to WorkItem
- [x] seed script (`prisma/seed.ts`): permissions, roles+perms, admin user, 10 systems, approval flows
- [~] run first migration (`npm run db:migrate`) — needs running MySQL
- [~] run seed (`npm run seed`) — needs running MySQL
- [ ] **commit:** `feat(phase-2): prisma schema, migration, seed`

## Phase 3 — Authentication & RBAC
- [x] JWT login + refresh token (`lib/auth.ts` via jose, `services/auth.ts`, `/api/auth/*`)
- [x] `middleware.ts` auth guard (forwards identity via `x-auth-*` headers)
- [x] permission check at the service layer (`server/auth-context.ts` — `requirePermission`)
- [x] shared response format `{ success, data, error }` (`lib/api.ts`) + typed errors (`lib/errors.ts`)
- [ ] `PasswordResetToken` Prisma model + migration (id, userId, token unique, expiresAt, usedAt nullable)
- [ ] `server/services/email.ts` — Nodemailer wrapper (EMAIL_HOST / EMAIL_USER / EMAIL_PASS / EMAIL_FROM in `.env`)
- [ ] `POST /api/auth/forgot-password` — generate secure token, save to DB, send reset link email (always 200)
- [ ] `POST /api/auth/reset-password` — verify token (not expired, not used), hash new password, mark token used
- [ ] `src/app/(auth)/forgot-password/page.tsx` — forgot-password UI page
- [ ] `src/app/(auth)/reset-password/page.tsx` — reset-password UI page (reads `?token=` from URL)
- [ ] **commit:** `feat(phase-3): jwt auth + rbac + forgot/reset password`

## Phase 4 — Work Item CRUD
- [x] create item + System validation (dropdown loaded from `/api/systems`)
- [x] user-entered reference number (unique, required — input field in create form)
- [x] list + filter (type, status, system) + pagination
- [x] view / update / soft delete (`deletedAt`)
- [x] file attachments endpoint (`/api/work-items/:id/attachments`)
- [ ] keyword search: add `?q=` param to `GET /api/work-items` — Prisma `contains` on `title`, `refNo`, `description` (case-insensitive)
- [ ] frontend search box on Work Items list (debounced 300 ms, clears with ×)
- [ ] **commit:** `feat(phase-4): work item crud + attachments + keyword search`

## Phase 4.5 — ClickUp Integration
- [x] `server/services/clickup.ts` — HTTP client + work-item → task payload mapping
- [x] on create: after DB commit, async push to the System's `Requirement` list (non-blocking)
- [x] save `clickupTaskId` + `clickupTaskUrl` back on the work item
- [x] failure handling: log + swallow (manual retry via sync endpoint)
- [x] `POST /api/work-items/:id/clickup-sync` — manual re-sync endpoint
- [x] `CLICKUP_API_TOKEN` / `CLICKUP_TEAM_ID` in `.env.example`; Space/List IDs on System (admin API)
- [ ] **commit:** `feat(phase-4.5): clickup task sync on work item creation`

## Phase 5 — Approval Flow
- [x] flow by maximum level, separated by type (seeded `ApprovalFlow`; steps created on open)
- [x] pending approvals API (`/api/approvals`)
- [x] approve / reject with signature/reason (reject → return to REQUEST + log)
- [ ] **commit:** `feat(phase-5): approval flow`

## Phase 6 — Status Workflow
- [x] step transition Request → Approve → StartDev → QATest → CodeReview → Deploy (`services/workflow.ts`)
- [x] signature (e-sign) per step
- [x] per-step document attachment + StatusLog (audit) in one transaction
- [ ] **commit:** `feat(phase-6): status workflow + signature + log`

## Phase 7 — Report & Dashboard
- [x] summary reports by type + filters (date range, type) — `/api/reports`
- [x] dashboard summary (daily opened counts, by-type, totals) — `/api/dashboard/summary`
- [ ] export (CSV/PDF) — optional, backlog
- [ ] **commit:** `feat(phase-7): report + dashboard`

## Phase 8 — Admin (User / Role / Permission / System)
- [x] user CRUD (`/api/admin/users`) + role assignment
- [x] role create/list + permission assignment (`/api/admin/roles`)
- [x] system master CRUD (`/api/admin/systems`) incl. ClickUp mapping
- [x] approval flow seeded; runtime config UI — backlog
- [ ] **commit:** `feat(phase-8): admin management`

## Phase 9 — CI/CD & Deploy
- [x] Bitbucket Pipeline: lint → typecheck → build (+ deploy steps) — `bitbucket-pipelines.yml`
- [x] Nginx reverse proxy config — `nginx/nginx.conf` (TLS termination to add for prod)
- [x] `prisma migrate deploy` in the pipeline (prod/uat)
- [ ] **commit:** `ci(phase-9): bitbucket pipeline + nginx`

---

## Sub Agents & Skills (read-only)
Agents in `.claude/agents/`; matching skills in `.claude/skills/` (Thai backups alongside).
- [x] **task-monitor** — agent + skill (work items not closed / stalled / past SLA)
- [x] **data-qa** — agent + skill (duplicate refNo, skipped step, missing signature, incomplete levels, orphaned FKs, ClickUp mapping)
- [x] **urgent-approval** — agent + skill (escalate stuck Critical/High Issues)
- [x] sub-agent + skill usage section in [CLAUDE.md](CLAUDE.md) / [README.md](README.md)

## Remaining wiring
- [x] run MySQL (docker, port 3307) + migrate + seed; API smoke-tested end-to-end (create → transition → approve L1/L2 → START_DEV, logs/reports/dashboard verified)
- [x] connect the frontend (`src/components/FsdApp.tsx`) to real APIs — `lib/api-client.ts` + `lib/map.ts`, real login/token, live dashboard/list/detail/approvals/reports, create + approve/reject/transition with signature
- [x] initialize git + per-phase commits (12 commits on `main`, `.env` excluded)
- [x] admin edit forms — `AdminPanel.tsx`: Users/Roles/Systems create+edit modals wired to admin APIs (smoke-tested: create user w/ role, create role, set System ClickUp IDs)
- [ ] split the single client component into App Router routes (`(dashboard)/...`) — optional refactor
- [ ] wire a real ClickUp token + per-System Space/List IDs (UI ready) to enable live sync end-to-end

## Backlog (consider adding — out of core scope)
- [ ] Notification (email / in-app) when items are pending approval / change status
- [ ] SLA / due date + overdue alerts
- [ ] Comment / discussion on work items
- [ ] Delegation of approval authority
- [ ] 2FA, advanced password policy (complexity rules, history), rate limiting
- [ ] move file storage to S3 + virus scan
- [ ] i18n (Thai/English)
