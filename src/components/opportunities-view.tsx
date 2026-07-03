"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KanbanSquare, Table as TableIcon } from "lucide-react";
import { moveOpportunityStage } from "@/lib/actions";
import {
  OPPORTUNITY_STAGES,
  STAGE_LABELS,
  type OpportunityStage,
  type OpportunityWithRelations,
  type SavedView,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { StageSelect } from "@/components/stage-select";
import { DataTable } from "@/components/data-table/data-table";
import type { TableColumn, TableRow } from "@/components/data-table/types";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

type View = "table" | "kanban";

export function OpportunitiesView({
  opportunities,
  canWrite = true,
  tableColumns,
  tableRows,
  views,
  initialViewId,
}: {
  opportunities: OpportunityWithRelations[];
  canWrite?: boolean;
  tableColumns: TableColumn[];
  tableRows: TableRow[];
  views: SavedView[];
  initialViewId?: string;
}) {
  const [view, setView] = React.useState<View>("kanban");

  return (
    <div>
      <div className="mb-4 inline-flex rounded-lg border bg-card p-0.5">
        <ViewButton
          active={view === "kanban"}
          onClick={() => setView("kanban")}
          icon={<KanbanSquare className="h-4 w-4" />}
          label="Kanban"
        />
        <ViewButton
          active={view === "table"}
          onClick={() => setView("table")}
          icon={<TableIcon className="h-4 w-4" />}
          label="Table"
        />
      </div>

      {view === "table" ? (
        <DataTable
          objectType="opportunity"
          columns={tableColumns}
          rows={tableRows}
          views={views}
          initialViewId={initialViewId}
        />
      ) : (
        <KanbanView opportunities={opportunities} canWrite={canWrite} />
      )}
    </div>
  );
}

function ViewButton({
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
        "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "bg-primary/10 text-primary"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function KanbanView({
  opportunities,
  canWrite,
}: {
  opportunities: OpportunityWithRelations[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [dragId, setDragId] = React.useState<string | null>(null);
  const [overStage, setOverStage] = React.useState<OpportunityStage | null>(
    null,
  );
  const [, startTransition] = React.useTransition();

  function onDrop(stage: OpportunityStage) {
    const id = dragId;
    setDragId(null);
    setOverStage(null);
    if (!id) return;
    const current = opportunities.find((o) => o.id === id);
    if (!current || current.stage === stage) return;
    startTransition(async () => {
      await moveOpportunityStage(id, stage);
      router.refresh();
    });
  }

  return (
    <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
      {OPPORTUNITY_STAGES.map((stage) => {
        const items = opportunities.filter((o) => o.stage === stage);
        const total = items.reduce((s, o) => s + (o.amount ?? 0), 0);
        return (
          <div
            key={stage}
            onDragOver={(e) => {
              e.preventDefault();
              setOverStage(stage);
            }}
            onDragLeave={() => setOverStage((s) => (s === stage ? null : s))}
            onDrop={() => onDrop(stage)}
            className={cn(
              "flex w-72 shrink-0 flex-col rounded-xl border bg-muted/30 transition-colors",
              overStage === stage && "border-primary bg-primary/5",
            )}
          >
            <div className="flex items-center gap-2 px-3 py-2.5">
              <span className="text-sm font-semibold">
                {STAGE_LABELS[stage]}
              </span>
              <Badge variant="muted">{items.length}</Badge>
              <span className="ml-auto text-xs text-muted-foreground">
                {formatCurrency(total)}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-2 px-2 pb-2">
              {items.map((opp) => (
                <div
                  key={opp.id}
                  draggable={canWrite}
                  onDragStart={() => canWrite && setDragId(opp.id)}
                  onDragEnd={() => setDragId(null)}
                  className={cn(
                    "rounded-lg border bg-card p-3 shadow-sm transition-opacity",
                    canWrite && "cursor-grab active:cursor-grabbing",
                    dragId === opp.id && "opacity-50",
                  )}
                >
                  <Link
                    href={`/opportunities/${opp.id}`}
                    className="text-sm font-medium hover:text-primary"
                  >
                    {opp.name}
                  </Link>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {opp.company?.name ?? "No company"}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-sm font-semibold">
                      {formatCurrency(opp.amount)}
                    </span>
                    {opp.closeDate ? (
                      <span className="text-xs text-muted-foreground">
                        {formatDate(opp.closeDate)}
                      </span>
                    ) : null}
                  </div>
                  <div
                    className="mt-2"
                    draggable={false}
                    onDragStart={(e) => e.preventDefault()}
                  >
                    <StageSelect
                      id={opp.id}
                      stage={opp.stage}
                      className="w-full"
                      readOnly={!canWrite}
                    />
                  </div>
                </div>
              ))}
              {items.length === 0 ? (
                <div className="rounded-lg border border-dashed py-6 text-center text-xs text-muted-foreground">
                  Drop here
                </div>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
