import { PrismaClient, WorkItemType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const PERMISSIONS = [
  "work_item.view",
  "work_item.create",
  "work_item.update",
  "work_item.delete",
  "work_item.transition",
  "approval.view",
  "approval.decide",
  "report.view",
  "admin.manage",
];

const ROLES: Record<string, { description: string; perms: string[] }> = {
  Admin: { description: "Full system access", perms: PERMISSIONS },
  "Project Manager": {
    description: "Approve and manage work",
    perms: [
      "work_item.view",
      "work_item.create",
      "work_item.update",
      "work_item.transition",
      "approval.view",
      "approval.decide",
      "report.view",
    ],
  },
  Developer: {
    description: "Develop and progress work",
    perms: ["work_item.view", "work_item.create", "work_item.update", "work_item.transition"],
  },
  Viewer: { description: "Read-only", perms: ["work_item.view", "report.view"] },
};

// Systems = ClickUp Spaces (from the workspace). Space/List IDs to be filled in admin.
const SYSTEMS = [
  "EasyCash",
  "GINKA",
  "LineOA",
  "BeWallet",
  "KIOSK",
  "CounterService",
  "Compliance",
  "Consent",
  "UX/UI",
  "EKYC",
];

function codeFor(name: string): string {
  return name.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(0, 12);
}

async function main() {
  // Permissions
  await Promise.all(
    PERMISSIONS.map((key) =>
      prisma.permission.upsert({ where: { key }, update: {}, create: { key } }),
    ),
  );
  const perms = await prisma.permission.findMany();
  const permByKey = new Map(perms.map((p) => [p.key, p.id]));

  // Roles + role permissions
  const roleByName = new Map<string, string>();
  for (const [name, def] of Object.entries(ROLES)) {
    const role = await prisma.role.upsert({
      where: { name },
      update: { description: def.description },
      create: { name, description: def.description },
    });
    roleByName.set(name, role.id);
    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: def.perms
        .map((key) => permByKey.get(key))
        .filter((id): id is string => Boolean(id))
        .map((permissionId) => ({ roleId: role.id, permissionId })),
    });
  }

  // Admin user
  const adminEmail = "somchai@company.co.th";
  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      email: adminEmail,
      name: "สมชาย ใจดี",
      passwordHash: await bcrypt.hash("demo1234", 10),
    },
  });
  const adminRoleId = roleByName.get("Admin")!;
  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: admin.id, roleId: adminRoleId } },
    update: {},
    create: { userId: admin.id, roleId: adminRoleId },
  });

  // Systems (ClickUp Spaces)
  for (const name of SYSTEMS) {
    await prisma.system.upsert({
      where: { name },
      update: {},
      create: { name, code: codeFor(name) },
    });
  }

  // Approval flows by type
  const pmRoleId = roleByName.get("Project Manager")!;
  const adminFlowRoleId = roleByName.get("Admin")!;
  const flows: { type: WorkItemType; level: number; approverRoleId: string }[] = [
    { type: WorkItemType.CHANGE_REQUEST, level: 1, approverRoleId: pmRoleId },
    { type: WorkItemType.CHANGE_REQUEST, level: 2, approverRoleId: adminFlowRoleId },
    { type: WorkItemType.ISSUE, level: 1, approverRoleId: pmRoleId },
    { type: WorkItemType.NEW_REQUIREMENT, level: 1, approverRoleId: pmRoleId },
    { type: WorkItemType.NEW_REQUIREMENT, level: 2, approverRoleId: adminFlowRoleId },
  ];
  for (const f of flows) {
    await prisma.approvalFlow.upsert({
      where: { type_level: { type: f.type, level: f.level } },
      update: { approverRoleId: f.approverRoleId },
      create: f,
    });
  }

  console.log("Seed complete: permissions, roles, admin user, systems, approval flows.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
