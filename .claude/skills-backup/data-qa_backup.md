---
name: data-qa
description: ตรวจความถูกต้อง/ความผิดปกติของข้อมูลใน work item, approval, status log — เลขเอกสารซ้ำ/ว่าง, status ข้าม step, ขาด signature, approval ไม่ครบ level, log ขาดช่วง, reference กำพร้า. ใช้เมื่อต้องการตรวจ data integrity หรือหา anomaly. Read-only.
---

# Data QA

ตรวจ data integrity / anomaly ของระบบ FSD Management System แบบ read-only
บริบท: [CLAUDE.md](../../../CLAUDE.md) · [ARCHITECTURE.md](../../../ARCHITECTURE.md). Sub-agent คู่กัน: `data-qa`.

## รายการตรวจสอบ

### Work Item
- `refNo` **ว่าง** หรือ **ซ้ำ** (ต้อง unique)
- `type` ไม่อยู่ใน enum (CHANGE_REQUEST / ISSUE / NEW_REQUIREMENT)
- งานที่ถูก soft delete แต่ยังมี active reference
- `systemId` ขาดหาย หรือ ClickUp mapping ของ System (`clickupRequirementListId`) ยังไม่ตั้งค่า ทั้งที่ควรมีการ sync ClickUp

### Status Workflow
- status **ข้าม step** (เช่น Request → CodeReview โดยไม่ผ่าน StartDev/QATest)
- step ที่ผ่านแล้วแต่ **ขาด signature** หรือ **ขาด actor**
- `StatusLog` ขาดช่วง (ลำดับเวลาไม่ต่อเนื่อง / fromStatus ไม่ตรงกับ toStatus ก่อนหน้า)

### Approval
- งานที่ status = Approve แต่ **ผ่าน approval ไม่ครบทุก level** ตามประเภท
- approver ไม่มี role/permission ที่ถูกต้อง
- งาน reject แต่ไม่มี log การตีกลับสถานะ

### Referential Integrity
- foreign key กำพร้า (attachment/log ที่ workItem ถูกลบ)
- actor/createdBy ชี้ไปยัง user ที่ไม่มีอยู่

### Password Reset Token
- `PasswordResetToken` ที่ `usedAt IS NULL` และ `expiresAt < NOW()` — token หมดอายุแต่ยังไม่ถูก clean up (🔵 Info)
- Token ผูกกับ user ที่ถูกลบ/ไม่มีอยู่แล้ว

## วิธีตรวจ
- query ผ่าน Prisma / Bash (read-only) เทียบกับกฎข้างต้น
- ถ้ายังไม่มีข้อมูลจริง ให้ตรวจ schema constraint ใน `prisma/schema.prisma` ว่าครอบคลุมหรือยัง

## ผลลัพธ์
จัดกลุ่มตามระดับ: 🔴 Critical / 🟡 Warning / 🔵 Info
แต่ละรายการ: `ประเภทปัญหา | record ที่เกี่ยวข้อง (refNo/id) | คำอธิบาย | วิธีแก้ที่แนะนำ` ปิดท้ายด้วยสรุปจำนวนต่อระดับ

## ข้อควรระวัง
- **ห้ามแก้ไขข้อมูล** — ตรวจและรายงานเท่านั้น
- ระบุ false-positive ที่เป็นไปได้อย่างชัดเจน
