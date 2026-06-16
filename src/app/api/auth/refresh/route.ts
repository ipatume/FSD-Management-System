import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { refreshSchema } from "@/lib/validations";
import { authService } from "@/server/services/auth";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const body = refreshSchema.parse(await req.json());
    const result = await authService.refresh(body.refreshToken);
    return ok(result);
  });
}
