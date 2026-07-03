"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Star } from "lucide-react";
import { toggleFavoriteAction } from "@/lib/actions";
import type { TargetType } from "@/lib/data/types";
import { cn } from "@/lib/utils";

export function FavoriteStar({
  targetType,
  targetId,
  favorite,
  className,
}: {
  targetType: TargetType;
  targetId: string;
  favorite: boolean;
  className?: string;
}) {
  const router = useRouter();
  const [, startTransition] = React.useTransition();
  const [on, setOn] = React.useState(favorite);

  React.useEffect(() => setOn(favorite), [favorite]);

  function toggle(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    setOn((v) => !v);
    startTransition(async () => {
      await toggleFavoriteAction(targetType, targetId);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={on ? "Remove from favorites" : "Add to favorites"}
      aria-pressed={on}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-md transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Star
        className={cn(
          "h-4 w-4 transition-colors",
          on ? "fill-amber-400 text-amber-400" : "text-muted-foreground",
        )}
      />
    </button>
  );
}
