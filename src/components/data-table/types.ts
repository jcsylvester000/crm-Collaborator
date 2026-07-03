import type { TargetType } from "@/lib/data/types";

export type BadgeVariant =
  | "default"
  | "secondary"
  | "success"
  | "warning"
  | "muted";

export type TableCell = {
  // Raw value used for sorting, filtering, and grouping.
  value: string | number | null;
  // Human-readable text to render.
  display: string;
  // Optional badge styling (e.g. opportunity stage).
  badge?: BadgeVariant;
};

export type TableColumn = {
  key: string;
  label: string;
  align?: "left" | "right";
  sortable?: boolean; // default true
  filterable?: boolean; // default false
  groupable?: boolean; // default false
  primary?: boolean; // rendered as the link to the record
};

export type TableRow = {
  id: string;
  href: string;
  favorite: boolean;
  targetType: TargetType;
  cells: Record<string, TableCell>;
};
