"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

type FieldType = "text" | "email" | "number" | "date" | "url" | "phone";

type InlineEditFieldProps = {
  label: string;
  value?: string;
  placeholder?: string;
  type?: FieldType;
  // Bound server action: (value: string) => Promise<void>
  action: (value: string) => Promise<void>;
  // When true, the field is display-only (e.g. for viewer-role users).
  readOnly?: boolean;
};

const INPUT_TYPE: Record<FieldType, string> = {
  text: "text",
  email: "email",
  number: "number",
  date: "date",
  url: "url",
  phone: "tel",
};

// Turn a typed value into an href (email → mailto, phone → tel, url → https).
function linkFor(type: FieldType, value: string): string | null {
  if (type === "email") return `mailto:${value}`;
  if (type === "phone") return `tel:${value.replace(/[^\d+]/g, "")}`;
  if (type === "url")
    return value.startsWith("http") ? value : `https://${value}`;
  return null;
}

export function InlineEditField({
  label,
  value,
  placeholder = "Empty",
  type = "text",
  action,
  readOnly = false,
}: InlineEditFieldProps) {
  const router = useRouter();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(value ?? "");
  const [pending, startTransition] = React.useTransition();

  React.useEffect(() => {
    setDraft(value ?? "");
  }, [value]);

  function commit() {
    setEditing(false);
    if ((draft ?? "") === (value ?? "")) return;
    startTransition(async () => {
      await action(draft);
      router.refresh();
    });
  }

  const href = value ? linkFor(type, value) : null;

  const valueDisplay = href ? (
    <a
      href={href}
      target={type === "url" ? "_blank" : undefined}
      rel="noopener noreferrer"
      className="truncate text-primary hover:underline"
    >
      {value}
    </a>
  ) : (
    <span className={cn("truncate", !value && "text-muted-foreground")}>
      {value || placeholder}
    </span>
  );

  if (readOnly) {
    return (
      <div className="grid grid-cols-3 items-center gap-2 py-2">
        <span className="text-sm text-muted-foreground">{label}</span>
        <div className="col-span-2 flex px-2 text-sm">{valueDisplay}</div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 items-center gap-2 py-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="col-span-2">
        {editing ? (
          <input
            autoFocus
            type={INPUT_TYPE[type]}
            aria-label={label}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") {
                setDraft(value ?? "");
                setEditing(false);
              }
            }}
            className="h-8 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        ) : href ? (
          // Linked value: keep the link clickable, edit via the pencil.
          <div
            className={cn(
              "group flex h-8 items-center gap-2 rounded-md px-2 text-sm",
              pending && "opacity-50",
            )}
          >
            {valueDisplay}
            <button
              type="button"
              aria-label={`Edit ${label}`}
              onClick={() => setEditing(true)}
              className="ml-auto shrink-0 text-muted-foreground opacity-60 transition-opacity hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none"
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            aria-label={`Edit ${label}`}
            onClick={() => setEditing(true)}
            className={cn(
              "group flex h-8 w-full items-center gap-2 rounded-md px-2 text-left text-sm transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              !value && "text-muted-foreground",
              pending && "opacity-50",
            )}
          >
            <span className="truncate">{value || placeholder}</span>
            <Pencil className="ml-auto h-3 w-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-50" />
          </button>
        )}
      </div>
    </div>
  );
}
