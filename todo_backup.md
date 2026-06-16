# TODO — FSD Management System

แผนงานแบบแบ่ง phase (commit เมื่อจบทุก phase หลัง build + lint + typecheck ผ่าน)
อ้างอิง: [CLAUDE.md](CLAUDE.md) · [ARCHITECTURE.md](ARCHITECTURE.md) · [sample-requirement.md](sample-requirement.md)

สถานะ: `[ ]` ยังไม่ทำ · `[~]` กำลังทำ · `[x]` เสร็จ

---

## Phase 1 — Project Setup
- [ ] init Next.js (App Router) + TypeScript (strict mode)
- [ ] ตั้งค่า Tailwind CSS
- [ ] ติดตั้ง Prisma + เชื่อม MySQL
- [ ] ตั้งค่า ESLint + Prettier
- [ ] Dockerfile + docker-compose (app + mysql + nginx)
- [ ] `.env.example` + `.gitignore`
- [ ] **commit:** `chore(phase-1): project setup`

## Phase 2 — Data Model
- [ ] Prisma schema: User, Role, Permission, UserRole, RolePermission
- [ ] Prisma schema: System (master data สำหรับ dropdown ระบบ — name, code, isActive)
- [ ] Prisma schema: WorkItem, Attachment, ApprovalFlow, ApprovalStep, StatusLog
- [ ] เพิ่มฟิลด์ `systemId` (บังคับ, FK → System) ใน WorkItem — การเลือกระบบจาก dropdown
- [ ] เพิ่มฟิลด์ `severity` (CRITICAL/HIGH/MEDIUM/LOW) + `priority` ใน WorkItem — รองรับ agent urgent-approval
- [ ] เพิ่มฟิลด์ `dueDate` / SLA ใน WorkItem — รองรับ agent task-monitor
- [ ] migration แรก (`prisma migrate dev`)
- [ ] seed ข้อมูลตั้งต้น (admin user, roles, approval flow, รายชื่อระบบ)
- [ ] **commit:** `feat(phase-2): prisma schema, migration, seed`

## Phase 3 — Authentication & RBAC
- [ ] JWT login + refresh token
- [ ] `middleware.ts` auth guard
- [ ] permission check ที่ service layer
- [ ] response format กลาง `{ success, data, error }`
- [ ] Prisma model `PasswordResetToken` + migration (id, userId, token unique, expiresAt, usedAt nullable)
- [ ] `server/services/email.ts` — Nodemailer wrapper (EMAIL_HOST / EMAIL_USER / EMAIL_PASS / EMAIL_FROM ใน `.env`)
- [ ] `POST /api/auth/forgot-password` — สร้าง token, บันทึก DB, ส่ง email ลิงก์ reset (return 200 เสมอ)
- [ ] `POST /api/auth/reset-password` — ตรวจ token (ไม่หมดอายุ, ไม่ถูกใช้), hash password ใหม่, mark token used
- [ ] หน้า `forgot-password` + หน้า `reset-password` (อ่าน `?token=` จาก URL)
- [ ] **commit:** `feat(phase-3): jwt auth + rbac + forgot/reset password`

## Phase 4 — Work Item CRUD
- [ ] สร้างงาน + dropdown เลือกระบบ (บังคับ, โหลดจาก `/api/systems`)
- [ ] สร้างงาน + กรอกเลขเอกสารอ้างอิงเอง (บังคับ, unique — input field ในฟอร์มสร้างงาน)
- [ ] list + filter (type, status, system) + pagination
- [ ] view / edit / soft delete
- [ ] แนบไฟล์ (validate ประเภท + ขนาด)
- [ ] keyword search: เพิ่ม param `?q=` ใน `GET /api/work-items` — Prisma `contains` บน `title`, `refNo`, `description` (case-insensitive)
- [ ] frontend search box บนหน้า Work Items list (debounced 300ms, ล้างได้ด้วย ×)
- [ ] **commit:** `feat(phase-4): work item crud + attachments + keyword search`

## Phase 5 — Approval Flow
- [ ] กำหนด flow ตาม level สูงสุด แยกตามประเภท
- [ ] หน้างานรออนุมัติ (my approvals)
- [ ] approve / reject (reject → ตีกลับสถานะก่อนหน้า)
- [ ] **commit:** `feat(phase-5): approval flow`

## Phase 6 — Status Workflow
- [ ] step transition: Request → Approve → StartDev → QATest → CodeReview → Deploy
- [ ] signature (e-sign) ต่อ step
- [ ] แนบเอกสารต่อ step + เก็บ StatusLog (audit)
- [ ] **commit:** `feat(phase-6): status workflow + signature + log`

## Phase 7 — Report & Dashboard
- [ ] รายงานสรุปแยกประเภท + filter (date range, type)
- [ ] export (CSV/PDF) — optional
- [ ] Dashboard กราฟ + ตัวเลข แยกรายวัน
- [ ] **commit:** `feat(phase-7): report + dashboard`

## Phase 8 — Admin (User / Role / Permission)
- [ ] CRUD user
- [ ] CRUD role + assign permission
- [ ] CRUD ระบบ (จัดการรายชื่อระบบใน dropdown)
- [ ] config approval flow
- [ ] **commit:** `feat(phase-8): admin management`

## Phase 9 — CI/CD & Deploy
- [ ] Bitbucket Pipeline: lint → typecheck → build → test → deploy
- [ ] Nginx config (reverse proxy + TLS)
- [ ] `prisma migrate deploy` ใน pipeline (prod)
- [ ] **commit:** `ci(phase-9): bitbucket pipeline + nginx`

---

## Sub Agents (ใช้ตลอดทุก phase — read-only)
ไฟล์อยู่ใน `.claude/agents/` Claude Code โหลดอัตโนมัติ
- [ ] **task-monitor** — ติดตาม work item ที่ยังไม่ปิดงาน / ค้างนาน / เกิน SLA (พึ่งฟิลด์ `dueDate`)
- [ ] **data-qa** — ตรวจ data anomaly: refNo ซ้ำ/ว่าง, status ข้าม step, ขาด signature, approval ไม่ครบ level, FK กำพร้า
- [ ] **urgent-approval** — เร่งรัด Issue ระดับ Critical/High ที่ค้างรออนุมัติ (พึ่งฟิลด์ `severity`)
- [ ] เพิ่ม section การใช้งาน sub agent ใน [CLAUDE.md](CLAUDE.md)

## Backlog (พิจารณาเพิ่ม — นอก scope หลัก)
- [ ] Notification (email / in-app) เมื่อมีงานรออนุมัติ/เปลี่ยนสถานะ
- [ ] SLA / due date + แจ้งเตือนเกินกำหนด
- [ ] Comment / discussion ในงาน
- [ ] Delegation มอบหมายอนุมัติแทน
- [ ] 2FA, password policy ขั้นสูง (ความซับซ้อน, ประวัติ), rate limiting
- [ ] ย้าย file storage ไป S3 + virus scan
- [ ] i18n (ไทย/อังกฤษ)
