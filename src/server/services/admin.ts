import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { ConflictError, NotFoundError } from "@/lib/errors";
import { Prisma } from "@prisma/client";

export const userService = {
  async list() {
    return prisma.user.findMany({
      where: { deletedAt: null },
      include: { roles: { include: { role: true } } },
      orderBy: { createdAt: "asc" },
    });
  },

  async create(input: { email: string; name: string; password: string; roleIds: string[] }) {
    const exists = await prisma.user.findUnique({ where: { email: input.email } });
    if (exists) throw new ConflictError("Email already in use");
    return prisma.user.create({
      data: {
        email: input.email,
        name: input.name,
        passwordHash: await hashPassword(input.password),
        roles: { create: input.roleIds.map((roleId) => ({ roleId })) },
      },
    });
  },

  async update(
    id: string,
    input: { name?: string; isActive?: boolean; roleIds?: string[] },
  ) {
    const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) throw new NotFoundError("User not found");
    return prisma.$transaction(async (tx) => {
      if (input.roleIds) {
        await tx.userRole.deleteMany({ where: { userId: id } });
        await tx.userRole.createMany({
          data: input.roleIds.map((roleId) => ({ userId: id, roleId })),
        });
      }
      return tx.user.update({
        where: { id },
        data: {
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
      });
    });
  },

  async softDelete(id: string) {
    const user = await prisma.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) throw new NotFoundError("User not found");
    return prisma.user.update({ where: { id }, data: { deletedAt: new Date(), isActive: false } });
  },
};

export const roleService = {
  async list() {
    return prisma.role.findMany({
      include: { permissions: { include: { permission: true } }, users: true },
      orderBy: { name: "asc" },
    });
  },

  async create(input: { name: string; description?: string; permissionIds: string[] }) {
    return prisma.role.create({
      data: {
        name: input.name,
        description: input.description,
        permissions: { create: input.permissionIds.map((permissionId) => ({ permissionId })) },
      },
    });
  },
};

export const systemService = {
  async list(activeOnly = false) {
    return prisma.system.findMany({
      where: activeOnly ? { isActive: true } : {},
      orderBy: { name: "asc" },
    });
  },

  async create(input: Prisma.SystemCreateInput) {
    const exists = await prisma.system.findFirst({
      where: { OR: [{ name: input.name }, { code: input.code }] },
    });
    if (exists) throw new ConflictError("System name or code already exists");
    return prisma.system.create({ data: input });
  },

  async update(id: string, input: Prisma.SystemUpdateInput) {
    const system = await prisma.system.findUnique({ where: { id } });
    if (!system) throw new NotFoundError("System not found");
    return prisma.system.update({ where: { id }, data: input });
  },

  async remove(id: string) {
    const system = await prisma.system.findUnique({ where: { id } });
    if (!system) throw new NotFoundError("System not found");
    return prisma.system.update({ where: { id }, data: { isActive: false } });
  },
};
