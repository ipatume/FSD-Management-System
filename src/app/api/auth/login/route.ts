import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { loginSchema } from "@/lib/validations";
import { authService } from "@/server/services/auth";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const body = loginSchema.parse(await req.json());
    const result = await authService.login(body.email, body.password);
    return ok(result);
  });
}
