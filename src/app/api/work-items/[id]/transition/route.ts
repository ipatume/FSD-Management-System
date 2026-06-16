import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { transitionSchema } from "@/lib/validations";
import { workflowService } from "@/server/services/workflow";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return handle(async () => {
    const user = await requirePermission(PERMISSIONS.WORK_ITEM_TRANSITION);
    const { id } = await params;
    const body = transitionSchema.parse(await req.json());
    return ok(await workflowService.transition(id, user.id, body));
  });
}
