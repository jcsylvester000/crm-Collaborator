"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle, Download, Paperclip, Save } from "lucide-react";
import {
  clearAttachmentsAction,
  deleteAllRecordsAction,
  exportWorkspaceAction,
  updateAttachmentCapAction,
} from "@/lib/actions";
import type { AttachmentStats, TargetType } from "@/lib/data/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatBytes } from "@/lib/utils";

const RECORD_LABELS: Record<TargetType, string> = {
  person: "people",
  company: "companies",
  opportunity: "opportunities",
};

export function AdminDataPanel({
  attachmentCapMb,
  capMax,
  attachments,
  counts,
}: {
  attachmentCapMb: number;
  capMax: number;
  attachments: AttachmentStats;
  counts: Record<TargetType, number>;
}) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Paperclip className="h-4 w-4" /> Attachment storage
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            {attachments.count} file{attachments.count === 1 ? "" : "s"} stored ·{" "}
            {formatBytes(attachments.totalBytes)} total. Files are held in the
            database (base64 / Postgres <code>bytea</code>).
          </p>
          <form
            action={updateAttachmentCapAction}
            className="flex flex-wrap items-end gap-3"
          >
            <div className="space-y-1.5">
              <Label htmlFor="cap">Max upload size (MB)</Label>
              <Input
                id="cap"
                name="attachmentCapMb"
                type="number"
                min={1}
                max={capMax}
                step={1}
                defaultValue={attachmentCapMb}
                className="h-9 w-28"
              />
            </div>
            <SaveCapButton />
            <span className="pb-2 text-xs text-muted-foreground">
              Ceiling {capMax} MB (serverless body limit).
            </span>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-4 w-4" /> Export workspace
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Download a JSON snapshot of members, companies, people,
            opportunities, notes, and tasks. Passwords and attachment binaries
            are excluded.
          </p>
          <ExportButton />
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4" /> Danger zone
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            These actions are permanent and cannot be undone. They require a
            typed confirmation.
          </p>

          {(Object.keys(RECORD_LABELS) as TargetType[]).map((type) => (
            <DangerRow
              key={type}
              label={`Delete all ${RECORD_LABELS[type]}`}
              detail={`${counts[type]} record${counts[type] === 1 ? "" : "s"} — also removes their notes, tasks, attachments, and timeline.`}
              confirmWord="DELETE"
              onConfirm={() => deleteAllRecordsAction(type)}
            />
          ))}

          <DangerRow
            label="Clear all attachments"
            detail={`${attachments.count} file${attachments.count === 1 ? "" : "s"} across every record.`}
            confirmWord="CLEAR"
            onConfirm={() => clearAttachmentsAction()}
          />
        </CardContent>
      </Card>
    </div>
  );
}

function SaveCapButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      <Save className="h-4 w-4" /> {pending ? "Saving…" : "Save"}
    </Button>
  );
}

function ExportButton() {
  const [pending, startTransition] = React.useTransition();
  function run() {
    startTransition(async () => {
      const json = await exportWorkspaceAction();
      if (!json) return;
      const blob = new Blob([json], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `workspace-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  }
  return (
    <Button type="button" variant="outline" onClick={run} disabled={pending}>
      <Download className="h-4 w-4" /> {pending ? "Preparing…" : "Export JSON"}
    </Button>
  );
}

function DangerRow({
  label,
  detail,
  confirmWord,
  onConfirm,
}: {
  label: string;
  detail: string;
  confirmWord: string;
  onConfirm: () => Promise<void>;
}) {
  const [pending, startTransition] = React.useTransition();

  function run() {
    const answer = window.prompt(
      `${label}\n\n${detail}\n\nType ${confirmWord} to confirm.`,
    );
    if (answer !== confirmWord) return;
    startTransition(() => onConfirm());
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-destructive/30 bg-destructive/5 p-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{detail}</p>
      </div>
      <Button
        type="button"
        variant="destructive"
        size="sm"
        disabled={pending}
        onClick={run}
      >
        {pending ? "Working…" : label}
      </Button>
    </div>
  );
}
