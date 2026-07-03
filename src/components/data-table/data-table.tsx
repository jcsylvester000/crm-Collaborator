"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Columns3,
  Eye,
  Filter,
  Plus,
  Rows3,
  X,
} from "lucide-react";
import {
  deleteViewAction,
  saveViewAction,
  updateViewAction,
} from "@/lib/actions";
import {
  emptyViewConfig,
  type SavedView,
  type TargetType,
  type ViewConfig,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FavoriteStar } from "./favorite-star";
import { RecordSidePanel } from "./record-side-panel";
import type { TableColumn, TableRow } from "./types";

export function DataTable({
  objectType,
  columns,
  rows,
  views,
  initialViewId,
}: {
  objectType: TargetType;
  columns: TableColumn[];
  rows: TableRow[];
  views: SavedView[];
  initialViewId?: string;
}) {
  const router = useRouter();
  const initialView = views.find((v) => v.id === initialViewId);
  const [config, setConfig] = React.useState<ViewConfig>(
    initialView ? initialView.config : emptyViewConfig(),
  );
  const [activeViewId, setActiveViewId] = React.useState<string | null>(
    initialView?.id ?? null,
  );
  const [showFilters, setShowFilters] = React.useState(false);
  const [peekRow, setPeekRow] = React.useState<TableRow | null>(null);
  const [collapsed, setCollapsed] = React.useState<Set<string>>(new Set());
  const [saveOpen, setSaveOpen] = React.useState(false);
  const [saveName, setSaveName] = React.useState("");
  const [, startTransition] = React.useTransition();

  // The primary column is always shown — it's the only inline link to the
  // record, so it can't be hidden.
  const visibleColumns = columns.filter(
    (c) => c.primary || !config.hiddenColumns.includes(c.key),
  );

  function selectView(view: SavedView | null) {
    setConfig(view ? view.config : emptyViewConfig());
    setActiveViewId(view?.id ?? null);
  }

  function toggleSort(key: string) {
    setConfig((c) => {
      if (c.sort?.field !== key) return { ...c, sort: { field: key, dir: "asc" } };
      if (c.sort.dir === "asc") return { ...c, sort: { field: key, dir: "desc" } };
      return { ...c, sort: undefined };
    });
  }

  function setFilter(key: string, value: string) {
    setConfig((c) => {
      const filters = c.filters.filter((f) => f.field !== key);
      if (value.trim()) filters.push({ field: key, value });
      return { ...c, filters };
    });
  }

  function setGroupBy(key: string | undefined) {
    setConfig((c) => ({ ...c, groupBy: key }));
  }

  function toggleColumn(key: string) {
    setConfig((c) => {
      const hidden = c.hiddenColumns.includes(key)
        ? c.hiddenColumns.filter((k) => k !== key)
        : [...c.hiddenColumns, key];
      return { ...c, hiddenColumns: hidden };
    });
  }

  function filterValue(key: string): string {
    return config.filters.find((f) => f.field === key)?.value ?? "";
  }

  // ---- Derive processed rows (filter → sort → group) --------------------
  const processed = React.useMemo(() => {
    let out = rows;
    for (const f of config.filters) {
      const needle = f.value.trim().toLowerCase();
      if (!needle) continue;
      out = out.filter((r) =>
        String(r.cells[f.field]?.value ?? "").toLowerCase().includes(needle),
      );
    }
    if (config.sort) {
      const { field, dir } = config.sort;
      const factor = dir === "asc" ? 1 : -1;
      out = [...out].sort((a, b) => {
        const av = a.cells[field]?.value;
        const bv = b.cells[field]?.value;
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        if (typeof av === "number" && typeof bv === "number") {
          return (av - bv) * factor;
        }
        return String(av).localeCompare(String(bv)) * factor;
      });
    }
    return out;
  }, [rows, config.filters, config.sort]);

  const groups = React.useMemo(() => {
    if (!config.groupBy) return [{ key: "", label: "", rows: processed }];
    const map = new Map<string, TableRow[]>();
    for (const r of processed) {
      const label = r.cells[config.groupBy]?.display || "—";
      const arr = map.get(label) ?? [];
      arr.push(r);
      map.set(label, arr);
    }
    return [...map.entries()]
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([label, rs]) => ({ key: label, label, rows: rs }));
  }, [processed, config.groupBy]);

  const groupableColumns = columns.filter((c) => c.groupable);
  const filterableColumns = visibleColumns.filter((c) => c.filterable);
  const colSpan = visibleColumns.length + 2; // star + peek columns

  function onSaveView() {
    const name = saveName.trim();
    if (!name) return;
    setSaveOpen(false);
    setSaveName("");
    startTransition(async () => {
      const created = await saveViewAction(objectType, name, config);
      if (created) setActiveViewId(created.id);
      router.refresh();
    });
  }

  function onUpdateView() {
    if (!activeViewId) return;
    startTransition(async () => {
      await updateViewAction(activeViewId, { config });
      router.refresh();
    });
  }

  function onDeleteView(id: string) {
    if (!window.confirm("Delete this saved view?")) return;
    if (activeViewId === id) selectView(null);
    startTransition(async () => {
      await deleteViewAction(id);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {/* View switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <ViewPill active={activeViewId === null} onClick={() => selectView(null)}>
          All
        </ViewPill>
        {views.map((v) => (
          <ViewPill
            key={v.id}
            active={activeViewId === v.id}
            onClick={() => selectView(v)}
            onDelete={() => onDeleteView(v.id)}
          >
            {v.name}
          </ViewPill>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <ToolbarButton
          active={showFilters}
          onClick={() => setShowFilters((s) => !s)}
          icon={<Filter className="h-4 w-4" />}
          label="Filter"
        />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-2.5 text-sm font-medium text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Rows3 className="h-4 w-4" />
              {config.groupBy
                ? `Grouped by ${columns.find((c) => c.key === config.groupBy)?.label}`
                : "Group"}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Group by</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => setGroupBy(undefined)}>
              None
            </DropdownMenuItem>
            {groupableColumns.map((c) => (
              <DropdownMenuItem key={c.key} onSelect={() => setGroupBy(c.key)}>
                {c.label}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="inline-flex h-8 items-center gap-1.5 rounded-md border bg-card px-2.5 text-sm font-medium text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Columns3 className="h-4 w-4" /> Columns
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
            {columns.map((c) => {
              const hidden = !c.primary && config.hiddenColumns.includes(c.key);
              return (
                <DropdownMenuItem
                  key={c.key}
                  disabled={c.primary}
                  onSelect={(e) => {
                    e.preventDefault();
                    if (!c.primary) toggleColumn(c.key);
                  }}
                >
                  <span
                    className={cn(
                      "flex h-3.5 w-3.5 items-center justify-center rounded border",
                      !hidden && "border-primary bg-primary text-primary-foreground",
                    )}
                  >
                    {!hidden ? "✓" : ""}
                  </span>
                  {c.label}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        <div className="ml-auto flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            {processed.length} of {rows.length}
          </span>
          {activeViewId ? (
            <Button size="sm" variant="outline" onClick={onUpdateView}>
              Update view
            </Button>
          ) : null}
          <Button size="sm" variant="outline" onClick={() => setSaveOpen(true)}>
            <Plus className="h-4 w-4" /> Save view
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="w-9 px-2 py-3" />
              {visibleColumns.map((col) => {
                const sortable = col.sortable !== false;
                const isSorted = config.sort?.field === col.key;
                return (
                  <th
                    key={col.key}
                    className={cn(
                      "px-4 py-3 font-medium",
                      col.align === "right" && "text-right",
                    )}
                  >
                    {sortable ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={cn(
                          "inline-flex items-center gap-1 hover:text-foreground",
                          col.align === "right" && "flex-row-reverse",
                        )}
                      >
                        {col.label}
                        {isSorted ? (
                          config.sort?.dir === "asc" ? (
                            <ArrowUp className="h-3 w-3" />
                          ) : (
                            <ArrowDown className="h-3 w-3" />
                          )
                        ) : (
                          <ChevronsUpDown className="h-3 w-3 opacity-40" />
                        )}
                      </button>
                    ) : (
                      col.label
                    )}
                  </th>
                );
              })}
              <th className="w-9 px-2 py-3" />
            </tr>

            {showFilters ? (
              <tr className="border-b bg-card">
                <th className="px-2 py-2" />
                {visibleColumns.map((col) => (
                  <th key={col.key} className="px-2 py-2">
                    {col.filterable ? (
                      <Input
                        value={filterValue(col.key)}
                        onChange={(e) => setFilter(col.key, e.target.value)}
                        placeholder={`Filter ${col.label.toLowerCase()}…`}
                        className="h-7 text-xs font-normal normal-case"
                      />
                    ) : null}
                  </th>
                ))}
                <th className="px-2 py-2" />
              </tr>
            ) : null}
          </thead>

          <tbody className="divide-y">
            {processed.length === 0 ? (
              <tr>
                <td
                  colSpan={colSpan}
                  className="px-4 py-10 text-center text-sm text-muted-foreground"
                >
                  No matching records.
                </td>
              </tr>
            ) : null}

            {groups.map((group) => {
              const isCollapsed = collapsed.has(group.key);
              return (
                <React.Fragment key={group.key || "all"}>
                  {config.groupBy ? (
                    <tr className="bg-muted/30">
                      <td colSpan={colSpan} className="px-3 py-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCollapsed((prev) => {
                              const next = new Set(prev);
                              if (next.has(group.key)) next.delete(group.key);
                              else next.add(group.key);
                              return next;
                            })
                          }
                          className="inline-flex items-center gap-1.5 text-sm font-semibold"
                        >
                          {isCollapsed ? (
                            <ChevronRight className="h-4 w-4" />
                          ) : (
                            <ChevronDown className="h-4 w-4" />
                          )}
                          {group.label}
                          <Badge variant="muted">{group.rows.length}</Badge>
                        </button>
                      </td>
                    </tr>
                  ) : null}

                  {!isCollapsed
                    ? group.rows.map((row) => (
                        <tr key={row.id} className="group hover:bg-accent/40">
                          <td className="px-2 py-2 align-middle">
                            <FavoriteStar
                              targetType={row.targetType}
                              targetId={row.id}
                              favorite={row.favorite}
                            />
                          </td>
                          {visibleColumns.map((col) => {
                            const cell = row.cells[col.key];
                            return (
                              <td
                                key={col.key}
                                className={cn(
                                  "px-4 py-3",
                                  col.align === "right" && "text-right",
                                  !col.primary && "text-muted-foreground",
                                )}
                              >
                                {col.primary ? (
                                  <Link
                                    href={row.href}
                                    className="font-medium text-foreground hover:text-primary"
                                  >
                                    {cell?.display || "—"}
                                  </Link>
                                ) : cell?.badge ? (
                                  <Badge variant={cell.badge}>
                                    {cell.display}
                                  </Badge>
                                ) : (
                                  cell?.display || "—"
                                )}
                              </td>
                            );
                          })}
                          <td className="px-2 py-2">
                            <button
                              type="button"
                              onClick={() => setPeekRow(row)}
                              aria-label="Quick view"
                              className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-accent focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-hover:opacity-100"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      ))
                    : null}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      <RecordSidePanel
        row={peekRow}
        columns={columns}
        onClose={() => setPeekRow(null)}
      />

      {/* Save view dialog */}
      <Dialog open={saveOpen} onOpenChange={setSaveOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Save current view</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              value={saveName}
              onChange={(e) => setSaveName(e.target.value)}
              placeholder="View name (e.g. Hot deals)"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter") onSaveView();
              }}
            />
            <div className="flex justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setSaveOpen(false)}
              >
                Cancel
              </Button>
              <Button size="sm" onClick={onSaveView}>
                Save
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ViewPill({
  active,
  onClick,
  onDelete,
  children,
}: {
  active: boolean;
  onClick: () => void;
  onDelete?: () => void;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary/10 text-primary"
          : "text-muted-foreground hover:bg-accent",
      )}
    >
      <button type="button" onClick={onClick}>
        {children}
      </button>
      {onDelete ? (
        <button
          type="button"
          onClick={onDelete}
          aria-label="Delete view"
          className="rounded-full hover:text-destructive"
        >
          <X className="h-3 w-3" />
        </button>
      ) : null}
    </span>
  );
}

function ToolbarButton({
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
        "inline-flex h-8 items-center gap-1.5 rounded-md border px-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "border-primary bg-primary/10 text-primary"
          : "bg-card text-muted-foreground hover:bg-accent",
      )}
    >
      {icon}
      {label}
    </button>
  );
}
