import { Prisma, WorkItemType, WorkStatus, type Severity } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { clickupService } from "@/server/services/clickup";

export interface CreateWorkItemInput {
  refNo: string;
  type: WorkItemType;
  title: string;
  description: string;
  systemId: string;
  severity: Severity;
  assigneeId?: string;
  dueDate?: Date;
}

export interface ListWorkItemsInput {
  q?: string;
  type?: WorkItemType;
  status?: WorkStatus;
  systemId?: string;
  page: number;
  pageSize: number;
}

export const workItemService = {
  async list(input: ListWorkItemsInput) {
    const where: Prisma.WorkItemWhereInput = {
      deletedAt: null,
      ...(input.type ? { type: input.type } : {}),
      ...(input.status ? { status: input.status } : {}),
      ...(input.systemId ? { systemId: input.systemId } : {}),
      ...(input.q
        ? {
            OR: [
              { title: { contains: input.q } },
              { refNo: { contains: input.q } },
              { description: { contains: input.q } },
            ],
          }
        : {}),
    };
    const [total, items] = await Promise.all([
      prisma.workItem.count({ where }),
      prisma.workItem.findMany({
        where,
        include: { system: true, requester: true, assignee: true },
        orderBy: { createdAt: "desc" },
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize,
      }),
    ]);
    return { total, page: input.page, pageSize: input.pageSize, items };
  },

  async getById(id: string) {
    const item = await prisma.workItem.findFirst({
      where: { id, deletedAt: null },
      include: {
        system: true,
        requester: true,
        assignee: true,
        attachments: true,
        approvalSteps: { include: { approver: true }, orderBy: { level: "asc" } },
        statusLogs: { include: { actor: true }, orderBy: { createdAt: "asc" } },
      },
    });
    if (!item) throw new NotFoundError("Work item not found");
    return item;
  },

  async create(input: CreateWorkItemInput, requesterId: string) {
    const system = await prisma.system.findUnique({ where: { id: input.systemId } });
    if (!system) throw new NotFoundError("System not found");

    // Build approval steps from the configured flow for this type.
    const flows = await prisma.approvalFlow.findMany({
      where: { type: input.type },
      orderBy: { level: "asc" },
    });

    let item;
    try {
      item = await prisma.workItem.create({
        data: {
          refNo: input.refNo,
          type: input.type,
          title: input.title,
          description: input.description,
          severity: input.severity,
          systemId: input.systemId,
          requesterId,
          assigneeId: input.assigneeId,
          dueDate: input.dueDate,
          status: WorkStatus.REQUEST,
          approvalSteps: {
            create: flows.map((f) => ({ level: f.level })),
          },
          statusLogs: {
            create: { toStatus: WorkStatus.REQUEST, actorId: requesterId, note: "Work item opened" },
          },
        },
        include: { system: true },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
        throw new ConflictError("Reference number already exists");
      }
      throw err;
    }

    // ClickUp sync runs after commit and never blocks the response.
    void clickupService.syncWorkItem(item.id);

    return item;
  },

  async update(id: string, data: Prisma.WorkItemUpdateInput) {
    await this.getById(id);
    return prisma.workItem.update({ where: { id }, data });
  },

  async softDelete(id: string) {
    await this.getById(id);
    return prisma.workItem.update({ where: { id }, data: { deletedAt: new Date() } });
  },

  async addAttachment(
    workItemId: string,
    file: { fileName: string; fileUrl: string; mimeType: string; sizeBytes: number },
  ) {
    await this.getById(workItemId);
    return prisma.attachment.create({ data: { workItemId, ...file } });
  },
};
