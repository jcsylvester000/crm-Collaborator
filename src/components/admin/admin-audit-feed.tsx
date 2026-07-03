"use client";

import * as React from "react";
import {
  AUDIT_ACTION_LABELS,
  AUDIT_ACTIONS,
  type AuditAction,
  type AuditLogEntry,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/utils";

const ACTION_TONE: Partial<Record<AuditAction, string>> = {
  member_removed: "bg-rose-500",
  member_deactivated: "bg-amber-500",
  records_bulk_deleted: "bg-rose-500",
  attachments_cleared: "bg-rose-500",
  member_reactivated: "bg-emerald-500",
  login: "bg-slate-400",
};

export function AdminAuditFeed({ entries }: { entries: AuditLogEntry[] }) {
  const [search, setSearch] = React.useState("");
  const [action, setAction] = React.useState<"all" | AuditAction>("all");

  const q = search.trim().toLowerCase();
  const filtered = entries.filter((e) => {
    if (action !== "all" && e.action !== action) return false;
    if (q && !`${e.summary} ${e.actorName ?? ""}`.toLowerCase().includes(q))
      return false;
    return true;
  });

  return (
    <Card>
      <CardContent className="p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search the audit log…"
            className="h-9 max-w-xs"
          />
          <select
            value={action}
            onChange={(e) => setAction(e.target.value as "all" | AuditAction)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Filter by action"
          >
            <option value="all">All actions</option>
            {AUDIT_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {AUDIT_ACTION_LABELS[a]}
              </option>
            ))}
          </select>
          <span className="ml-auto text-sm text-muted-foreground">
            {filtered.length} of {entries.length}
          </span>
        </div>

        {filtered.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            {entries.length === 0
              ? "No audit events recorded yet."
              : "No events match your filters."}
          </p>
        ) : (
          <ul className="space-y-4">
            {filtered.map((e) => (
              <li key={e.id} className="flex gap-3">
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${ACTION_TONE[e.action] ?? "bg-primary"}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="muted">{AUDIT_ACTION_LABELS[e.action]}</Badge>
                    <span className="text-sm">{e.summary}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {e.actorName ? `${e.actorName} · ` : ""}
                    {formatDateTime(e.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
