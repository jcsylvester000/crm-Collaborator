import Link from "next/link";
import { Building2, CircleDollarSign, Search, User } from "lucide-react";
import { searchRecords, type SearchResult } from "@/lib/data/repositories";
import type { TargetType } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { Input } from "@/components/ui/input";

const GROUPS: {
  type: TargetType;
  label: string;
  path: string;
  icon: typeof User;
}[] = [
  { type: "person", label: "People", path: "people", icon: User },
  { type: "company", label: "Companies", path: "companies", icon: Building2 },
  {
    type: "opportunity",
    label: "Opportunities",
    path: "opportunities",
    icon: CircleDollarSign,
  },
];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const results = query ? await searchRecords(query, 200) : [];

  const grouped = GROUPS.map((group) => ({
    ...group,
    items: results.filter((r) => r.type === group.type),
  })).filter((group) => group.items.length > 0);

  return (
    <div>
      <PageHeader
        title="Search"
        description={
          query
            ? `${results.length} result${results.length === 1 ? "" : "s"} for “${query}”`
            : "Search across people, companies, and opportunities"
        }
      />

      <div className="mx-auto max-w-2xl space-y-6 p-4 md:p-8">
        <form action="/search" method="get">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              name="q"
              defaultValue={query}
              autoFocus
              placeholder="Search records…"
              className="h-11 pl-9 text-base"
            />
          </div>
        </form>

        {query === "" ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            Type a name, company, or deal to get started.
          </p>
        ) : results.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">
            No records match “{query}”.
          </p>
        ) : (
          <div className="space-y-6">
            {grouped.map((group) => {
              const Icon = group.icon;
              return (
                <section key={group.type}>
                  <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <Icon className="h-4 w-4" /> {group.label}
                    <span className="font-normal">({group.items.length})</span>
                  </h2>
                  <div className="overflow-hidden rounded-xl border bg-card divide-y">
                    {group.items.map((result: SearchResult) => (
                      <Link
                        key={`${result.type}-${result.id}`}
                        href={`/${group.path}/${result.id}`}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-accent/40"
                      >
                        <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="font-medium">{result.title}</span>
                        {result.subtitle ? (
                          <span className="ml-auto text-sm text-muted-foreground">
                            {result.subtitle}
                          </span>
                        ) : null}
                      </Link>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
