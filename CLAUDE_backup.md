# CLAUDE.md

แนวทางสำหรับ Claude Code ในการทำงานกับโปรเจกต์นี้

## Project Overview

**FSD Management System** — ระบบบริหารงานพัฒนาซอฟต์แวร์ (Software Development Lifecycle)
สำหรับเปิดและติดตามงานพัฒนา แยกตามประเภท พร้อม approval flow และ status tracking

ประเภทงาน (Work Item Types):
- **Change Request (CR)** — คำขอเปลี่ยนแปลงระบบ
- **Issue Ticket** — แจ้งปัญหา/บั๊ก
- **New Requirement** — ความต้องการใหม่

ฟีเจอร์หลัก:
- เลือก **ระบบงาน (System)** จาก dropdown ว่า work item อยู่ระบบไหน — เป็น master data จัดการได้
- เปิดงาน + กรอกเลขที่เอกสารอ้างอิงเอง (บังคับ, ห้ามซ้ำ) + แนบไฟล์
- **ค้นหางาน (Search)** ด้วย keyword (title / refNo / description) — search box debounced + query param `?q=`
- Approval flow ตาม Level สูงสุด แยกตามประเภทงาน
- Status workflow: `Request → Approve → StartDev → QATest → CodeReview → Deploy`
  แยกตามประเภท แยกตามผู้รับผิดชอบ พร้อม Signature + แนบเอกสารแต่ละ step + เก็บ log
- User / Role / Permission management
- **Reset Password ผ่าน Email** — token ที่ปลอดภัย (หมดอายุ 1 ชั่วโมง) ส่งลิงก์ทาง email ให้ตั้ง password ใหม่
- รายงานสรุป (filter: date range, type ฯลฯ)
- Dashboard กราฟ + ตัวเลข แยกรายวัน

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

## Folder Structure

```
src/
├── app/
│   ├── (auth)/              # login, register, forgot-password, reset-password
│   ├── (dashboard)/         # หน้าหลังบ้านที่ต้อง auth
│   │   ├── work-items/      # CR / Issue / Requirement
│   │   ├── approvals/       # งานรออนุมัติ
│   │   ├── reports/
│   │   ├── dashboard/
│   │   └── admin/           # user, role, permission, flow config
│   └── api/                 # Route Handlers
├── components/
│   ├── ui/                  # ปุ่ม, input, ฯลฯ (reusable)
│   └── features/            # component เฉพาะ feature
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

- **TypeScript strict mode** — ห้ามใช้ `any` (ใช้ `unknown` + type guard)
- **Naming**: ไฟล์ component = `PascalCase.tsx`, util/hook = `camelCase.ts`, ตาราง DB = `snake_case`, Prisma model = `PascalCase`
- **Server logic** อยู่ใน `server/services` — ไม่เขียน business logic ใน component หรือ route handler โดยตรง
- **Validation** ทุก input ด้วย Zod ก่อนถึง service
- **Error handling**: throw typed error → จัดการที่ API layer → ส่ง response format เดียวกัน `{ success, data, error }`
- **Async/await** เสมอ (ไม่ใช้ `.then()` chain)
- ใช้ **Server Components** เป็น default, `"use client"` เฉพาะที่จำเป็น

## Do / Don't

✅ **Do**
- ใช้ Prisma client จาก `lib/prisma.ts` (singleton) เท่านั้น
- ตรวจ permission ทุก API ที่เปลี่ยนแปลงข้อมูล
- บันทึก audit log ทุกครั้งที่เปลี่ยนสถานะงาน/อนุมัติ
- เขียน migration ผ่าน `prisma migrate` เสมอ
- ใช้ environment variable ผ่าน `.env` (อย่า hardcode secret)
- ส่ง email reset password ผ่าน Nodemailer (server-side เท่านั้น ใน `server/services/email.ts`); ห้าม expose token ดิบใน response

❌ **Don't**
- อย่า commit `.env`, secret, หรือ `node_modules`
- อย่าแก้ไฟล์ใน `prisma/migrations/` ที่ apply ไปแล้ว
- อย่าเขียน raw SQL ถ้า Prisma ทำได้
- อย่าข้าม service layer เรียก DB ตรงจาก component
- อย่า hard delete งาน — ใช้ soft delete (`deletedAt`)
- อย่าบอกว่า email นั้นมีในระบบหรือไม่ — endpoint forgot-password ต้อง return 200 เสมอ

## API Endpoints (ตัวอย่างโครงสร้าง)

```
POST   /api/auth/login
POST   /api/auth/refresh
POST   /api/auth/forgot-password        # ขอ reset password (return 200 เสมอ)
POST   /api/auth/reset-password         # ตั้ง password ใหม่ผ่าน token

