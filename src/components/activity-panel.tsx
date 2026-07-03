import { CheckSquare, Clock, StickyNote } from "lucide-react";
import { addNoteAction, addTaskAction } from "@/lib/actions";
import {
  getNotesForTarget,
  getTasksForTarget,
  getTimelineForTarget,
} from "@/lib/data/repositories";
import type { TargetType } from "@/lib/data/types";
import { TASK_STATUS_LABELS } from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatRelative } from "@/lib/utils";

export async function ActivityPanel({
  targetType,
  targetId,
  canWrite = true,
}: {
  targetType: TargetType;
  targetId: string;
  canWrite?: boolean;
}) {
  const [notes, tasks, timeline] = await Promise.all([
    getNotesForTarget(targetType, targetId),
    getTasksForTarget(targetType, targetId),
    getTimelineForTarget(targetType, targetId),
  ]);

  const addNote = addNoteAction.bind(null, targetType, targetId);
  const addTask = addTaskAction.bind(null, targetType, targetId);

  return (
    <div className="space-y-6">
      {/* Notes */}
      <section className="rounded-xl border bg-card">
        <header className="flex items-center gap-2 border-b px-5 py-3">
          <StickyNote className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Notes</h2>
          <Badge variant="muted" className="ml-auto">
            {notes.length}
          </Badge>
        </header>

        {canWrite ? (
          <form action={addNote} className="space-y-2 border-b p-4">
            <Input
              name="title"
              placeholder="Note title"
              aria-label="Note title"
              required
            />
            <Textarea
              name="body"
              placeholder="Add details…"
              aria-label="Note details"
            />
            <Button type="submit" size="sm">
              Add note
            </Button>
          </form>
        ) : null}

        <ul className="divide-y">
          {notes.length === 0 ? (
            <li className="px-5 py-4 text-sm text-muted-foreground">
              No notes yet.
            </li>
          ) : (
            notes.map((note) => (
              <li key={note.id} className="px-5 py-3">
                <p className="text-sm font-medium">{note.title}</p>
                {note.body ? (
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {note.body}
                  </p>
                ) : null}
                <p className="mt-1 text-xs text-muted-foreground">
                  {formatRelative(note.createdAt)}
                </p>
              </li>
            ))
          )}
        </ul>
      </section>

      {/* Tasks */}
      <section className="rounded-xl border bg-card">
        <header className="flex items-center gap-2 border-b px-5 py-3">
          <CheckSquare className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Tasks</h2>
          <Badge variant="muted" className="ml-auto">
            {tasks.length}
          </Badge>
        </header>

        {canWrite ? (
          <form action={addTask} className="flex flex-wrap gap-2 border-b p-4">
            <Input
              name="title"
              placeholder="Task title"
              aria-label="Task title"
              required
              className="min-w-[12rem] flex-1"
            />
            <Input
              name="dueDate"
              type="date"
              aria-label="Task due date"
              className="w-40"
            />
            <Button type="submit" size="sm">
              Add task
            </Button>
          </form>
        ) : null}

        <ul className="divide-y">
          {tasks.length === 0 ? (
            <li className="px-5 py-4 text-sm text-muted-foreground">
              No tasks yet.
            </li>
          ) : (
            tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center gap-3 px-5 py-3 text-sm"
              >
                <span
                  className={
                    task.status === "done"
                      ? "line-through text-muted-foreground"
                      : ""
                  }
                >
                  {task.title}
                </span>
                <Badge
                  variant={task.status === "done" ? "success" : "secondary"}
                  className="ml-auto"
                >
                  {TASK_STATUS_LABELS[task.status]}
                </Badge>
                {task.dueDate ? (
                  <span className="text-xs text-muted-foreground">
                    {formatDate(task.dueDate)}
                  </span>
                ) : null}
              </li>
            ))
          )}
        </ul>
      </section>

      {/* Timeline */}
      <section className="rounded-xl border bg-card">
        <header className="flex items-center gap-2 border-b px-5 py-3">
          <Clock className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Activity</h2>
        </header>
        <ul className="space-y-3 p-5">
          {timeline.length === 0 ? (
            <li className="text-sm text-muted-foreground">No activity yet.</li>
          ) : (
            timeline.map((item) => (
              <li key={item.id} className="flex gap-3 text-sm">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <div>
                  <p>{item.summary}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.actorName ? `${item.actorName} · ` : ""}
                    {formatRelative(item.createdAt)}
                  </p>
                </div>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
