import { WorkStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { nextStatus } from "@/server/constants";

export interface TransitionInput {
  signature: string;
  note?: string;
  attachment?: { fileName: string; fileUrl: string; mimeType: string; sizeBytes: number };
}

export const workflowService = {
  /** Advance a work item to the next workflow step, with signature + log + optional doc. */
  async transition(workItemId: string, actorId: string, input: TransitionInput) {
    const item = await prisma.workItem.findFirst({
      where: { id: workItemId, deletedAt: null },
    });
    if (!item) throw new NotFoundError("Work item not found");

    const target = nextStatus(item.status);
    if (!target) throw new ConflictError("Work item is already at the final step");

    return prisma.$transaction(async (tx) => {
      const updated = await tx.workItem.update({
        where: { id: workItemId },
        data: { status: target },
      });

      await tx.statusLog.create({
        data: {
          workItemId,
          fromStatus: item.status,
          toStatus: target,
          actorId,
          signature: input.signature,
          note: input.note,
        },
      });

      if (input.attachment) {
        await tx.attachment.create({
          data: { workItemId, stepStatus: target, ...input.attachment },
        });
      }

      return updated;
    });
  },
};
