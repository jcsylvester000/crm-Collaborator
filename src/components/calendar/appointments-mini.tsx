"use client";

import * as React from "react";
import { CalendarDays, Plus } from "lucide-react";
import {
  APPOINTMENT_TYPE_COLORS,
  APPOINTMENT_TYPE_LABELS,
  type CalendarEvent,
  type TargetType,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EventModal } from "./event-modal";

function whenLabel(e: CalendarEvent): string {
  const d = new Date(e.startAt);
  const date = d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (e.allDay) return `${date} · All day`;
  const time = d.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${date} · ${time}`;
}

// Compact "Appointments" section on a record's detail page. Shows the current
// user's appointments linked to this record; the modal pre-links new ones.
export function AppointmentsMini({
  targetType,
  targetId,
  recordLabel,
  events,
}: {
  targetType: TargetType;
  targetId: string;
  recordLabel: string;
  events: CalendarEvent[];
}) {
  const [open, setOpen] = React.useState(false);
  const [editEvent, setEditEvent] = React.useState<CalendarEvent | undefined>();

  function openNew() {
    setEditEvent(undefined);
    setOpen(true);
  }
  function openEdit(e: CalendarEvent) {
    setEditEvent(e);
    setOpen(true);
  }

  return (
    <section className="rounded-xl border bg-card">
      <header className="flex items-center gap-2 border-b px-5 py-3">
        <CalendarDays className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Appointments</h2>
        <Badge variant="muted" className="ml-auto">
          {events.length}
        </Badge>
        <Button size="sm" variant="outline" onClick={openNew}>
          <Plus className="h-4 w-4" /> New
        </Button>
      </header>

      <ul className="divide-y">
        {events.length === 0 ? (
          <li className="px-5 py-4 text-sm text-muted-foreground">
            No appointments yet.
          </li>
        ) : (
          events.map((e) => (
            <li key={e.id} className="flex items-center gap-3 px-5 py-3">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: APPOINTMENT_TYPE_COLORS[e.type] }}
              />
              <button
                type="button"
                onClick={() => openEdit(e)}
                className="min-w-0 text-left"
              >
                <p className="truncate text-sm font-medium">{e.title}</p>
                <p className="text-xs text-muted-foreground">
                  {whenLabel(e)} · {APPOINTMENT_TYPE_LABELS[e.type]}
                </p>
              </button>
            </li>
          ))
        )}
      </ul>

      <EventModal
        open={open}
        onClose={() => setOpen(false)}
        event={editEvent}
        lockedTarget={{ targetType, targetId, label: recordLabel }}
      />
    </section>
  );
}
