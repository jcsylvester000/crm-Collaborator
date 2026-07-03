import * as repo from "./data/repositories";
import type {
  Automation,
  AutomationTrigger,
  OpportunityStage,
  TargetType,
} from "./data/types";

// Simple synchronous automation engine. Called from inside the server actions
// that fire each trigger. Rules are best-effort: a failing rule never breaks
// the user's primary action. The action set (task / note / activity) is chosen
// so a rule can't re-fire another trigger — no loops are possible.

export type AutomationContext = {
  targetType: TargetType;
  targetId: string;
  // Present only for the opportunity_stage_changed trigger.
  stage?: OpportunityStage;
};

// UTC-midnight ISO string N days from now, matching how due dates are stored
// elsewhere (see actions.ts task/date handling).
function dueDateInDays(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + days);
  return `${d.toISOString().slice(0, 10)}T00:00:00.000Z`;
}

async function execute(
  rule: Automation,
  ctx: AutomationContext,
): Promise<void> {
  const targets = [{ targetType: ctx.targetType, targetId: ctx.targetId }];

  if (rule.action === "create_task") {
    await repo.createTask({
      title: rule.taskTitle?.trim() || `Follow up (${rule.name})`,
      dueDate:
        rule.taskDueInDays != null && Number.isFinite(rule.taskDueInDays)
          ? dueDateInDays(rule.taskDueInDays)
          : undefined,
      targets,
    });
    await repo.logActivity({
      type: "task",
      summary: `Automation "${rule.name}" created a task`,
      targetType: ctx.targetType,
      targetId: ctx.targetId,
      actorName: "Automation",
    });
  } else if (rule.action === "add_note") {
    await repo.createNote({
      title: rule.noteTitle?.trim() || rule.name,
      body: rule.noteBody?.trim() || undefined,
      targets,
    });
    await repo.logActivity({
      type: "note",
      summary: `Automation "${rule.name}" added a note`,
      targetType: ctx.targetType,
      targetId: ctx.targetId,
      actorName: "Automation",
    });
  } else if (rule.action === "log_activity") {
    await repo.logActivity({
      type: "field_update",
      summary: rule.activitySummary?.trim() || `Automation: ${rule.name}`,
      targetType: ctx.targetType,
      targetId: ctx.targetId,
      actorName: "Automation",
    });
  }
}

export async function runAutomations(
  trigger: AutomationTrigger,
  ctx: AutomationContext,
): Promise<void> {
  let rules: Automation[];
  try {
    rules = await repo.listAutomations();
  } catch {
    return;
  }
  for (const rule of rules) {
    if (!rule.enabled || rule.trigger !== trigger) continue;
    // Stage condition: a rule may target a specific stage, or any (undefined).
    if (
      trigger === "opportunity_stage_changed" &&
      rule.triggerStage &&
      rule.triggerStage !== ctx.stage
    ) {
      continue;
    }
    try {
      await execute(rule, ctx);
    } catch {
      // Swallow: automations must never break the triggering action.
    }
  }
}
