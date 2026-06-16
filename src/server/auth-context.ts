// Resolve the authenticated user from request headers (set by middleware) and
// enforce permissions at the service/route layer.
import { headers } from "next/headers";
import { ForbiddenError, UnauthorizedError } from "@/lib/errors";

export interface CurrentUser {
  id: string;
  email: string;
  roles: string[];
  perms: string[];
}

// Middleware forwards the verified identity via x-auth-* headers.
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const h = await headers();
  const id = h.get("x-auth-user-id");
  const email = h.get("x-auth-email");
  if (!id || !email) return null;
  return {
    id,
    email,
    roles: (h.get("x-auth-roles") || "").split(",").filter(Boolean),
    perms: (h.get("x-auth-perms") || "").split(",").filter(Boolean),
  };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}

export async function requirePermission(perm: string): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.perms.includes(perm)) {
    throw new ForbiddenError(`Missing permission: ${perm}`);
  }
  return user;
}
