import { Prisma, WorkItemType, WorkStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export interface ReportFilter {
  type?: WorkItemType;
  from?: Date;
  to?: Date;
}

export const reportService = {
  async summary(filter: ReportFilter) {
    const where: Prisma.WorkItemWhereInput = {
      deletedAt: null,
      ...(filter.type ? { type: filter.type } : {}),
      ...(filter.from || filter.to
        ? { createdAt: { ...(filter.from ? { gte: filter.from } : {}), ...(filter.to ? { lte: filter.to } : {}) } }
        : {}),
    };

    const grouped = await prisma.workItem.groupBy({
      by: ["type", "status"],
      where,
      _count: { _all: true },
    });

    const total = grouped.reduce((sum, g) => sum + g._count._all, 0);

    // Build per-type breakdown.
    const byType: Record<string, Record<string, number>> = {};
    for (const g of grouped) {
      byType[g.type] ??= {};
      byType[g.type][g.status] = g._count._all;
    }

    const rows = (Object.values(WorkItemType) as WorkItemType[]).map((type) => {
      const counts = byType[type] ?? {};
      const open = Object.values(counts).reduce((a, b) => a + b, 0);
      const deploy = counts[WorkStatus.DEPLOY] ?? 0;
      const pending = counts[WorkStatus.APPROVE] ?? 0;
      const dev =
        (counts[WorkStatus.START_DEV] ?? 0) +
        (counts[WorkStatus.QA_TEST] ?? 0) +
        (counts[WorkStatus.CODE_REVIEW] ?? 0);
      return { type, open, dev, pending, deploy };
    });

    return { total, rows };
  },

  /** Daily opened/closed counts for the dashboard (last `days` days up to `date`). */
  async dashboardSummary(date: Date, days = 7) {
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);
    const start = new Date(end);
    start.setDate(start.getDate() - (days - 1));
    start.setHours(0, 0, 0, 0);

    const [opened, deployed, pending, statusGroups] = await Promise.all([
      prisma.workItem.findMany({
        where: { deletedAt: null, createdAt: { gte: start, lte: end } },
        select: { createdAt: true },
      }),
      prisma.workItem.count({ where: { deletedAt: null, status: WorkStatus.DEPLOY } }),
      prisma.workItem.count({ where: { deletedAt: null, status: WorkStatus.APPROVE } }),
      prisma.workItem.groupBy({
        by: ["type"],
        where: { deletedAt: null },
        _count: { _all: true },
      }),
    ]);

    const daily: { date: string; opened: number }[] = [];
    for (let i = 0; i < days; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = d.toISOString().slice(0, 10);
      daily.push({
        date: key,
        opened: opened.filter((o) => o.createdAt.toISOString().slice(0, 10) === key).length,
      });
    }

    return {
      totalOpen: opened.length,
      deployed,
      pending,
      byType: statusGroups.map((g) => ({ type: g.type, count: g._count._all })),
      daily,
    };
  },
};
