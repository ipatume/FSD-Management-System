import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { clickupService } from "@/server/services/clickup";

type Params = { params: Promise<{ id: string }> };

// Manually (re)push a work item to ClickUp.
export async function POST(_req: NextRequest, { params }: Params) {
  return handle(async () => {
    await requirePermission(PERMISSIONS.WORK_ITEM_UPDATE);
    const { id } = await params;
    const result = await clickupService.syncWorkItem(id);
    return ok({ synced: result !== null, task: result });
  });
}
