import Link from "next/link";
import { Building2, CircleDollarSign, Star, User } from "lucide-react";
import { listFavoritesWithRecords } from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import type { TargetType } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { FavoriteStar } from "@/components/data-table/favorite-star";

const typeIcon: Record<TargetType, typeof User> = {
  person: User,
  company: Building2,
  opportunity: CircleDollarSign,
};

const typeLabel: Record<TargetType, string> = {
  person: "Person",
  company: "Company",
  opportunity: "Opportunity",
};

export default async function FavoritesPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const favorites = await listFavoritesWithRecords(user.id);

  return (
    <div>
      <PageHeader
        title="Favorites"
        description={`${favorites.length} starred record${favorites.length === 1 ? "" : "s"}`}
      />
      <div className="p-4 md:p-8">
        {favorites.length === 0 ? (
          <div className="rounded-xl border bg-card p-10 text-center">
            <Star className="mx-auto mb-3 h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">
              No favorites yet. Star a person, company, or opportunity to pin it
              here and in the sidebar.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border bg-card divide-y">
            {favorites.map((fav) => {
              const Icon = typeIcon[fav.targetType];
              return (
                <div
                  key={fav.id}
                  className="flex items-center gap-3 px-4 py-3 hover:bg-accent/40"
                >
                  <FavoriteStar
                    targetType={fav.targetType}
                    targetId={fav.targetId}
                    favorite
                  />
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <Link
                    href={fav.href}
                    className="font-medium hover:text-primary"
                  >
                    {fav.label}
                  </Link>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {typeLabel[fav.targetType]}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
