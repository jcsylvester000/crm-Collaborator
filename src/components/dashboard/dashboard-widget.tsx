import type { ReactNode } from "react";
import Link from "next/link";
import {
  Building2,
  CalendarDays,
  CheckSquare,
  CircleDollarSign,
  Clock,
  Percent,
  TrendingUp,
  User,
} from "lucide-react";
import {
  APPOINTMENT_TYPE_COLORS,
  STAGE_LABELS,
  type WidgetType,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Donut,
  PipelineBarChart,
  type BarDatum,
  type DonutSegment,
} from "@/components/dashboard-charts";
export type DashboardData = {
  stats: Record<
    "open_pipeline" | "won_value" | "win_rate" | "open_deals" | "people_count" | "companies_count" | "open_tasks_count",
    string
  >;
  barData: BarDatum[];
  donut: DonutSegment[];
  totalDeals: number;
  topOpps: { id: string; name: string; stage: string; company: string; amount: string }[];
  myTasks: { id: string; title: string; due?: string }[];
  upcoming: { id: string; title: string; when: string; color: string }[];
  recent: { id: string; summary: string; who?: string; when: string; href?: string; label?: string }[];
};

const STAT_ICON: Record<string, typeof User> = {
  open_pipeline: CircleDollarSign,
  won_value: TrendingUp,
  win_rate: Percent,
  open_deals: CircleDollarSign,
  people_count: User,
  companies_count: Building2,
  open_tasks_count: CheckSquare,
};

const STAT_LABEL: Record<string, string> = {
  open_pipeline: "Open pipeline",
  won_value: "Won",
  win_rate: "Win rate",
  open_deals: "Open deals",
  people_count: "People",
  companies_count: "Companies",
  open_tasks_count: "Open tasks",
};

function StatCard({ type, value }: { type: string; value: string }) {
  const Icon = STAT_ICON[type] ?? CircleDollarSign;
  return (
    <Card className="h-full">
      <CardContent className="flex items-center gap-4 p-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <p className="text-2xl font-semibold tracking-tight">{value}</p>
          <p className="text-sm text-muted-foreground">{STAT_LABEL[type]}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function Panel({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

// Renders one dashboard widget's content by type. Data is computed on the
// server and passed in; this stays presentational.
export function DashboardWidget({
  type,
  data,
}: {
  type: WidgetType;
  data: DashboardData;
}) {
  switch (type) {
    case "open_pipeline":
    case "won_value":
    case "win_rate":
    case "open_deals":
    case "people_count":
    case "companies_count":
    case "open_tasks_count":
      return <StatCard type={type} value={data.stats[type]} />;

    case "pipeline_by_stage":
      return (
        <Panel title="Pipeline value by stage">
          <PipelineBarChart data={data.barData} />
          <Link href="/opportunities" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
            View all opportunities →
          </Link>
        </Panel>
      );

    case "deal_outcomes":
      return (
        <Panel title="Deal outcomes">
          <Donut segments={data.donut} centerLabel="deals" centerValue={String(data.totalDeals)} />
        </Panel>
      );

    case "top_opportunities":
      return (
        <Panel title="Top open opportunities">
          {data.topOpps.length === 0 ? (
            <p className="text-sm text-muted-foreground">No open opportunities.</p>
          ) : (
            <ul className="divide-y">
              {data.topOpps.map((o) => (
                <li key={o.id} className="flex items-center gap-3 py-2.5 first:pt-0">
                  <Link href={`/opportunities/${o.id}`} className="font-medium hover:text-primary">{o.name}</Link>
                  <Badge variant="muted">{STAGE_LABELS[o.stage as keyof typeof STAGE_LABELS] ?? o.stage}</Badge>
                  <span className="ml-auto text-sm text-muted-foreground">{o.company}</span>
                  <span className="w-24 text-right text-sm font-medium tabular-nums">{o.amount}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      );

    case "my_tasks":
      return (
        <Panel title={<span className="flex items-center gap-2"><CheckSquare className="h-4 w-4" /> My open tasks</span>}>
          {data.myTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">All caught up.</p>
          ) : (
            <ul className="space-y-3">
              {data.myTasks.map((t) => (
                <li key={t.id} className="text-sm">
                  <p className="font-medium">{t.title}</p>
                  {t.due ? <p className="text-xs text-muted-foreground">Due {t.due}</p> : null}
                </li>
              ))}
            </ul>
          )}
          <Link href="/tasks" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">View all tasks →</Link>
        </Panel>
      );

    case "upcoming_appointments":
      return (
        <Panel title={<span className="flex items-center gap-2"><CalendarDays className="h-4 w-4" /> Upcoming appointments</span>}>
          {data.upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nothing scheduled.</p>
          ) : (
            <ul className="space-y-3">
              {data.upcoming.map((e) => (
                <li key={e.id} className="flex items-center gap-2 text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: e.color }} />
                  <span className="truncate font-medium">{e.title}</span>
                  <span className="ml-auto shrink-0 text-xs text-muted-foreground">{e.when}</span>
                </li>
              ))}
            </ul>
          )}
          <Link href="/calendar" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">Open calendar →</Link>
        </Panel>
      );

    case "recent_activity":
      return (
        <Panel title={<span className="flex items-center gap-2"><Clock className="h-4 w-4" /> Recent activity</span>}>
          {data.recent.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recent activity.</p>
          ) : (
            <ul className="space-y-3">
              {data.recent.map((a) => (
                <li key={a.id} className="flex gap-3 text-sm">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <div className="min-w-0">
                    <p>
                      {a.summary}
                      {a.href && a.label ? (
                        <>
                          {" — "}
                          <Link href={a.href} className="text-primary hover:underline">{a.label}</Link>
                        </>
                      ) : null}
                    </p>
                    <p className="text-xs text-muted-foreground">{a.who ? `${a.who} · ` : ""}{a.when}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      );

    default:
      return null;
  }
}
