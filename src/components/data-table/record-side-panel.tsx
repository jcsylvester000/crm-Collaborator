"use client";

import Link from "next/link";
import * as Dialog from "@radix-ui/react-dialog";
import { ExternalLink, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { FavoriteStar } from "./favorite-star";
import type { TableColumn, TableRow } from "./types";

// A slide-over "peek" of a record, opened from a list row. Shows the record's
// fields without navigating away; a link opens the full detail page.
export function RecordSidePanel({
  row,
  columns,
  onClose,
}: {
  row: TableRow | null;
  columns: TableColumn[];
  onClose: () => void;
}) {
  const open = row !== null;
  const primary = columns.find((c) => c.primary) ?? columns[0];
  const title = row && primary ? row.cells[primary.key]?.display : "";

  return (
    <Dialog.Root open={open} onOpenChange={(o) => (!o ? onClose() : undefined)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l bg-background shadow-xl duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right">
          {row ? (
            <>
              <div className="flex items-center gap-2 border-b px-5 py-4">
                <FavoriteStar
                  targetType={row.targetType}
                  targetId={row.id}
                  favorite={row.favorite}
                />
                <Dialog.Title className="truncate text-lg font-semibold">
                  {title || "Record"}
                </Dialog.Title>
                <div className="ml-auto flex items-center gap-1">
                  <Link
                    href={row.href}
                    className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-sm font-medium text-primary hover:bg-accent"
                  >
                    <ExternalLink className="h-4 w-4" /> Open
                  </Link>
                  <Dialog.Close
                    aria-label="Close panel"
                    className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <X className="h-4 w-4" />
                  </Dialog.Close>
                </div>
              </div>

              <Dialog.Description className="sr-only">
                Quick view of the selected record.
              </Dialog.Description>

              <div className="flex-1 overflow-y-auto p-5">
                <dl className="divide-y">
                  {columns.map((col) => {
                    const cell = row.cells[col.key];
                    if (!cell) return null;
                    return (
                      <div
                        key={col.key}
                        className="grid grid-cols-3 gap-2 py-2.5"
                      >
                        <dt className="text-sm text-muted-foreground">
                          {col.label}
                        </dt>
                        <dd className="col-span-2 text-sm">
                          {cell.badge ? (
                            <Badge variant={cell.badge}>{cell.display}</Badge>
                          ) : (
                            <span>{cell.display || "—"}</span>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              </div>
            </>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
