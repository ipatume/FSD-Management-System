import { WorkStatus, WorkItemType } from "@prisma/client";

// Permission keys (mirrored in the seed + RBAC checks)
export const PERMISSIONS = {
  WORK_ITEM_VIEW: "work_item.view",
  WORK_ITEM_CREATE: "work_item.create",
  WORK_ITEM_UPDATE: "work_item.update",
  WORK_ITEM_DELETE: "work_item.delete",
  WORK_ITEM_TRANSITION: "work_item.transition",
  APPROVAL_VIEW: "approval.view",
  APPROVAL_DECIDE: "approval.decide",
  REPORT_VIEW: "report.view",
  ADMIN_MANAGE: "admin.manage",
} as const;

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

// Ordered status workflow
export const STATUS_ORDER: WorkStatus[] = [
  WorkStatus.REQUEST,
  WorkStatus.APPROVE,
  WorkStatus.START_DEV,
  WorkStatus.QA_TEST,
  WorkStatus.CODE_REVIEW,
  WorkStatus.DEPLOY,
];

export function nextStatus(current: WorkStatus): WorkStatus | null {
  const i = STATUS_ORDER.indexOf(current);
  return i >= 0 && i < STATUS_ORDER.length - 1 ? STATUS_ORDER[i + 1] : null;
}

// refNo prefix per type
export const TYPE_PREFIX: Record<WorkItemType, string> = {
  CHANGE_REQUEST: "CR",
  ISSUE: "ISS",
  NEW_REQUIREMENT: "REQ",
};
