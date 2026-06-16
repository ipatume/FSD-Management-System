import { type NextRequest } from "next/server";
import { handle, ok } from "@/lib/api";
import { forgotPasswordSchema } from "@/lib/validations";
import { authService } from "@/server/services/auth";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const body = forgotPasswordSchema.parse(await req.json());
    // Always succeeds — never reveals whether the email is registered.
    await authService.forgotPassword(body.email);
    return ok({ message: "If that email exists, a reset link has been sent." });
  });
}
