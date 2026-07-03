"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Building2, CircleDollarSign, Search, User } from "lucide-react";
import { searchAction } from "@/lib/actions";
import type { SearchResult } from "@/lib/data/repositories";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";

const typeIcon = {
  person: User,
  company: Building2,
  opportunity: CircleDollarSign,
};

const typePath = {
  person: "people",
  company: "companies",
  opportunity: "opportunities",
};

export function CommandMenu() {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [results, setResults] = React.useState<SearchResult[]>([]);

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen((prev) => !prev);
      }
    }
    document.addEventListener("keydown", onKeyDown);
    // Allow other components to open the menu (e.g. the top bar button).
    function onOpen() {
      setOpen(true);
    }
    document.addEventListener("collaborator:open-command", onOpen);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("collaborator:open-command", onOpen);
    };
  }, []);

  React.useEffect(() => {
    let active = true;
    if (!query.trim()) {
      setResults([]);
      return;
    }
    searchAction(query).then((res) => {
      if (active) setResults(res);
    });
    return () => {
      active = false;
    };
  }, [query]);

  function go(path: string) {
    setOpen(false);
    setQuery("");
    router.push(path);
  }

  const trimmedQuery = query.trim();

  return (
    <CommandMenuContext.Provider value={{ open: () => setOpen(true) }}>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          placeholder="Search records or jump to…"
          value={query}
          onValueChange={setQuery}
        />
        <CommandList>
          <CommandEmpty>Type to search records.</CommandEmpty>

          {results.length > 0 && (
            <CommandGroup heading="Records">
              {results.map((result) => {
                const Icon = typeIcon[result.type];
                return (
                  <CommandItem
                    key={`${result.type}-${result.id}`}
                    value={`${result.type}-${result.id}`}
                    onSelect={() =>
                      go(`/${typePath[result.type]}/${result.id}`)
                    }
                  >
                    <Icon className="h-4 w-4 text-muted-foreground" />
                    <span>{result.title}</span>
                    {result.subtitle ? (
                      <span className="ml-auto text-xs text-muted-foreground">
                        {result.subtitle}
                      </span>
                    ) : null}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          )}

          {trimmedQuery !== "" && (
            <CommandGroup heading="Search">
              <CommandItem
                value={`search-everywhere-${trimmedQuery}`}
                onSelect={() =>
                  go(`/search?q=${encodeURIComponent(trimmedQuery)}`)
                }
              >
                <Search className="h-4 w-4 text-muted-foreground" />
                <span>
                  Search everywhere for &ldquo;{trimmedQuery}&rdquo;
                </span>
              </CommandItem>
            </CommandGroup>
          )}

          {trimmedQuery !== "" && results.length === 0 && (
            <div className="px-3 py-3 text-sm text-muted-foreground">
              No records match &ldquo;{query}&rdquo;.
            </div>
          )}

          <CommandGroup heading="Navigate">
            <CommandItem value="home dashboard" onSelect={() => go("/home")}>
              Go to Home
            </CommandItem>
            <CommandItem value="people contacts" onSelect={() => go("/people")}>
              <User className="h-4 w-4 text-muted-foreground" /> Go to People
            </CommandItem>
            <CommandItem
              value="companies organizations"
              onSelect={() => go("/companies")}
            >
              <Building2 className="h-4 w-4 text-muted-foreground" /> Go to
              Companies
            </CommandItem>
            <CommandItem
              value="opportunities deals pipeline"
              onSelect={() => go("/opportunities")}
            >
              <CircleDollarSign className="h-4 w-4 text-muted-foreground" /> Go
              to Opportunities
            </CommandItem>
            <CommandItem value="tasks" onSelect={() => go("/tasks")}>
              Go to Tasks
            </CommandItem>
            <CommandItem value="notes" onSelect={() => go("/notes")}>
              Go to Notes
            </CommandItem>
            <CommandItem value="settings" onSelect={() => go("/settings")}>
              Go to Settings
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </CommandMenuContext.Provider>
  );
}

type CommandMenuContextValue = { open: () => void };
const CommandMenuContext = React.createContext<CommandMenuContextValue | null>(
  null,
);

export function openCommandMenu() {
  document.dispatchEvent(new Event("collaborator:open-command"));
}