GET    /api/systems                     # ดึงรายชื่อระบบสำหรับ dropdown

GET    /api/work-items?q=&type=&status=&systemId=&page=   # q = keyword ค้นหา (title/refNo/description)
POST   /api/work-items
GET    /api/work-items/:id
PUT    /api/work-items/:id
DELETE /api/work-items/:id           # soft delete

POST   /api/work-items/:id/transition  # เปลี่ยน step + signature
POST   /api/work-items/:id/attachments

GET    /api/approvals                  # งานรออนุมัติของฉัน
POST   /api/approvals/:id/approve
POST   /api/approvals/:id/reject

GET    /api/reports?type=&from=&to=
GET    /api/dashboard/summary?date=

GET/POST/PUT/DELETE /api/admin/users
GET/POST/PUT/DELETE /api/admin/roles
GET/POST/PUT/DELETE /api/admin/systems   # จัดการ master รายชื่อระบบ
```

## Common Commands

```bash
npm run dev                  # dev server
npm run build                # production build
npm run lint                 # ESLint
npm run typecheck            # tsc --noEmit

npx prisma migrate dev       # สร้าง + apply migration (dev)
npx prisma migrate deploy    # apply migration (prod)
npx prisma generate          # gen Prisma client
npx prisma studio            # DB GUI
npm run seed                 # seed ข้อมูลตั้งต้น

docker compose up -d         # รันทั้ง stack (app + mysql + nginx)
docker compose logs -f app
```

## Sub Agents

มี sub agent เฉพาะทาง (read-only) อยู่ใน `.claude/agents/` Claude Code โหลดอัตโนมัติ:

| Agent | ใช้เมื่อ |
|-------|---------|
| **task-monitor** | ติดตาม work item ที่ยังไม่ปิดงาน / ค้างนาน / เกิน SLA |
| **data-qa** | ตรวจความผิดปกติของข้อมูล (refNo ซ้ำ, status ข้าม step, ขาด signature, approval ไม่ครบ level) |
| **urgent-approval** | เร่งรัดเคส Issue ระดับ Critical/High ที่ค้างรออนุมัติ |

**หลักการ:** agent ทั้งหมดเป็น read-only — ตรวจและรายงานเท่านั้น ห้ามแก้ข้อมูลหรืออนุมัติแทนผู้ใช้
(การอนุมัติต้องทำโดยผู้มีสิทธิ์พร้อม signature เสมอ)

## Workflow — Commit at the End of Every Phase

แบ่งงานเป็น phase และ **commit เมื่อจบแต่ละ phase** (ทุก phase ต้อง build + lint + typecheck ผ่านก่อน commit):

1. **Phase 1 – Setup**: Next.js + TS + Tailwind + Prisma + Docker → commit
2. **Phase 2 – Data Model**: Prisma schema (User, Role, Permission, System, WorkItem, ApprovalFlow, StatusLog, Attachment) + migration + seed → commit
3. **Phase 3 – Auth**: JWT login/refresh + middleware + RBAC + forgot/reset-password (Nodemailer) → commit
4. **Phase 4 – Work Item CRUD**: เปิดงาน + กรอกเลขเอกสาร (unique, required) + แนบไฟล์ + ค้นหา keyword (`?q=`) → commit
5. **Phase 5 – Approval Flow**: flow ตาม level แยกประเภท + approve/reject → commit
6. **Phase 6 – Status Workflow**: step transition + signature + log → commit
7. **Phase 7 – Report & Dashboard**: รายงาน filter + กราฟ → commit
8. **Phase 8 – Admin**: user/role/permission management → commit
9. **Phase 9 – CI/CD**: Bitbucket pipeline + Nginx config → commit

รูปแบบ commit message: `feat(phase-2): add prisma schema and migrations`
