---
name: urgent-approval
description: Watch for and expedite Issue cases with Critical or High severity that are stuck pending approval / action. Prioritize them, identify the approvers who must act, and summarize urgent next steps. Use to escalate urgent work or check stuck critical cases. Read-only — never approves on a user's behalf.
---

# Urgent Approval

Read-only escalation helper for urgent cases in the FSD Management System.
Focus: **Issue Tickets with severity = Critical or High**.
Context: [CLAUDE.md](../../../CLAUDE.md) · [ARCHITECTURE.md](../../../ARCHITECTURE.md). Companion sub-agent: `urgent-approval`.

## Steps
1. Find Issues where `severity ∈ {CRITICAL, HIGH}` that are not yet closed.
2. Filter to those **stuck pending approval** (status = Request/Approve) or **stalled past the urgent threshold**.
3. Prioritize: Critical before High, longer-stalled before newer.
4. Identify the **approvers who must act** at the current level (from ApprovalFlow by type + level).
5. Summarize the urgent next actions.

## Urgency thresholds (example — adjust to the real SLA)
| Severity | Escalate when |
|----------|---------------|
| Critical | pending approval > 2 hours |
| High     | pending approval > 8 hours |

## How to fetch data
- Query via Prisma / Bash (read-only).
- If the schema lacks a `severity`/`priority` field, report that it must be added first.

## Output
🚨 Urgent list, sorted by priority:
`refNo | severity | status | awaiting approver | stalled | action needed`
End with: count of stuck Critical/High cases + escalation recommendations.

## Cautions
- **Do not approve / modify data on behalf of the user** — approval must be performed by an authorized user with a signature.
- This skill only **alerts and prioritizes**; it does not make approval decisions.
