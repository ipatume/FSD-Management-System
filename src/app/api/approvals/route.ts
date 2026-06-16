import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { approvalService } from "@/server/services/approval";

export async function GET() {
  return handle(async () => {
    await requirePermission(PERMISSIONS.APPROVAL_VIEW);
    return ok(await approvalService.listPending());
  });
}
