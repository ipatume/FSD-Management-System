import { ApprovalDecision, WorkStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { nextStatus } from "@/server/constants";

export const approvalService = {
  /** Work items currently in the APPROVE stage with at least one pending level. */
  async listPending() {
    return prisma.workItem.findMany({
      where: {
        deletedAt: null,
        status: WorkStatus.APPROVE,
        approvalSteps: { some: { decision: ApprovalDecision.PENDING } },
      },
      include: {
        system: true,
        requester: true,
        approvalSteps: { orderBy: { level: "asc" } },
      },
      orderBy: { createdAt: "asc" },
    });
  },

  async approve(workItemId: string, approverId: string, signature: string) {
    const item = await prisma.workItem.findFirst({
      where: { id: workItemId, deletedAt: null },
      include: { approvalSteps: { orderBy: { level: "asc" } } },
    });
    if (!item) throw new NotFoundError("Work item not found");
    if (item.status !== WorkStatus.APPROVE) {
      throw new ConflictError("Work item is not awaiting approval");
    }

    const step = item.approvalSteps.find((s) => s.decision === ApprovalDecision.PENDING);
    if (!step) throw new ConflictError("No pending approval level");

    return prisma.$transaction(async (tx) => {
      await tx.approvalStep.update({
        where: { id: step.id },
        data: {
          decision: ApprovalDecision.APPROVED,
          approverId,
          signature,
          decidedAt: new Date(),
        },
      });

      const remaining = item.approvalSteps.filter(
        (s) => s.id !== step.id && s.decision === ApprovalDecision.PENDING,
      );

      // All levels approved → advance to the next workflow step.
      if (remaining.length === 0) {
        const target = nextStatus(WorkStatus.APPROVE) ?? WorkStatus.START_DEV;
        await tx.workItem.update({ where: { id: workItemId }, data: { status: target } });
        await tx.statusLog.create({
          data: {
            workItemId,
            fromStatus: WorkStatus.APPROVE,
            toStatus: target,
            actorId: approverId,
            signature,
            note: "All approval levels passed",
          },
        });
      }

      return { workItemId, level: step.level, completed: remaining.length === 0 };
    });
  },

  async reject(workItemId: string, approverId: string, reason: string) {
    const item = await prisma.workItem.findFirst({
      where: { id: workItemId, deletedAt: null },
      include: { approvalSteps: { orderBy: { level: "asc" } } },
    });
    if (!item) throw new NotFoundError("Work item not found");
    if (item.status !== WorkStatus.APPROVE) {
      throw new ConflictError("Work item is not awaiting approval");
    }

    const step = item.approvalSteps.find((s) => s.decision === ApprovalDecision.PENDING);
    if (!step) throw new ConflictError("No pending approval level");

    return prisma.$transaction(async (tx) => {
      await tx.approvalStep.update({
        where: { id: step.id },
        data: {
          decision: ApprovalDecision.REJECTED,
          approverId,
          reason,
          decidedAt: new Date(),
        },
      });
      // Return the item to REQUEST so the requester can revise.
      await tx.workItem.update({
        where: { id: workItemId },
        data: { status: WorkStatus.REQUEST },
      });
      await tx.statusLog.create({
        data: {
          workItemId,
          fromStatus: WorkStatus.APPROVE,
          toStatus: WorkStatus.REQUEST,
          actorId: approverId,
          note: `Rejected at level ${step.level}: ${reason}`,
        },
      });
      return { workItemId, level: step.level, rejected: true };
    });
  },
};
