"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  Maximize2,
  Pencil,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { resetDashboardAction, saveDashboardAction } from "@/lib/actions";
import {
  DASHBOARD_WIDGETS,
  DEFAULT_DASHBOARD,
  STAT_WIDGETS,
  WIDGET_LABELS,
  type DashboardWidget,
  type WidgetType,
  type WidgetWidth,
} from "@/lib/data/types";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const WIDTH_CLASS: Record<WidgetWidth, string> = {
  third: "md:col-span-4",
  half: "md:col-span-6",
  full: "md:col-span-12",
};

function nextWidth(w: WidgetWidth): WidgetWidth {
  return w === "third" ? "half" : w === "half" ? "full" : "third";
}

export function DashboardGrid({
  widgets,
  content,
}: {
  widgets: DashboardWidget[];
  content: Record<WidgetType, React.ReactNode>;
}) {
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState<DashboardWidget[]>(widgets);
  const [, startTransition] = React.useTransition();

  React.useEffect(() => setDraft(widgets), [widgets]);

  const shown = editing ? draft : widgets;
  const present = new Set(draft.map((w) => w.type));
  const available = DASHBOARD_WIDGETS.filter((t) => !present.has(t));

  function move(index: number, dir: -1 | 1) {
    setDraft((list) => {
      const next = [...list];
      const j = index + dir;
      if (j < 0 || j >= next.length) return next;
      [next[index], next[j]] = [next[j], next[index]];
      return next;
    });
  }
  function cycleWidth(index: number) {
    setDraft((list) =>
      list.map((w, i) => (i === index ? { ...w, width: nextWidth(w.width) } : w)),
    );
  }
  function remove(index: number) {
    setDraft((list) => list.filter((_, i) => i !== index));
  }
  function add(type: WidgetType) {
    setDraft((list) => [
      ...list,
      { type, width: STAT_WIDGETS.includes(type) ? "third" : "half" },
    ]);
  }

  function save() {
    startTransition(async () => {
      await saveDashboardAction(draft);
      setEditing(false);
      router.refresh();
    });
  }
  function reset() {
    if (!window.confirm("Reset your dashboard to the default layout?")) return;
    startTransition(async () => {
      await resetDashboardAction();
      setDraft(DEFAULT_DASHBOARD);
      setEditing(false);
      router.refresh();
    });
  }
  function cancel() {
    setDraft(widgets);
    setEditing(false);
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-end gap-2">
        {editing ? (
          <>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" variant="outline" disabled={available.length === 0}>
                  <Plus className="h-4 w-4" /> Add widget
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuLabel>Add a widget</DropdownMenuLabel>
                {available.map((t) => (
                  <DropdownMenuItem key={t} onSelect={() => add(t)}>
                    {WIDGET_LABELS[t]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
            <Button size="sm" variant="ghost" onClick={reset}>
              <RotateCcw className="h-4 w-4" /> Reset
            </Button>
            <Button size="sm" variant="outline" onClick={cancel}>
              Cancel
            </Button>
            <Button size="sm" onClick={save}>
              Save layout
            </Button>
          </>
        ) : (
          <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
            <Pencil className="h-4 w-4" /> Customize
          </Button>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-xl border bg-card p-10 text-center text-sm text-muted-foreground">
          No widgets. Add some, or reset to the default layout.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          {shown.map((w, i) => (
            <div key={w.type} className={cn("col-span-1", WIDTH_CLASS[w.width])}>
              {editing ? (
                <div className="relative h-full rounded-xl ring-2 ring-dashed ring-border">
                  <div className="absolute right-2 top-2 z-10 flex items-center gap-1 rounded-md border bg-background/95 p-0.5 shadow-sm">
                    <IconBtn label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
                      <ChevronUp className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label="Move down" disabled={i === shown.length - 1} onClick={() => move(i, 1)}>
                      <ChevronDown className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label={`Width: ${w.width}`} onClick={() => cycleWidth(i)}>
                      <Maximize2 className="h-4 w-4" />
                    </IconBtn>
                    <IconBtn label="Remove" onClick={() => remove(i)} danger>
                      <X className="h-4 w-4" />
                    </IconBtn>
                  </div>
                  <div className="pointer-events-none select-none opacity-95">
                    {content[w.type] ?? null}
                  </div>
                </div>
              ) : (
                content[w.type] ?? null
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function IconBtn({
  label,
  onClick,
  disabled,
  danger,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent disabled:opacity-40",
        danger && "hover:text-destructive",
      )}
    >
      {children}
    </button>
  );
}
