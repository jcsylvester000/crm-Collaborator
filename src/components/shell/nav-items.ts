import {
  Building2,
  CalendarDays,
  CheckSquare,
  CircleDollarSign,
  Home,
  Search,
  Settings,
  Shield,
  Star,
  StickyNote,
  Upload,
  User,
  type LucideIcon,
} from "lucide-react";

export type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  // Only shown to users who can write (admin/member) — hidden from viewers.
  writeOnly?: boolean;
};

export const NAV: NavItem[] = [
  { href: "/home", label: "Home", icon: Home },
  { href: "/search", label: "Search", icon: Search },
  { href: "/favorites", label: "Favorites", icon: Star },
  { href: "/people", label: "People", icon: User },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/opportunities", label: "Opportunities", icon: CircleDollarSign },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/notes", label: "Notes", icon: StickyNote },
  { href: "/import", label: "Import", icon: Upload, writeOnly: true },
];

// Shown only to admins (see layout's isAdmin gate), rendered just above
// Settings in the footer nav.
export const ADMIN_ITEM: NavItem = {
  href: "/admin",
  label: "Admin",
  icon: Shield,
};

export const SETTINGS_ITEM: NavItem = {
  href: "/settings",
  label: "Settings",
  icon: Settings,
};
