// Mock domain data + presentation metadata for the FSD Management System
// prototype. Ported from the Claude Design handoff bundle.

export type Status =
  | "Request"
  | "Approve"
  | "StartDev"
  | "QATest"
  | "CodeReview"
  | "Deploy";

export type Priority = "Critical" | "High" | "Medium" | "Low";

export type ItemType = "CR" | "Issue" | "Requirement";

export interface WorkItem {
  id: string;
  refNo: string;
  title: string;
  type: ItemType;
  priority: Priority;
  status: Status;
  requester: string;
  assignee: string;
  created: string;
  due: string;
  description: string;
}

export const STATUSES: Status[] = [
  "Request",
  "Approve",
  "StartDev",
  "QATest",
  "CodeReview",
  "Deploy",
];

interface Meta {
  label: string;
  bg: string;
  color: string;
  dot: string;
}

export const statusMeta: Record<Status, Meta> = {
  Request: { label: "Request", bg: "#F1F2F4", color: "#5A6069", dot: "#9AA0A8" },
  Approve: { label: "Approve", bg: "#FFF1E6", color: "#C2410C", dot: "#F97316" },
  StartDev: { label: "StartDev", bg: "#EAF1FF", color: "#2456C7", dot: "#3B6FE0" },
  QATest: { label: "QATest", bg: "#F2ECFF", color: "#6D3BD0", dot: "#8A5CE6" },
  CodeReview: { label: "CodeReview", bg: "#FFF6E0", color: "#A6700F", dot: "#D69A1E" },
  Deploy: { label: "Deploy", bg: "#E7F7EE", color: "#197A45", dot: "#27A45F" },
};

export const priorityMeta: Record<Priority, Meta> = {
  Critical: { label: "Critical", bg: "#FDECEC", color: "#C62828", dot: "#E53935" },
  High: { label: "High", bg: "#FFF1E6", color: "#C2410C", dot: "#F97316" },
  Medium: { label: "Medium", bg: "#FFF6E0", color: "#A6700F", dot: "#D69A1E" },
  Low: { label: "Low", bg: "#F1F2F4", color: "#6A6F77", dot: "#9AA0A8" },
};

export const typeMeta: Record<ItemType, { label: string; abbr: string; dot: string }> = {
  CR: { label: "Change Request", abbr: "CR", dot: "#F97316" },
  Issue: { label: "Issue Ticket", abbr: "ISS", dot: "#E53935" },
  Requirement: { label: "New Requirement", abbr: "REQ", dot: "#3B6FE0" },
};

