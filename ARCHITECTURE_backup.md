# ARCHITECTURE.md

เอกสารสถาปัตยกรรมระบบ **FSD Management System** (อ้างอิงจาก `sample-requirement.md`)

---

## 1. ภาพรวมระบบ (System Overview)

ระบบบริหารงานพัฒนาซอฟต์แวร์ ที่จัดการ work item 3 ประเภท (Change Request, Issue Ticket, New Requirement)
ผ่าน lifecycle ที่มี approval flow และ status workflow แบบมี signature + audit log


---

## 2. สถาปัตยกรรมแบบ Layered



**กฎสำคัญ:** request ไหลลงทีละชั้น ห้ามข้ามชั้น (เช่น component ห้ามเรียก Prisma ตรง)

---

## 3. Data Model (Entity หลัก)

```
User ──< UserRole >── Role ──< RolePermission >── Permission

System (master data — แหล่งข้อมูล dropdown)
 ├─ id, name        : ชื่อระบบ/แอป ที่แสดงใน dropdown
 ├─ code            : รหัสย่อ (ใช้เป็น prefix ของ refNo, optional)
 └─ isActive        : แสดงใน dropdown หรือไม่

System ──< WorkItem

WorkItem
 ├─ type            : CHANGE_REQUEST | ISSUE | NEW_REQUIREMENT
 ├─ systemId        : ระบบที่เลือก (dropdown, บังคับ)
 ├─ refNo           : เลขเอกสารอ้างอิง (unique, ผู้ใช้กรอกเอง, required)
 ├─ title, detail
 ├─ status          : current step
 ├─ createdBy       : User
 ├─ Attachment[]    : ไฟล์แนบ (ระดับ work item)
 ├─ ApprovalStep[]  : ขั้นตอนอนุมัติตาม level
 └─ StatusLog[]     : ประวัติการเปลี่ยน step

ApprovalFlow                    StatusLog (audit)
 ├─ type (ผูกกับประเภทงาน)        ├─ workItemId
 ├─ level (1..N สูงสุด)           ├─ fromStatus → toStatus
 └─ approverRole                 ├─ actor (User)
                                 ├─ signature (e-sign)
                                 ├─ attachment (ต่อ step)
                                 └─ timestamp

PasswordResetToken
 ├─ id, token (unique, secure random)
 ├─ userId (FK → User)
 ├─ expiresAt (DateTime — TTL 1 ชั่วโมง)
 ├─ usedAt (DateTime, nullable — บันทึกเมื่อ token ถูกใช้แล้ว)
 └─ createdAt
```

### Status Workflow
```
Request → Approve → StartDev → QATest → CodeReview → Deploy
   │         │ reject
   │         └─────────▶ (ตีกลับ Request)
   └─ แต่ละ step: actor + signature + attachment + log
```

### Approval Flow
- กำหนด **ตาม level สูงสุด แยกตามประเภทงาน** — งานต้องผ่านครบทุก level จึงผ่าน `Approve`
- รองรับ **reject** → ตีกลับสถานะก่อนหน้า + บันทึก log

---

## 4. Authentication & Authorization

- **JWT**: access token (อายุสั้น) + refresh token (อายุยาว)
- `middleware.ts` ตรวจ token ทุก request ที่เข้า `(dashboard)`
- **RBAC**: ตรวจ `Permission` ที่ service layer ก่อนทำ action
- ทุก mutation ที่เปลี่ยนสถานะ → เขียน `StatusLog` / audit
- **Reset Password**: `POST /api/auth/forgot-password` สร้าง token, บันทึกใน `PasswordResetToken` (TTL 1 ชั่วโมง), ส่ง email ลิงก์ reset. `POST /api/auth/reset-password` ตรวจ token (ไม่หมดอายุ ไม่ถูกใช้แล้ว), hash password ใหม่, mark token used. endpoint forgot-password คืน 200 เสมอ เพื่อไม่ให้เดาได้ว่า email มีในระบบหรือไม่. ส่ง email ผ่าน Nodemailer (`server/services/email.ts`); ตั้งค่าผ่าน `EMAIL_HOST / EMAIL_USER / EMAIL_PASS / EMAIL_FROM` ใน `.env`
- **Search**: `GET /api/work-items?q=` ทำ case-insensitive `contains` filter บน `title`, `refNo`, `description` ผ่าน Prisma ไม่ต้อง migration ใหม่ ใช้ฟิลด์เดิม

---

## 5. โครงสร้าง Deployment

```
docker-compose:
 ├─ nginx        : reverse proxy + TLS termination
 ├─ app          : Next.js (production build)
 └─ mysql        : ฐานข้อมูล (persistent volume)

CI/CD (Bitbucket Pipelines):
  lint → typecheck → build → test → docker build → deploy
```

| Environment | ใช้งาน |
|-------------|--------|
| Development | `docker compose up` + `prisma migrate dev` |
| UAT         | branch `uat` → auto deploy |
| Production  | branch `main` → `prisma migrate deploy` |

---

## 6. การตัดสินใจเชิงสถาปัตยกรรม (Key Decisions)

| หัวข้อ | ทางเลือก | เหตุผล |
|--------|----------|--------|
| Routing | Next.js App Router | SSR + Route Handler ในที่เดียว |
| Data access | Prisma + Repository | type-safe, แยก data layer ชัด |
| Auth | JWT (stateless) | scale ง่าย, เข้ากับ API-first |
| Delete | Soft delete (`deletedAt`) | เก็บประวัติงาน, audit |
| Validation | Zod | validate ร่วมกับ TypeScript type |
| Approval | Config ตาม type + level | ยืดหยุ่นต่อประเภทงาน |
| Password reset | Token ใน DB (TTL 1 ชั่วโมง) | JWT stateless ยกเลิกไม่ได้ ตาราง token ควบคุม single-use + expiry |
| Search | Prisma `contains` บน title/refNo/description | ไม่ต้อง FTS index ในปริมาณข้อมูลระดับนี้ อัปเกรดได้ภายหลัง |

---

## 7. ส่วนที่ควรพิจารณาเพิ่ม (Future / Out of current scope)

- **Notification** (email / in-app) เมื่อมีงานรออนุมัติหรือเปลี่ยนสถานะ
- **SLA / Due date** + การแจ้งเตือนเกินกำหนด
- **Delegation** มอบหมายอนุมัติแทน
- **2FA**, password policy ขั้นสูง (ความซับซ้อน, ประวัติ), rate limiting
- File storage ย้ายไป object storage (S3) + virus scan

> ดูรายละเอียดการวิเคราะห์ gap เพิ่มเติมได้จากบทสนทนา / requirement review
