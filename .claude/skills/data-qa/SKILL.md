---
name: data-qa
description: Check data integrity / anomalies in work items, approvals, and status logs — duplicate/empty reference numbers, skipped status steps, missing signatures, incomplete approval levels, gaps in logs, orphaned references. Use to verify data integrity or find anomalies. Read-only.
---

# Data QA

Read-only data integrity / anomaly check for the FSD Management System.
Context: [CLAUDE.md](../../../CLAUDE.md) · [ARCHITECTURE.md](../../../ARCHITECTURE.md). Companion sub-agent: `data-qa`.

## Validation checklist

### Work Item
- `refNo` is **empty** or **duplicated** (must be unique).
- `type` not in the enum (CHANGE_REQUEST / ISSUE / NEW_REQUIREMENT).
- Soft-deleted items that still have active references.
- `systemId` missing, or its System's ClickUp mapping (`clickupRequirementListId`) is unset while a ClickUp sync is expected.

### Status Workflow
- Status **skips a step** (e.g. Request → CodeReview without StartDev/QATest).
- A completed step **missing a signature** or **missing an actor**.
- `StatusLog` gaps (timestamps out of order / fromStatus ≠ previous toStatus).

### Approval
- Items at `Approve` that have **not passed all required levels** for their type.
- Approver lacking the correct role/permission.
- Rejected items with no log of the status rollback.

### Referential Integrity
- Orphaned foreign keys (attachments/logs whose workItem was deleted).
- actor/createdBy pointing to a non-existent user.

### Password Reset Tokens
- `PasswordResetToken` rows with `usedAt IS NULL` AND `expiresAt < NOW()` — expired tokens not cleaned up (🔵 Info).
- Token linked to a deleted/non-existent user.

## How to check
- Query via Prisma / Bash (read-only) and compare against the rules above.
- If there is no real data yet, check `prisma/schema.prisma` constraints for coverage.

## Output
Group by severity: 🔴 Critical / 🟡 Warning / 🔵 Info.
Each item: `problem type | related record (refNo/id) | description | recommended fix`. End with a per-severity count.

## Cautions
- **Never modify data** — inspect and report only.
- Clearly note any possible false positives.