export const rawItems: WorkItem[] = [
  { id: "ISS-2026-0118", refNo: "ISS-2026-0118", title: "ระบบแจ้งเตือนอีเมลไม่ส่งเมื่อสถานะเปลี่ยน", type: "Issue", priority: "Critical", status: "Approve", requester: "พิมพ์ชนก ดีเลิศ", assignee: "กนกวรรณ ศรีสุข", created: "12 มิ.ย. 2026", due: "18 มิ.ย. 2026", description: "เมื่อ work item เปลี่ยนสถานะ ระบบควรส่งอีเมลแจ้งผู้เกี่ยวข้องอัตโนมัติ แต่ปัจจุบันไม่มีอีเมลส่งออกเลย กระทบการติดตามงานของทีม จำเป็นต้องแก้ไขด่วน" },
  { id: "CR-2026-0042", refNo: "CR-2026-0042", title: "ปรับ flow การอนุมัติให้รองรับหลายระดับตามประเภทงาน", type: "CR", priority: "High", status: "StartDev", requester: "สมชาย ใจดี", assignee: "กนกวรรณ ศรีสุข", created: "10 มิ.ย. 2026", due: "25 มิ.ย. 2026", description: "ต้องการให้สามารถกำหนดจำนวนระดับการอนุมัติได้สูงสุดแยกตามประเภทงาน (CR / Issue / Requirement) และผู้อนุมัติแต่ละลำดับต้องเซ็นลายเซ็นกำกับ" },
  { id: "REQ-2026-0079", refNo: "REQ-2026-0079", title: "เพิ่มรายงานสรุปยอดรายเดือนแบบ export Excel", type: "Requirement", priority: "Medium", status: "Request", requester: "อรอุมา พรเพ็ญ", assignee: "ยังไม่กำหนด", created: "13 มิ.ย. 2026", due: "30 มิ.ย. 2026", description: "ต้องการรายงานสรุปจำนวนงานแยกตามประเภทและสถานะรายเดือน พร้อมปุ่ม export เป็นไฟล์ Excel เพื่อนำไปทำสไลด์รายงานผู้บริหาร" },
  { id: "CR-2026-0039", refNo: "CR-2026-0039", title: "เปลี่ยนสีปุ่มหลักให้ตรงกับ brand guideline ใหม่", type: "CR", priority: "Low", status: "QATest", requester: "สมชาย ใจดี", assignee: "อรอุมา พรเพ็ญ", created: "6 มิ.ย. 2026", due: "16 มิ.ย. 2026", description: "ปรับชุดสีปุ่มและ component หลักให้ตรงกับ brand guideline เวอร์ชันล่าสุดที่ฝ่ายการตลาดส่งมา" },
  { id: "ISS-2026-0115", refNo: "ISS-2026-0115", title: "หน้า dashboard โหลดช้ามากเมื่อข้อมูลเกิน 1,000 รายการ", type: "Issue", priority: "High", status: "CodeReview", requester: "ธนพล วงศ์ไทย", assignee: "กนกวรรณ ศรีสุข", created: "5 มิ.ย. 2026", due: "14 มิ.ย. 2026", description: "หน้า dashboard ใช้เวลาโหลดเกิน 8 วินาทีเมื่อข้อมูลมีจำนวนมาก ควร optimize query และทำ pagination ฝั่ง server" },
  { id: "REQ-2026-0073", refNo: "REQ-2026-0073", title: "รองรับการ login ด้วย SSO ของบริษัท (Azure AD)", type: "Requirement", priority: "High", status: "Deploy", requester: "ปิยะ มั่นคง", assignee: "กนกวรรณ ศรีสุข", created: "28 พ.ค. 2026", due: "12 มิ.ย. 2026", description: "เพิ่มทางเลือกให้ผู้ใช้ login ด้วยบัญชี Azure AD ขององค์กร ลดภาระการจัดการรหัสผ่านและเพิ่มความปลอดภัย" },
  { id: "CR-2026-0036", refNo: "CR-2026-0036", title: "เพิ่มฟิลด์ผู้รับผิดชอบรองในฟอร์มเปิดงาน", type: "CR", priority: "Medium", status: "Approve", requester: "พิมพ์ชนก ดีเลิศ", assignee: "ยังไม่กำหนด", created: "11 มิ.ย. 2026", due: "22 มิ.ย. 2026", description: "เพิ่มฟิลด์ระบุผู้รับผิดชอบรอง (backup assignee) เพื่อให้งานไม่ค้างเมื่อผู้รับผิดชอบหลักลา" },
  { id: "ISS-2026-0110", refNo: "ISS-2026-0110", title: "ไฟล์แนบขนาดใหญ่อัปโหลดไม่สำเร็จ", type: "Issue", priority: "Medium", status: "StartDev", requester: "อรอุมา พรเพ็ญ", assignee: "อรอุมา พรเพ็ญ", created: "8 มิ.ย. 2026", due: "17 มิ.ย. 2026", description: "ไฟล์แนบที่มีขนาดเกิน 10MB อัปโหลดล้มเหลวโดยไม่มีข้อความแจ้งเตือนที่ชัดเจน ต้องปรับ limit และเพิ่ม error message" },
];

// ---------- presentation helpers ----------

export function chip(bg: string, color: string): string {
  return `display:inline-flex;align-items:center;gap:6px;padding:4px 11px;border-radius:20px;font-size:12px;font-weight:600;background:${bg};color:${color};white-space:nowrap;`;
}

export function initials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return (parts[0] ? parts[0][0] : "") + (parts[1] ? parts[1][0] : "");
}
