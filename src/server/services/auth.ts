import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { UnauthorizedError, ValidationError } from "@/lib/errors";
import { emailService } from "@/server/services/email";

async function buildClaims(userId: string) {
  const user = await prisma.user.findFirst({
    where: { id: userId, isActive: true, deletedAt: null },
    include: {
      roles: {
        include: {
          role: { include: { permissions: { include: { permission: true } } } },
        },
      },
    },
  });
  if (!user) throw new UnauthorizedError("User not found or inactive");

  const roles = user.roles.map((ur) => ur.role.name);
  const perms = Array.from(
    new Set(
      user.roles.flatMap((ur) => ur.role.permissions.map((rp) => rp.permission.key)),
    ),
  );
  return { user, roles, perms };
}

export const authService = {
  async login(email: string, password: string) {
    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
    });
    if (!user || !user.isActive) throw new UnauthorizedError("Invalid credentials");

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Invalid credentials");

    const { roles, perms } = await buildClaims(user.id);
    const accessToken = await signAccessToken({ sub: user.id, email: user.email, roles, perms });
    const refreshToken = await signRefreshToken(user.id);

    return {
      accessToken,
      refreshToken,
      user: { id: user.id, email: user.email, name: user.name, roles, perms },
    };
  },

  async refresh(refreshToken: string) {
    let payload;
    try {
      payload = await verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError("Invalid refresh token");
    }
    const userId = payload.sub;
    if (!userId) throw new UnauthorizedError("Invalid refresh token");

    const { user, roles, perms } = await buildClaims(userId);
    const accessToken = await signAccessToken({ sub: user.id, email: user.email, roles, perms });
    return { accessToken };
  },

  async forgotPassword(email: string) {
    const user = await prisma.user.findFirst({ where: { email, deletedAt: null } });
    // Always succeed — never reveal whether the email exists.
    if (!user || !user.isActive) return;

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await prisma.passwordResetToken.create({
      data: { userId: user.id, token, expiresAt },
    });

    await emailService.sendPasswordReset(user.email, token);
  },

  async resetPassword(token: string, newPassword: string) {
    const record = await prisma.passwordResetToken.findUnique({ where: { token } });
    if (!record || record.usedAt || record.expiresAt < new Date()) {
      throw new ValidationError("Invalid or expired reset token");
    }

    const passwordHash = await hashPassword(newPassword);

    await prisma.$transaction([
      prisma.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      }),
      prisma.passwordResetToken.update({
        where: { id: record.id },
        data: { usedAt: new Date() },
      }),
    ]);
  },
};
