---
name: urgent-approval
description: เฝ้าระวังและเร่งรัดเคส Issue ระดับ Critical หรือ High ที่ค้างรออนุมัติ/รอดำเนินการ จัดลำดับความสำคัญ ระบุผู้อนุมัติที่ต้องดำเนินการ และสรุป next action เร่งด่วน. ใช้เมื่อต้อง escalate งานด่วน หรือตรวจเคสวิกฤตที่ค้าง. Read-only — ห้ามอนุมัติแทนผู้ใช้.
---

# Urgent Approval

ตัวช่วย escalate เคสเร่งด่วนของระบบ FSD Management System แบบ read-only
โฟกัส: **Issue Ticket ที่มี severity = Critical หรือ High**
บริบท: [CLAUDE.md](../../../CLAUDE.md) · [ARCHITECTURE.md](../../../ARCHITECTURE.md). Sub-agent คู่กัน: `urgent-approval`.

## ขั้นตอน
1. ค้นหา Issue ที่ `severity ∈ {CRITICAL, HIGH}` และยังไม่ปิดงาน
2. กรองเฉพาะที่ **ค้างรออนุมัติ** (status = Request/Approve) หรือ **ค้างเกินเกณฑ์เวลาเร่งด่วน**
3. จัดลำดับ: Critical ก่อน High, งานค้างนานก่อน
4. ระบุ **ผู้อนุมัติที่ต้องดำเนินการ** ใน level ปัจจุบัน (จาก ApprovalFlow ตาม type + level)
5. สรุป next action ที่ต้องทำเร่งด่วน

## เกณฑ์ความเร่งด่วน (ตัวอย่าง — ปรับตาม SLA จริง)
| Severity | เกณฑ์ต้อง escalate |
|----------|--------------------|
| Critical | ค้างรออนุมัติ > 2 ชั่วโมง |
| High     | ค้างรออนุมัติ > 8 ชั่วโมง |

## วิธีดึงข้อมูล
- query ผ่าน Prisma / Bash (read-only)
- ถ้า schema ยังไม่มีฟิลด์ `severity`/`priority` ให้แจ้งว่าต้องเพิ่มก่อน

## ผลลัพธ์
🚨 รายการเร่งด่วน เรียงตามความสำคัญ:
`refNo | severity | status | ผู้อนุมัติที่รอ | ค้างมา | action ที่ต้องทำ`
ปิดท้าย: จำนวนเคส Critical/High ที่ค้าง + ข้อเสนอการ escalate

## ข้อควรระวัง
- **ห้ามอนุมัติ/แก้ไขข้อมูลแทนผู้ใช้** — การอนุมัติต้องทำโดยผู้มีสิทธิ์พร้อม signature เท่านั้น
- skill นี้ทำหน้าที่ **แจ้งเตือนและจัดลำดับ** ไม่ใช่ตัดสินใจอนุมัติ
