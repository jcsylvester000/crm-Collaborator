"use client";

import * as React from "react";
import { Pencil, Plus, Power, Trash2, Zap } from "lucide-react";
import {
  createAutomationAction,
  deleteAutomationAction,
  toggleAutomationAction,
  updateAutomationAction,
} from "@/lib/actions";
import {
  AUTOMATION_ACTION_LABELS,
  AUTOMATION_ACTIONS,
  AUTOMATION_TRIGGER_LABELS,
  AUTOMATION_TRIGGERS,
  OPPORTUNITY_STAGES,
  STAGE_LABELS,
  type Automation,
  type AutomationActionType,
  type AutomationTrigger,
  type OpportunityStage,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const selectStyles =
  "h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

function ruleSummary(a: {
  trigger: AutomationTrigger;
  triggerStage?: OpportunityStage;
  action: AutomationActionType;
}) {
  const stage =
    a.trigger === "opportunity_stage_changed" && a.triggerStage
      ? ` → ${STAGE_LABELS[a.triggerStage]}`
      : "";
  return `When ${AUTOMATION_TRIGGER_LABELS[a.trigger]}${stage}, then ${AUTOMATION_ACTION_LABELS[a.action].toLowerCase()}`;
}

const EMPTY = {
  name: "",
  trigger: "opportunity_created" as AutomationTrigger,
  triggerStage: "" as "" | OpportunityStage,
  action: "create_task" as AutomationActionType,
  taskTitle: "",
  taskDueInDays: "",
  noteTitle: "",
  noteBody: "",
  activitySummary: "",
};

export function AdminAutomations({
  automations,
}: {
  automations: Automation[];
}) {
  const [form, setForm] = React.useState({ ...EMPTY });
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }
  function reset() {
    setForm({ ...EMPTY });
    setEditingId(null);
  }
  function edit(a: Automation) {
    setEditingId(a.id);
    setForm({
      name: a.name,
      trigger: a.trigger,
      triggerStage: a.triggerStage ?? "",
      action: a.action,
      taskTitle: a.taskTitle ?? "",
      taskDueInDays: a.taskDueInDays != null ? String(a.taskDueInDays) : "",
      noteTitle: a.noteTitle ?? "",
      noteBody: a.noteBody ?? "",
      activitySummary: a.activitySummary ?? "",
    });
  }

  function save() {
    if (!form.name.trim()) return;
    const input = {
      name: form.name,
      trigger: form.trigger,
      action: form.action,
      triggerStage:
        form.trigger === "opportunity_stage_changed" && form.triggerStage
          ? (form.triggerStage as OpportunityStage)
          : undefined,
      taskTitle: form.action === "create_task" ? form.taskTitle : undefined,
      taskDueInDays:
        form.action === "create_task" && form.taskDueInDays !== ""
          ? Number(form.taskDueInDays)
          : undefined,
      noteTitle: form.action === "add_note" ? form.noteTitle : undefined,
      noteBody: form.action === "add_note" ? form.noteBody : undefined,
      activitySummary:
        form.action === "log_activity" ? form.activitySummary : undefined,
    };
    startTransition(async () => {
      if (editingId) await updateAutomationAction(editingId, input);
      else await createAutomationAction(input);
      reset();
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-4 w-4" /> {editingId ? "Edit automation" : "New automation"}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="auto-name">Name</Label>
            <Input
              id="auto-name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              placeholder="e.g. Follow up on new proposals"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>When…</Label>
              <select
                className={selectStyles}
                value={form.trigger}
                onChange={(e) => set("trigger", e.target.value as AutomationTrigger)}
              >
                {AUTOMATION_TRIGGERS.map((t) => (
                  <option key={t} value={t}>
                    {AUTOMATION_TRIGGER_LABELS[t]}
                  </option>
                ))}
              </select>
              {form.trigger === "opportunity_stage_changed" ? (
                <select
                  className={selectStyles}
                  value={form.triggerStage}
                  onChange={(e) =>
                    set("triggerStage", e.target.value as "" | OpportunityStage)
                  }
                >
                  <option value="">Any stage</option>
                  {OPPORTUNITY_STAGES.map((s) => (
                    <option key={s} value={s}>
                      {STAGE_LABELS[s]}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label>Then…</Label>
              <select
                className={selectStyles}
                value={form.action}
                onChange={(e) => set("action", e.target.value as AutomationActionType)}
              >
                {AUTOMATION_ACTIONS.map((a) => (
                  <option key={a} value={a}>
                    {AUTOMATION_ACTION_LABELS[a]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.action === "create_task" ? (
            <div className="grid gap-4 md:grid-cols-[1fr_auto]">
              <div className="space-y-1.5">
                <Label htmlFor="task-title">Task title</Label>
                <Input
                  id="task-title"
                  value={form.taskTitle}
                  onChange={(e) => set("taskTitle", e.target.value)}
                  placeholder="Follow up with the contact"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="task-due">Due in (days)</Label>
                <Input
                  id="task-due"
                  type="number"
                  min={0}
                  max={365}
                  value={form.taskDueInDays}
                  onChange={(e) => set("taskDueInDays", e.target.value)}
                  className="w-32"
                  placeholder="none"
                />
              </div>
            </div>
          ) : null}

          {form.action === "add_note" ? (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="note-title">Note title</Label>
                <Input
                  id="note-title"
                  value={form.noteTitle}
                  onChange={(e) => set("noteTitle", e.target.value)}
                  placeholder="Auto note"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="note-body">Note body</Label>
                <textarea
                  id="note-body"
                  value={form.noteBody}
                  onChange={(e) => set("noteBody", e.target.value)}
                  rows={2}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  placeholder="What should the note say?"
                />
              </div>
            </div>
          ) : null}

          {form.action === "log_activity" ? (
            <div className="space-y-1.5">
              <Label htmlFor="act-summary">Timeline note</Label>
              <Input
                id="act-summary"
                value={form.activitySummary}
                onChange={(e) => set("activitySummary", e.target.value)}
                placeholder="e.g. Entered proposal stage"
              />
            </div>
          ) : null}

          <div className="flex items-center gap-2">
            <Button onClick={save} disabled={pending || !form.name.trim()}>
              <Plus className="h-4 w-4" />
              {editingId ? "Save changes" : "Create automation"}
            </Button>
            {editingId ? (
              <Button variant="outline" onClick={reset} disabled={pending}>
                Cancel
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Automations ({automations.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {automations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No automations yet. Create a When → Then rule above.
            </p>
          ) : (
            <ul className="divide-y">
              {automations.map((a) => (
                <AutomationRow key={a.id} automation={a} onEdit={() => edit(a)} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function AutomationRow({
  automation,
  onEdit,
}: {
  automation: Automation;
  onEdit: () => void;
}) {
  const [pending, startTransition] = React.useTransition();
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium">
          {automation.name}
          {automation.enabled ? (
            <Badge variant="muted">Active</Badge>
          ) : (
            <Badge variant="warning">Paused</Badge>
          )}
        </p>
        <p className="text-xs text-muted-foreground">{ruleSummary(automation)}</p>
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon"
          title={automation.enabled ? "Pause" : "Enable"}
          disabled={pending}
          onClick={() =>
            startTransition(() =>
              toggleAutomationAction(automation.id, !automation.enabled),
            )
          }
          className={automation.enabled ? "text-emerald-600" : "text-muted-foreground"}
        >
          <Power className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" title="Edit" onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Delete"
          disabled={pending}
          onClick={() => {
            if (!window.confirm(`Delete automation "${automation.name}"?`)) return;
            startTransition(() => deleteAutomationAction(automation.id));
          }}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
}
