// ClickUp integration — create a task that mirrors a work item.
// Runs AFTER the DB commit; never blocks or rolls back the work item.
import { prisma } from "@/lib/prisma";
import type { Severity, WorkItem, System } from "@prisma/client";

const CLICKUP_API = "https://api.clickup.com/api/v2";

// ClickUp priority: 1=urgent, 2=high, 3=normal, 4=low
const PRIORITY_MAP: Record<Severity, number> = {
  CRITICAL: 1,
  HIGH: 2,
  MEDIUM: 3,
  LOW: 4,
};

interface ClickUpTaskResponse {
  id: string;
  url: string;
}

export const clickupService = {
  /** Push a work item to its System's Requirement list. Returns task id+url, or null on skip/failure. */
  async createTask(
    item: WorkItem,
    system: System,
  ): Promise<{ id: string; url: string } | null> {
    const token = process.env.CLICKUP_API_TOKEN;
    const listId = system.clickupRequirementListId;

    if (!token || !listId) {
      console.warn(
        `[clickup] skip: missing ${!token ? "CLICKUP_API_TOKEN" : "requirementListId"} for system ${system.code}`,
      );
      return null;
    }

    const body = {
      name: `${item.refNo} ${item.title}`,
      description: item.description,
      priority: PRIORITY_MAP[item.severity],
      due_date: item.dueDate ? item.dueDate.getTime() : undefined,
    };

    try {
      const res = await fetch(`${CLICKUP_API}/list/${listId}/task`, {
        method: "POST",
        headers: { Authorization: token, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        console.error(`[clickup] create task failed (${res.status}) for ${item.refNo}`);
        return null;
      }
      const data = (await res.json()) as ClickUpTaskResponse;
      return { id: data.id, url: data.url };
    } catch (err) {
      // Log + swallow — a retry can be triggered via /clickup-sync.
      console.error(`[clickup] error syncing ${item.refNo}:`, err);
      return null;
    }
  },

  /** Sync a work item by id and persist the returned ClickUp ids. */
  async syncWorkItem(workItemId: string): Promise<{ id: string; url: string } | null> {
    const item = await prisma.workItem.findUnique({
      where: { id: workItemId },
      include: { system: true },
    });
    if (!item) return null;

    const result = await this.createTask(item, item.system);
    if (result) {
      await prisma.workItem.update({
        where: { id: item.id },
        data: { clickupTaskId: result.id, clickupTaskUrl: result.url },
      });
    }
    return result;
  },
};
