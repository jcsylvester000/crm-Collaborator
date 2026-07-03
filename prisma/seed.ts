// Prisma seed for when Neon Postgres is connected ("later").
//
// Run with: npm run db:seed
// This mirrors src/lib/data/seed.ts so the database starts with the same
// demo dataset the in-memory MVP uses. Wire this up after `prisma migrate`.
//
// NOTE: kept dependency-light and excluded from the app tsconfig. It is only
// executed via tsx against a live database with @prisma/client generated.

import { PrismaClient } from "@prisma/client";
import {
  seedActivities,
  seedCompanies,
  seedCredentials,
  seedMembers,
  seedNotes,
  seedOpportunities,
  seedPeople,
  seedTasks,
} from "../src/lib/data/seed";

const prisma = new PrismaClient();

const roleMap = {
  admin: "ADMIN",
  member: "MEMBER",
  viewer: "VIEWER",
} as const;

const stageMap = {
  new: "NEW",
  screening: "SCREENING",
  meeting: "MEETING",
  proposal: "PROPOSAL",
  customer: "CUSTOMER",
  lost: "LOST",
} as const;

const statusMap = {
  todo: "TODO",
  in_progress: "IN_PROGRESS",
  done: "DONE",
} as const;

const activityMap = {
  note: "NOTE",
  task: "TASK",
  field_update: "FIELD_UPDATE",
  record_created: "RECORD_CREATED",
} as const;

const targetMap = {
  person: "PERSON",
  company: "COMPANY",
  opportunity: "OPPORTUNITY",
} as const;

async function main() {
  for (const m of seedMembers) {
    const passwordHash =
      seedCredentials.find((c) => c.memberId === m.id)?.passwordHash ?? null;
    await prisma.workspaceMember.upsert({
      where: { id: m.id },
      update: {},
      create: {
        id: m.id,
        name: m.name,
        email: m.email,
        role: roleMap[m.role],
        passwordHash,
        avatarUrl: m.avatarUrl || null,
      },
    });
  }

  for (const c of seedCompanies) {
    await prisma.company.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id,
        name: c.name,
        domainName: c.domainName ?? null,
        address: c.address ?? null,
        employees: c.employees ?? null,
        annualRevenue: c.annualRevenue ?? null,
        linkedinUrl: c.linkedinUrl ?? null,
      },
    });
  }

  for (const p of seedPeople) {
    await prisma.person.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        firstName: p.firstName,
        lastName: p.lastName,
        email: p.email ?? null,
        phone: p.phone ?? null,
        jobTitle: p.jobTitle ?? null,
        city: p.city ?? null,
        companyId: p.companyId ?? null,
      },
    });
  }

  for (const o of seedOpportunities) {
    await prisma.opportunity.upsert({
      where: { id: o.id },
      update: {},
      create: {
        id: o.id,
        name: o.name,
        amount: o.amount ?? null,
        stage: stageMap[o.stage],
        closeDate: o.closeDate ? new Date(o.closeDate) : null,
        companyId: o.companyId ?? null,
        pointOfContactId: o.pointOfContactId ?? null,
        ownerId: o.ownerId ?? null,
      },
    });
  }

  for (const n of seedNotes) {
    await prisma.note.upsert({
      where: { id: n.id },
      update: {},
      create: {
        id: n.id,
        title: n.title,
        body: n.body ?? null,
        authorId: n.authorId ?? null,
        targets: {
          create: n.targets.map((t) => ({
            targetType: targetMap[t.targetType],
            targetId: t.targetId,
          })),
        },
      },
    });
  }

  for (const t of seedTasks) {
    await prisma.task.upsert({
      where: { id: t.id },
      update: {},
      create: {
        id: t.id,
        title: t.title,
        body: t.body ?? null,
        status: statusMap[t.status],
        dueDate: t.dueDate ? new Date(t.dueDate) : null,
        assigneeId: t.assigneeId ?? null,
        targets: {
          create: t.targets.map((target) => ({
            targetType: targetMap[target.targetType],
            targetId: target.targetId,
          })),
        },
      },
    });
  }

  for (const a of seedActivities) {
    await prisma.timelineActivity.upsert({
      where: { id: a.id },
      update: {},
      create: {
        id: a.id,
        type: activityMap[a.type],
        summary: a.summary,
        targetType: targetMap[a.targetType],
        targetId: a.targetId,
        actorName: a.actorName ?? null,
      },
    });
  }

  console.log("Seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
