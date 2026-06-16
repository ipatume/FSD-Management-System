# FSD Management System

ระบบบริหารงานพัฒนาซอฟต์แวร์ สำหรับเปิดและติดตามงานพัฒนาแยกตามประเภท
(Change Request / Issue Ticket / New Requirement) พร้อม approval flow,
status workflow ที่มีลายเซ็น, รายงาน และการ sync ไป ClickUp

> README นี้เป็นจุดเริ่มต้น รายละเอียดอยู่ใน [CLAUDE.md](CLAUDE.md) และ
> [ARCHITECTURE.md](ARCHITECTURE.md); แผนงานอยู่ใน [todo.md](todo.md)

## ฟีเจอร์

- **Work item** แยกตามประเภท: Change Request (CR), Issue Ticket, New Requirement
- **Dropdown ระบบงาน (System)** (master data) — เลือกว่างานอยู่แอป/ระบบไหน
- กรอก **เลขเอกสารอ้างอิง** เอง (unique, required) + แนบไฟล์
- **ค้นหางาน (Search)** ด้วย keyword (refNo / title / description) — search box แบบ debounce, query param `?q=`
- **Approval flow** ตาม level สูงสุด แยกตามประเภท พร้อม e-signature
- **Status workflow**: `Request → Approve → StartDev → QATest → CodeReview → Deploy`
  (แยกตามประเภท แยกตามผู้รับผิดชอบ + signature + แนบเอกสารต่อ step + audit log)
- จัดการ **User / Role / Permission**
- **Reset Password ผ่าน Email** — ลิงก์ token ที่ปลอดภัย (TTL 1 ชั่วโมง), Nodemailer
- **รายงาน** (filter วันที่/ประเภท) + **Dashboard** กราฟ แยกรายวัน
- **ClickUp sync** — เมื่อเปิดงาน จะสร้าง task ใน ClickUp Space ที่ผูกไว้
  ที่โฟลเดอร์ `Requirement / Change Request` → list `Requirement`

## Tech Stack

Next.js (App Router) + TypeScript · Tailwind CSS · MySQL + Prisma · JWT auth ·
Docker + Docker Compose · Nginx · Bitbucket Pipelines · ClickUp API v2

## เริ่มต้นใช้งาน

```bash
npm install
npm run dev        # http://localhost:3000  (หน้า login → กด "เข้าสู่ระบบ")

npm run build      # production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

> สถานะปัจจุบัน: **frontend prototype** (UI จาก Claude Design + mock data) ทำเสร็จและ
> build ผ่าน ส่วน backend (Prisma/MySQL/JWT) และ ClickUp sync ยังเป็นแผน — ดู [todo.md](todo.md)

## โครงสร้างโปรเจกต์

```
src/
├── app/                     # Next.js App Router (entry, globals)
├── components/              # FsdApp (client app), Icons
└── lib/                     # css parser, mock data + metadata
prisma/                      # schema, migrations, seed (วางแผนไว้)
.claude/
├── agents/                  # read-only sub-agents (โหลดอัตโนมัติ)
├── agents-backup/           # ต้นฉบับภาษาไทยของ agent
├── skills/                  # custom skills (เรียกผ่าน /skill)
└── skills-backup/           # ต้นฉบับภาษาไทยของ skill
```

## เอกสาร

| ไฟล์ | จุดประสงค์ |
|------|-----------|
| [CLAUDE.md](CLAUDE.md) | แนวทางสำหรับ Claude Code: convention, do/don't, API, ClickUp integration, workflow |
| [ARCHITECTURE.md](ARCHITECTURE.md) | สถาปัตยกรรม, data model, integration flow, key decisions |
| [todo.md](todo.md) | แผนงานแบ่ง phase + checklist |
| [sample-requirement.md](sample-requirement.md) | requirement ต้นฉบับ |

## AI Tooling (Claude Code)

sub-agent (read-only) และ skill คู่กัน ช่วยงาน monitoring/QA — **ตรวจและรายงานเท่านั้น**
ไม่แก้ไขข้อมูลหรืออนุมัติแทนผู้ใช้

| Agent | Skill | จุดประสงค์ |
|-------|-------|-----------|
| [task-monitor](.claude/agents/task-monitor.md) | [task-monitor](.claude/skills/task-monitor/SKILL.md) | ติดตามงานที่ยังไม่ปิด / ค้างนาน / เกิน SLA |
| [data-qa](.claude/agents/data-qa.md) | [data-qa](.claude/skills/data-qa/SKILL.md) | ตรวจ data anomaly (refNo ซ้ำ, ข้าม step, ขาด signature, …) |
| [urgent-approval](.claude/agents/urgent-approval.md) | [urgent-approval](.claude/skills/urgent-approval/SKILL.md) | เร่งรัดเคส Issue Critical/High ที่ค้าง |

## Backup (ต้นฉบับภาษาไทย)

ไฟล์ทำงานเป็นภาษาอังกฤษ ส่วนต้นฉบับภาษาไทยเก็บเป็น `*_backup.md`:
`README_backup.md`, `CLAUDE_backup.md`, `ARCHITECTURE_backup.md`, `todo_backup.md`,
และใน `.claude/agents-backup/`, `.claude/skills-backup/`
