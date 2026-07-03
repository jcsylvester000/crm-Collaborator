"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { toggleTaskStatusAction } from "@/lib/actions";
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  type TaskStatus,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import type { TargetLink } from "@/lib/targets";
import { cn, formatDate } from "@/lib/utils";

export type TaskListItem = {
  id: string;
  title: string;
  status: TaskStatus;
  dueDate?: string;
  assigneeName?: string;
  targets: TargetLink[];
};

function nextStatus(status: TaskStatus): TaskStatus {
  const index = TASK_STATUSES.indexOf(status);
  return TASK_STATUSES[(index + 1) % TASK_STATUSES.length];
}

export function TasksList({
  tasks,
  canWrite = true,
}: {
  tasks: TaskListItem[];
  canWrite?: boolean;
}) {
  const router = useRouter();
  const [, startTransition] = React.useTransition();

  function cycle(task: TaskListItem) {
    if (!canWrite) return;
    const status = nextStatus(task.status);
    startTransition(async () => {
      await toggleTaskStatusAction(task.id, status);
      router.refresh();
    });
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <ul className="divide-y">
        {tasks.map((task) => (
          <li key={task.id} className="flex items-center gap-3 px-4 py-3">
            <button
              type="button"
              onClick={() => cycle(task)}
              disabled={!canWrite}
              aria-label={
                canWrite
                  ? `Task status: ${TASK_STATUS_LABELS[task.status]}. Click to change.`
                  : `Task status: ${TASK_STATUS_LABELS[task.status]}.`
              }
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1",
                canWrite && "cursor-pointer",
                !canWrite && "cursor-default",
                task.status === "done"
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : task.status === "in_progress"
                    ? "border-amber-500 bg-amber-100"
                    : "border-muted-foreground/40" +
                      (canWrite ? " hover:border-primary" : ""),
              )}
            >
              {task.status === "done" ? <Check className="h-3 w-3" /> : null}
            </button>

            <div className="min-w-0">
              <p
                className={cn(
                  "truncate text-sm font-medium",
                  task.status === "done" && "text-muted-foreground line-through",
                )}
              >
                {task.title}
              </p>
              {task.targets.length > 0 ? (
                <div className="flex flex-wrap gap-x-1.5 text-xs text-muted-foreground">
                  {task.targets.map((target, index) => (
                    <span key={`${target.href}-${index}`}>
                      <Link
                        href={target.href}
                        className="hover:text-primary"
                      >
                        {target.label}
                      </Link>
                      {index < task.targets.length - 1 ? "," : ""}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>

            <Badge
              variant={task.status === "done" ? "success" : "secondary"}
              className="ml-auto"
            >
              {TASK_STATUS_LABELS[task.status]}
            </Badge>
            {task.dueDate ? (
              <span className="hidden w-24 text-right text-xs text-muted-foreground sm:inline">
                {formatDate(task.dueDate)}
              </span>
            ) : null}
            {task.assigneeName ? (
              <span className="hidden text-xs text-muted-foreground md:inline">
                {task.assigneeName}
              </span>
            ) : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
