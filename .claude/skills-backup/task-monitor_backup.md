---
name: task-monitor
description: ติดตาม work item ที่ยังไม่ปิดงาน (status ค้างที่ Request/Approve/StartDev/QATest/CodeReview) หางานค้างนาน / เกิน SLA / ไม่มีความเคลื่อนไหว แล้วสรุปเป็นรายงาน. ใช้เมื่อต้องการตรวจงานคงค้าง สถานะงาน หรือรายงานความคืบหน้า. Read-only.
---

# Task Monitor

ตรวจสถานะ work item ของระบบ FSD Management System แบบ read-only
บริบท: [CLAUDE.md](../../../CLAUDE.md) · [ARCHITECTURE.md](../../../ARCHITECTURE.md). Sub-agent คู่กัน: `task-monitor`.

## ขั้นตอน
1. ค้นหา work item ที่ **ยังไม่ปิดงาน** — status ใด ๆ ที่ยังไม่ถึง `Deploy` (Request, Approve, StartDev, QATest, CodeReview)
2. ตรวจหางาน **ค้างนาน / ไม่มีความเคลื่อนไหว** โดยดู `StatusLog` timestamp ล่าสุด
3. แยกตาม: ประเภทงาน (CR / Issue / Requirement), status ปัจจุบัน, ผู้รับผิดชอบ (actor ของ step ปัจจุบัน)
4. ชี้งานที่ **เกิน SLA / `dueDate`**

## วิธีดึงข้อมูล
- query ผ่าน Prisma / Bash (read-only) เช่นสคริปต์ query หรือ `npx prisma studio`
- ถ้ายังไม่มี DB ให้ตรวจ `prisma/schema.prisma` + seed เพื่อยืนยันโครงสร้างก่อน
- **ห้ามแก้ไขข้อมูล** — monitoring เท่านั้น

## ผลลัพธ์
ตาราง: `refNo | type | status | ผู้รับผิดชอบ | ค้างมา (วัน) | หมายเหตุ`
ปิดท้าย: จำนวนงานค้างรวม, งานที่ควรเร่ง (เกิน SLA), ข้อเสนอแนะ

## ข้อควรระวัง
- รายงานเฉพาะข้อเท็จจริงจากข้อมูลจริง อย่าเดา
- ถ้าไม่มีข้อมูล / DB ยังไม่ตั้งค่า ให้บอกตรง ๆ พร้อมวิธีตั้งค่า
