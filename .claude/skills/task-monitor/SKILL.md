---
name: task-monitor
description: Track work items that are not yet closed (status stuck at Request/Approve/StartDev/QATest/CodeReview), find items stalled too long / past SLA / with no activity, and summarize them in a report. Use when the user wants to check outstanding work, work status, or progress reports. Read-only.
---

# Task Monitor

Read-only check of work item status for the FSD Management System.
Context: [CLAUDE.md](../../../CLAUDE.md) · [ARCHITECTURE.md](../../../ARCHITECTURE.md). Companion sub-agent: `task-monitor`.

## Steps
1. Find work items **not yet closed** — any status that has not reached `Deploy` (Request, Approve, StartDev, QATest, CodeReview).
2. Detect items that are **stalled / inactive** using the latest `StatusLog` timestamp.
3. Break down by: work item type (CR / Issue / Requirement), current status, assignee (actor of the current step).
4. Flag items **past SLA / `dueDate`**.

## How to fetch data
- Query via Prisma / Bash (read-only), e.g. a query script or `npx prisma studio`.
- If there is no DB yet, inspect `prisma/schema.prisma` + seed to confirm structure first.
- **Never modify data** — monitoring only.

## Output
Table: `refNo | type | status | assignee | stalled (days) | note`
End with: total outstanding items, items to expedite (past SLA), recommendations.

## Cautions
- Report only facts from real data; do not guess.
- If there is no data / DB not configured, say so and give setup steps.
