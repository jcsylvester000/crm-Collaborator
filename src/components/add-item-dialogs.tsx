"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Plus } from "lucide-react";
import {
  createNoteFromFormAction,
  createTaskFromFormAction,
} from "@/lib/actions";
import {
  TASK_STATUSES,
  TASK_STATUS_LABELS,
} from "@/lib/data/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type RecordOption = { value: string; label: string };
export type MemberOption = { id: string; name: string };

const fieldStyles =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
    </div>
  );
}

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving…" : label}
    </Button>
  );
}

function RecordSelect({ records }: { records: RecordOption[] }) {
  return (
    <select name="target" className={fieldStyles} defaultValue="" required>
      <option value="" disabled>
        Select a record…
      </option>
      {records.map((r) => (
        <option key={r.value} value={r.value}>
          {r.label}
        </option>
      ))}
    </select>
  );
}

export function AddNoteDialog({ records }: { records: RecordOption[] }) {
  const [open, setOpen] = React.useState(false);

  async function submit(formData: FormData) {
    await createNoteFromFormAction(formData);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" /> New note
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New note</DialogTitle>
        </DialogHeader>
        <form action={submit} className="space-y-4">
          <Field label="Title">
            <Input name="title" autoFocus required />
          </Field>
          <Field label="Body">
            <Textarea name="body" rows={3} placeholder="Write the note…" />
          </Field>
          <Field label="Attach to record">
            <RecordSelect records={records} />
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <SubmitButton label="Add note" />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function AddTaskDialog({
  records,
  members,
  currentUserId,
}: {
  records: RecordOption[];
  members: MemberOption[];
  currentUserId?: string;
}) {
  const [open, setOpen] = React.useState(false);

  async function submit(formData: FormData) {
    await createTaskFromFormAction(formData);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" /> New task
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
        </DialogHeader>
        <form action={submit} className="space-y-4">
          <Field label="Title">
            <Input name="title" autoFocus required />
          </Field>
          <Field label="Attach to record">
            <RecordSelect records={records} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Due date">
              <Input name="dueDate" type="date" />
            </Field>
            <Field label="Status">
              <select name="status" className={fieldStyles} defaultValue="todo">
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {TASK_STATUS_LABELS[s]}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Assignee">
            <select
              name="assigneeId"
              className={fieldStyles}
              defaultValue={currentUserId ?? ""}
            >
              <option value="">— Unassigned —</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex justify-end gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <SubmitButton label="Add task" />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
