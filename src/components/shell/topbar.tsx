"use client";

import { LogOut, Search } from "lucide-react";
import { signOutAction } from "@/lib/actions";
import { openCommandMenu } from "@/components/command-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MobileNav } from "@/components/shell/mobile-nav";
import { initials } from "@/lib/utils";

export function Topbar({
  userName,
  userEmail,
  userAvatarUrl,
  canWrite = true,
  isAdmin = false,
  brand = "Collaborator",
}: {
  userName: string;
  userEmail: string;
  userAvatarUrl?: string;
  canWrite?: boolean;
  isAdmin?: boolean;
  brand?: string;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b bg-background px-4 md:px-6">
      <MobileNav canWrite={canWrite} isAdmin={isAdmin} brand={brand} />
      <button
        type="button"
        onClick={openCommandMenu}
        className="flex h-9 w-full max-w-sm items-center gap-2 rounded-md border bg-muted/40 px-3 text-sm text-muted-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Search className="h-4 w-4" />
        <span>Search…</span>
        <kbd className="ml-auto hidden rounded border bg-background px-1.5 font-mono text-[10px] sm:inline">
          ⌘K
        </kbd>
      </button>

      <DropdownMenu>
        <DropdownMenuTrigger className="ml-4 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <Avatar>
            {userAvatarUrl ? (
              <AvatarImage src={userAvatarUrl} alt={userName} />
            ) : null}
            <AvatarFallback>{initials(userName)}</AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel>
            <div className="font-medium text-foreground">{userName}</div>
            <div className="text-xs font-normal text-muted-foreground">
              {userEmail}
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <form action={signOutAction}>
            <button type="submit" className="w-full">
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onSelect={(event) => event.preventDefault()}
              >
                <LogOut className="h-4 w-4" /> Sign out
              </DropdownMenuItem>
            </button>
          </form>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
