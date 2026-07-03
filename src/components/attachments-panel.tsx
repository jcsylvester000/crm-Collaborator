"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Download, FileText, Paperclip, Trash2, Upload } from "lucide-react";
import { deleteAttachmentAction } from "@/lib/actions";
import {
  MAX_ATTACHMENT_BYTES,
  type Attachment,
  type TargetType,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export function AttachmentsPanel({
  targetType,
  targetId,
  attachments,
  canWrite,
}: {
  targetType: TargetType;
  targetId: string;
  attachments: Attachment[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [, startTransition] = React.useTransition();
  const inputRef = React.useRef<HTMLInputElement>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    if (file.size > MAX_ATTACHMENT_BYTES) {
      setError("File exceeds the 5 MB limit.");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }
    setUploading(true);
    const body = new FormData();
    body.append("file", file);
    body.append("targetType", targetType);
    body.append("targetId", targetId);
    try {
      const res = await fetch("/api/attachments", { method: "POST", body });
      if (!res.ok) {
        const j = (await res.json().catch(() => ({}))) as { error?: string };
        setError(j.error ?? "Upload failed.");
      } else {
        router.refresh();
      }
    } catch {
      setError("Upload failed.");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function onDelete(a: Attachment) {
    if (!window.confirm(`Delete ${a.fileName}?`)) return;
    startTransition(async () => {
      await deleteAttachmentAction(a.id, targetType, targetId);
      router.refresh();
    });
  }

  return (
    <section className="rounded-xl border bg-card">
      <header className="flex items-center gap-2 border-b px-5 py-3">
        <Paperclip className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Attachments</h2>
        <Badge variant="muted" className="ml-auto">
          {attachments.length}
        </Badge>
      </header>

      {canWrite ? (
        <div className="border-b p-4">
          <label
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 rounded-md border border-dashed px-4 py-2 text-sm hover:bg-accent",
              uploading && "pointer-events-none opacity-60",
            )}
          >
            <Upload className="h-4 w-4" />
            {uploading ? "Uploading…" : "Upload file"}
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              onChange={onFile}
              disabled={uploading}
            />
          </label>
          <span className="ml-2 text-xs text-muted-foreground">Up to 5 MB</span>
          {error ? (
            <p className="mt-2 text-sm text-destructive">{error}</p>
          ) : null}
        </div>
      ) : null}

      <ul className="divide-y">
        {attachments.length === 0 ? (
          <li className="px-5 py-4 text-sm text-muted-foreground">
            No attachments yet.
          </li>
        ) : (
          attachments.map((a) => {
            const url = `/api/attachments/${a.id}`;
            const isImage = a.mimeType.startsWith("image/");
            return (
              <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt={a.fileName}
                    className="h-10 w-10 shrink-0 rounded object-cover"
                  />
                ) : (
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-muted text-muted-foreground">
                    <FileText className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block truncate text-sm font-medium hover:text-primary"
                  >
                    {a.fileName}
                  </a>
                  <p className="text-xs text-muted-foreground">
                    {formatBytes(a.size)}
                    {a.uploaderName ? ` · ${a.uploaderName}` : ""}
                  </p>
                </div>
                <div className="ml-auto flex items-center gap-1">
                  <a
                    href={url}
                    download={a.fileName}
                    aria-label={`Download ${a.fileName}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent"
                  >
                    <Download className="h-4 w-4" />
                  </a>
                  {canWrite ? (
                    <button
                      type="button"
                      onClick={() => onDelete(a)}
                      aria-label={`Delete ${a.fileName}`}
                      className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
