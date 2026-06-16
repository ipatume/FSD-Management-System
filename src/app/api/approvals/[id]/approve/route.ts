import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { requirePermission } from "@/server/auth-context";
import { PERMISSIONS } from "@/server/constants";
import { approveSchema } from "@/lib/validations";
import { approvalService } from "@/server/services/approval";

type Params = { params: Promise<{ id: string }> };

export async function POST(req: NextRequest, { params }: Params) {
  return handle(async () => {
    const user = await requirePermission(PERMISSIONS.APPROVAL_DECIDE);
    const { id } = await params;
    const body = approveSchema.parse(await req.json());
    return ok(await approvalService.approve(id, user.id, body.signature));
  });
}
