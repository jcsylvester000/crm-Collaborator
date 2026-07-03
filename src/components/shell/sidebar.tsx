"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Star } from "lucide-react";
import type { FavoriteWithRecord } from "@/lib/data/types";
import { cn } from "@/lib/utils";
import { ADMIN_ITEM, NAV, SETTINGS_ITEM } from "./nav-items";

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Sidebar({
  canWrite = true,
  isAdmin = false,
  favorites = [],
  brand = "Collaborator",
}: {
  canWrite?: boolean;
  isAdmin?: boolean;
  favorites?: FavoriteWithRecord[];
  brand?: string;
}) {
  const pathname = usePathname();
  const items = NAV.filter((item) => canWrite || !item.writeOnly);
  const footerItems = isAdmin ? [ADMIN_ITEM, SETTINGS_ITEM] : [SETTINGS_ITEM];

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r bg-card md:flex">
      <div className="flex h-14 items-center gap-2 px-5">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary text-sm font-bold text-primary-foreground">
          {brand.charAt(0).toUpperCase()}
        </div>
        <span className="truncate font-semibold tracking-tight">{brand}</span>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-2">
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}

        {favorites.length > 0 ? (
          <div className="pt-4">
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Favorites
            </p>
            {favorites.slice(0, 8).map((fav) => (
              <Link
                key={fav.id}
                href={fav.href}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  isActive(pathname, fav.href)
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" />
                <span className="truncate">{fav.label}</span>
              </Link>
            ))}
          </div>
        ) : null}
      </nav>

      <div className="space-y-1 border-t px-3 py-2">
        {footerItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                isActive(pathname, item.href)
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
