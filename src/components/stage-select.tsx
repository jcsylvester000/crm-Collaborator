"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { moveOpportunityStage } from "@/lib/actions";
import {
  OPPORTUNITY_STAGES,
  STAGE_LABELS,
  type OpportunityStage,
} from "@/lib/data/types";
import { cn } from "@/lib/utils";

// Keyboard- and touch-accessible control for changing an opportunity's stage.
// Provides the non-drag fallback to the Kanban board and powers the editable
// Stage field on the opportunity detail page.
export function StageSelect({
  id,
  stage,
  className,
  readOnly = false,
}: {
  id: string;
  stage: OpportunityStage;
  className?: string;
  readOnly?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  function onChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const next = event.target.value as OpportunityStage;
    if (next === stage) return;
    startTransition(async () => {
      await moveOpportunityStage(id, next);
      router.refresh();
    });
  }

  return (
    <select
      aria-label="Opportunity stage"
      value={stage}
      onChange={onChange}
      disabled={pending || readOnly}
      className={cn(
        "h-8 rounded-md border border-input bg-background px-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50",
        className,
      )}
    >
      {OPPORTUNITY_STAGES.map((s) => (
        <option key={s} value={s}>
          {STAGE_LABELS[s]}
        </option>
      ))}
    </select>
  );
}
