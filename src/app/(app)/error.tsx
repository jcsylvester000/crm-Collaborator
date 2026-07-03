"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";

// Error boundary for the authenticated app. Catches failures from data
// routes (e.g. a database/query error) and renders a recoverable fallback
// inside the app shell instead of Next's raw error page.
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold">This view couldn&apos;t load</h2>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">
          Something went wrong while loading this data. If you just connected a
          database, make sure the Prisma client is generated (<code>npx prisma
          generate</code>) and the migration has run.
        </p>
      </div>
      <Button onClick={() => reset()}>Try again</Button>
    </div>
  );
}
