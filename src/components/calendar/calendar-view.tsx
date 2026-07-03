"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  List,
  Plus,
} from "lucide-react";
import {
  APPOINTMENT_TYPE_COLORS,
  APPOINTMENT_TYPE_LABELS,
  type CalendarEventWithLink,
} from "@/lib/data/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { EventModal, type RecordOptions } from "./event-modal";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function pad(n: number): string {
  return String(n).padStart(2, "0");
}
function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function timeLabel(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

type View = "month" | "agenda";

export function CalendarView({
  events,
  recordOptions,
}: {
  events: CalendarEventWithLink[];
  recordOptions: RecordOptions;
}) {
  const today = new Date();
  const [view, setView] = React.useState<View>("month");
  const [cursor, setCursor] = React.useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [modalOpen, setModalOpen] = React.useState(false);
  const [editEvent, setEditEvent] = React.useState<
    CalendarEventWithLink | undefined
  >(undefined);
  const [defaultDate, setDefaultDate] = React.useState<string | undefined>();

  const byDay = React.useMemo(() => {
    const map = new Map<string, CalendarEventWithLink[]>();
    for (const e of events) {
      const key = dateKey(new Date(e.startAt));
      const arr = map.get(key) ?? [];
      arr.push(e);
      map.set(key, arr);
    }
    return map;
  }, [events]);

  function openNew(date?: string) {
    setEditEvent(undefined);
    setDefaultDate(date);
    setModalOpen(true);
  }
  function openEdit(e: CalendarEventWithLink) {
    setEditEvent(e);
    setDefaultDate(undefined);
    setModalOpen(true);
  }

  // 6-week grid starting on the Sunday on/before the 1st.
  const gridDays = React.useMemo(() => {
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = new Date(first);
    start.setDate(1 - first.getDay());
    return Array.from({ length: 42 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    });
  }, [cursor]);

  const upcoming = React.useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    return [...events]
      .filter((e) => new Date(e.endAt).getTime() >= startOfToday.getTime())
      .sort((a, b) => a.startAt.localeCompare(b.startAt));
  }, [events]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-lg border bg-card p-0.5">
          <TabButton active={view === "month"} onClick={() => setView("month")} icon={<CalendarDays className="h-4 w-4" />} label="Month" />
          <TabButton active={view === "agenda"} onClick={() => setView("agenda")} icon={<List className="h-4 w-4" />} label="Agenda" />
        </div>

        {view === "month" ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-md border text-muted-foreground hover:bg-accent"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[10rem] text-center text-sm font-semibold">
              {MONTHS[cursor.getMonth()]} {cursor.getFullYear()}
            </span>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
              className="flex h-8 w-8 items-center justify-center rounded-md border text-muted-foreground hover:bg-accent"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCursor(new Date(today.getFullYear(), today.getMonth(), 1))}
            >
              Today
            </Button>
          </div>
        ) : null}

        <Button size="sm" className="ml-auto" onClick={() => openNew()}>
          <Plus className="h-4 w-4" /> New appointment
        </Button>
      </div>

      {view === "month" ? (
        <div className="overflow-hidden rounded-xl border bg-card">
          <div className="grid grid-cols-7 border-b bg-muted/40 text-xs font-medium text-muted-foreground">
            {WEEKDAYS.map((w) => (
              <div key={w} className="px-2 py-2 text-center">{w}</div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {gridDays.map((d) => {
              const key = dateKey(d);
              const dayEvents = byDay.get(key) ?? [];
              const inMonth = d.getMonth() === cursor.getMonth();
              const isToday = key === dateKey(new Date());
              return (
                <div
                  key={key}
                  role="button"
                  tabIndex={0}
                  aria-label={`Add appointment on ${key}`}
                  onClick={() => openNew(key)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      openNew(key);
                    }
                  }}
                  className={cn(
                    "min-h-[92px] cursor-pointer border-b border-r p-1.5 text-left align-top transition-colors last:border-r-0 hover:bg-accent/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                    !inMonth && "bg-muted/20 text-muted-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "inline-flex h-6 w-6 items-center justify-center rounded-full text-xs",
                      isToday && "bg-primary font-semibold text-primary-foreground",
                    )}
                  >
                    {d.getDate()}
                  </span>
                  <div className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 3).map((e) => (
                      <button
                        key={e.id}
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          openEdit(e);
                        }}
                        className="flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[11px] text-white"
                        style={{ backgroundColor: APPOINTMENT_TYPE_COLORS[e.type] }}
                        title={e.title}
                      >
                        <span className="truncate">
                          {e.allDay ? "" : `${timeLabel(e.startAt)} `}
                          {e.title}
                        </span>
                      </button>
                    ))}
                    {dayEvents.length > 3 ? (
                      <span className="block px-1 text-[11px] text-muted-foreground">
                        +{dayEvents.length - 3} more
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border bg-card">
          {upcoming.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              No upcoming appointments.
            </p>
          ) : (
            <ul className="divide-y">
              {upcoming.map((e) => (
                <li key={e.id} className="flex items-center gap-3 px-4 py-3">
                  <span
                    className="mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: APPOINTMENT_TYPE_COLORS[e.type] }}
                  />
                  <button
                    type="button"
                    onClick={() => openEdit(e)}
                    className="min-w-0 text-left"
                  >
                    <p className="truncate text-sm font-medium">{e.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(e.startAt).toLocaleDateString("en-US", {
                        weekday: "short",
                        month: "short",
                        day: "numeric",
                      })}
                      {e.allDay ? " · All day" : ` · ${timeLabel(e.startAt)}`}
                      {" · "}
                      {APPOINTMENT_TYPE_LABELS[e.type]}
                    </p>
                  </button>
                  {e.recordHref ? (
                    <Link
                      href={e.recordHref}
                      className="ml-auto truncate text-xs text-primary hover:underline"
                    >
                      {e.recordLabel}
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <EventModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        event={editEvent}
        defaultDate={defaultDate}
        recordOptions={recordOptions}
      />
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
        active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
