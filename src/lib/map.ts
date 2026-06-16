// Map API (Prisma) shapes → the view model the presentational components expect.
import {
  STATUSES,
  chip,
  initials,
  priorityMeta,
  statusMeta,
  typeMeta,
  type ItemType,
  type Priority,
  type Status,
} from "@/lib/data";

export type ApiType = "CHANGE_REQUEST" | "ISSUE" | "NEW_REQUIREMENT";
export type ApiSeverity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
export type ApiStatus =
  | "REQUEST"
  | "APPROVE"
  | "START_DEV"
  | "QA_TEST"
  | "CODE_REVIEW"
  | "DEPLOY";

export interface ApiUserRef {
  id: string;
  name: string;
  email?: string;
}

export interface ApiSystem {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  clickupSpaceId: string | null;
  clickupRequirementListId: string | null;
}

export interface ApiAttachment {
  id: string;
  fileName: string;
  fileUrl: string;
  mimeType: string;
  sizeBytes: number;
  stepStatus: ApiStatus | null;
  createdAt: string;
}

export interface ApiStatusLog {
  id: string;
  fromStatus: ApiStatus | null;
  toStatus: ApiStatus;
  actorId: string;
  signature: string | null;
  note: string | null;
  createdAt: string;
  actor?: ApiUserRef;
}

export interface ApiApprovalStep {
  id: string;
  level: number;
  decision: "PENDING" | "APPROVED" | "REJECTED";
  approverId: string | null;
  signature: string | null;
  reason: string | null;
}

export interface ApiWorkItem {
  id: string;
  refNo: string;
  type: ApiType;
  title: string;
  description: string;
  severity: ApiSeverity;
  status: ApiStatus;
  dueDate: string | null;
  createdAt: string;
  systemId: string;
  system?: ApiSystem | null;
  requester?: ApiUserRef | null;
  assignee?: ApiUserRef | null;
  attachments?: ApiAttachment[];
  statusLogs?: ApiStatusLog[];
  approvalSteps?: ApiApprovalStep[];
}

const TYPE_VIEW: Record<ApiType, ItemType> = {
  CHANGE_REQUEST: "CR",
  ISSUE: "Issue",
  NEW_REQUIREMENT: "Requirement",
};

const SEVERITY_VIEW: Record<ApiSeverity, Priority> = {
  CRITICAL: "Critical",
  HIGH: "High",
  MEDIUM: "Medium",
  LOW: "Low",
};

export const STATUS_VIEW: Record<ApiStatus, Status> = {
  REQUEST: "Request",
  APPROVE: "Approve",
  START_DEV: "StartDev",
  QA_TEST: "QATest",
  CODE_REVIEW: "CodeReview",
  DEPLOY: "Deploy",
};

export function fmtDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export interface MappedItem {
  id: string;
  refNo: string;
  title: string;
  description: string;
  type: ItemType;
  priority: Priority;
  status: Status;
  requester: string;
  assignee: string;
  created: string;
  due: string;
  statusLabel: string;
  statusStyle: string;
  priorityLabel: string;
  priorityStyle: string;
  typeLabel: string;
  typeAbbrLabel: string;
  typeBadgeStyle: string;
  typeDotStyle: string;
  assigneeInitial: string;
  progressLabel: string;
  progressStyle: string;
}

export function mapApiItem(it: ApiWorkItem): MappedItem {
  const type = TYPE_VIEW[it.type];
  const priority = SEVERITY_VIEW[it.severity];
  const status = STATUS_VIEW[it.status];
  const sm = statusMeta[status];
  const pm = priorityMeta[priority];
  const tm = typeMeta[type];
  const step = STATUSES.indexOf(status);
  const pct = Math.round(((step + 1) / 6) * 100);
  const assignee = it.assignee?.name ?? "ยังไม่กำหนด";
  return {
    id: it.id,
    refNo: it.refNo,
    title: it.title,
    description: it.description,
    type,
    priority,
    status,
    requester: it.requester?.name ?? "—",
    assignee,
    created: fmtDate(it.createdAt),
    due: fmtDate(it.dueDate),
    statusLabel: sm.label,
    statusStyle: chip(sm.bg, sm.color),
    priorityLabel: pm.label,
    priorityStyle: chip(pm.bg, pm.color),
    typeLabel: tm.label,
    typeAbbrLabel: tm.label,
    typeBadgeStyle: chip("#F1F2F4", "#44444A"),
    typeDotStyle: `background:${tm.dot};`,
    assigneeInitial: initials(assignee),
    progressLabel: `ขั้นที่ ${step + 1}/6`,
    progressStyle: `display:block;height:100%;border-radius:6px;width:${pct}%;background:linear-gradient(90deg,#FB923C,#F97316);`,
  };
}
