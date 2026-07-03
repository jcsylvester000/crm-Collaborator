import Link from "next/link";

// Branded 404 — shown when a record id doesn't resolve (notFound()) or for
// any unknown route.
export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-muted/40 p-8 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
        C
      </div>
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Not found</h1>
        <p className="text-sm text-muted-foreground">
          The page or record you&apos;re looking for doesn&apos;t exist.
        </p>
      </div>
      <Link
        href="/home"
        className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Back to Home
      </Link>
    </main>
  );
}
