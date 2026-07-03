"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import {
  createEventAction,
  deleteEventAction,
  updateEventAction,
} from "@/lib/actions";
import {
  APPOINTMENT_TYPES,
  APPOINTMENT_TYPE_LABELS,
  type CalendarEvent,
  type TargetType,
} from "@/lib/data/types";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export type RecordOption = { id: string; label: string };
export type RecordOptions = {
  people: RecordOption[];
  companies: RecordOption[];
  opportunities: RecordOption[];
};

const fieldStyles =
  "flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function localDate(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function localTime(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
function toIso(date: string, time: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = (time || "00:00").split(":").map(Number);
  return new Date(y, m - 1, d, hh, mm).toISOString();
}

export function EventModal({
  open,
  onClose,
  event,
  defaultDate,
  lockedTarget,
  recordOptions,
}: {
  open: boolean;
  onClose: () => void;
  event?: CalendarEvent;
  defaultDate?: string;
  lockedTarget?: { targetType: TargetType; targetId: string; label: string };
  recordOptions?: RecordOptions;
}) {
  const router = useRouter();
  const [pending, startTransition] = React.useTransition();

  const [title, setTitle] = React.useState("");
  const [type, setType] = React.useState("meeting");
  const [date, setDate] = React.useState("");
  const [startTime, setStartTime] = React.useState("09:00");
  const [endTime, setEndTime] = React.useState("10:00");
  const [allDay, setAllDay] = React.useState(false);
  const [location, setLocation] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [targetKey, setTargetKey] = React.useState("");

  // Reset the form whenever the modal opens (for the current event/date).
  React.useEffect(() => {
    if (!open) return;
    setTitle(event?.title ?? "");
    setType(event?.type ?? "meeting");
    setDate(event ? localDate(event.startAt) : (defaultDate ?? localDate()));
    setStartTime(event ? localTime(event.startAt) : "09:00");
    setEndTime(event ? localTime(event.endAt) : "10:00");
    setAllDay(event?.allDay ?? false);
    setLocation(event?.location ?? "");
    setNotes(event?.notes ?? "");
    setTargetKey(
      event?.targetType && event?.targetId
        ? `${event.targetType}:${event.targetId}`
        : "",
    );
  }, [open, event, defaultDate]);

  function resolveTarget(): { targetType?: TargetType; targetId?: string } {
    if (lockedTarget) {
      return { targetType: lockedTarget.targetType, targetId: lockedTarget.targetId };
    }
    if (!targetKey) return {};
    const [t, id] = targetKey.split(":");
    return { targetType: t as TargetType, targetId: id };
  }

  function onSave() {
    if (!title.trim() || !date) return;
    const startAt = allDay ? toIso(date, "00:00") : toIso(date, startTime);
    let endAt = allDay ? toIso(date, "23:59") : toIso(date, endTime || startTime);
    // Never store a negative duration (end before start).
    if (!allDay && new Date(endAt).getTime() < new Date(startAt).getTime()) {
      endAt = startAt;
    }
    const input = {
      title,
      type,
      startAt,
      endAt,
      allDay,
      location,
      notes,
      ...resolveTarget(),
    };
    startTransition(async () => {
      if (event) await updateEventAction(event.id, input);
      else await createEventAction(input);
      onClose();
      router.refresh();
    });
  }

  function onDelete() {
    if (!event) return;
    if (!window.confirm(`Delete "${event.title}"?`)) return;
    startTransition(async () => {
      await deleteEventAction(event.id);
      onClose();
      router.refresh();
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (!o ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{event ? "Edit appointment" : "New appointment"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="evt-title">Title</Label>
            <Input
              id="evt-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              autoFocus
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="evt-type">Type</Label>
              <select
                id="evt-type"
                value={type}
                onChange={(e) => setType(e.target.value)}
                className={fieldStyles}
              >
                {APPOINTMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {APPOINTMENT_TYPE_LABELS[t]}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="evt-date">Date</Label>
              <Input
                id="evt-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={allDay}
              onChange={(e) => setAllDay(e.target.checked)}
            />
            All day
          </label>

          {!allDay ? (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="evt-start">Start</Label>
                <Input
                  id="evt-start"
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="evt-end">End</Label>
                <Input
                  id="evt-end"
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="evt-location">Location (optional)</Label>
            <Input
              id="evt-location"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          {lockedTarget ? (
            <div className="space-y-1.5">
              <Label>Linked to</Label>
              <p className="text-sm text-muted-foreground">{lockedTarget.label}</p>
            </div>
          ) : recordOptions ? (
            <div className="space-y-1.5">
              <Label htmlFor="evt-link">Link to record (optional)</Label>
              <select
                id="evt-link"
                value={targetKey}
                onChange={(e) => setTargetKey(e.target.value)}
                className={fieldStyles}
              >
                <option value="">No link</option>
                <optgroup label="People">
                  {recordOptions.people.map((o) => (
                    <option key={`p${o.id}`} value={`person:${o.id}`}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Companies">
                  {recordOptions.companies.map((o) => (
                    <option key={`c${o.id}`} value={`company:${o.id}`}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Opportunities">
                  {recordOptions.opportunities.map((o) => (
                    <option key={`o${o.id}`} value={`opportunity:${o.id}`}>
                      {o.label}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="evt-notes">Notes (optional)</Label>
            <Textarea
              id="evt-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            {event ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={onDelete}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" /> Delete
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button type="button" size="sm" onClick={onSave} disabled={pending}>
                {pending ? "Saving…" : "Save"}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
