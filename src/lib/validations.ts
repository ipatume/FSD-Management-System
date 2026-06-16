import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const workItemType = z.enum(["CHANGE_REQUEST", "ISSUE", "NEW_REQUIREMENT"]);
const severity = z.enum(["CRITICAL", "HIGH", "MEDIUM", "LOW"]);
const workStatus = z.enum([
  "REQUEST",
  "APPROVE",
  "START_DEV",
  "QA_TEST",
  "CODE_REVIEW",
  "DEPLOY",
]);

export const createWorkItemSchema = z.object({
  refNo: z.string().min(1).max(100),
  type: workItemType,
  title: z.string().min(1).max(255),
  description: z.string().min(1),
  systemId: z.string().min(1),
  severity: severity.default("MEDIUM"),
  assigneeId: z.string().optional(),
  dueDate: z.coerce.date().optional(),
});

export const updateWorkItemSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().min(1).optional(),
  severity: severity.optional(),
  assigneeId: z.string().nullable().optional(),
  dueDate: z.coerce.date().nullable().optional(),
});

export const listWorkItemsQuerySchema = z.object({
  q: z.string().optional(),
  type: workItemType.optional(),
  status: workStatus.optional(),
  systemId: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const transitionSchema = z.object({
  signature: z.string().min(1),
  note: z.string().optional(),
  attachment: z
    .object({
      fileName: z.string(),
      fileUrl: z.string(),
      mimeType: z.string(),
      sizeBytes: z.number().int().nonnegative(),
    })
    .optional(),
});

export const approveSchema = z.object({
  signature: z.string().min(1),
});

export const rejectSchema = z.object({
  reason: z.string().min(1),
});

export const reportQuerySchema = z.object({
  type: workItemType.optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

// admin
export const createUserSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1),
  password: z.string().min(8),
  roleIds: z.array(z.string()).default([]),
});

export const updateUserSchema = z.object({
  name: z.string().min(1).optional(),
  isActive: z.boolean().optional(),
  roleIds: z.array(z.string()).optional(),
});

export const createRoleSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  permissionIds: z.array(z.string()).default([]),
});

export const createSystemSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1).max(20),
  clickupSpaceId: z.string().optional(),
  clickupRequirementListId: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const updateSystemSchema = createSystemSchema.partial();
