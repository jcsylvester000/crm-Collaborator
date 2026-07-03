import type { ReactNode } from "react";
import {
  getCompanies,
  getDashboardConfig,
  getOpportunities,
  getPeople,
  getRecentActivities,
  getTasks,
  listCalendarEvents,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import {
  APPOINTMENT_TYPE_COLORS,
  DASHBOARD_WIDGETS,
  DEFAULT_DASHBOARD,
  OPPORTUNITY_STAGES,
  STAGE_LABELS,
  type TargetType,
  type WidgetType,
} from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { DashboardGrid } from "@/components/dashboard/dashboard-grid";
import {
  DashboardWidget,
  type DashboardData,
} from "@/components/dashboard/dashboard-widget";
import { formatCurrency, formatDate, formatRelative } from "@/lib/utils";

const STAGE_COLORS: Record<string, string> = {
  new: "#94a3b8",
  screening: "#60a5fa",
  meeting: "#818cf8",
  proposal: "#fbbf24",
  customer: "#34d399",
  lost: "#fb7185",
};

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [opportunities, people, companies, tasks, events, activities, config] =
    await Promise.all([
      getOpportunities(),
      getPeople(),
      getCompanies(),
      getTasks(),
      listCalendarEvents(user.id),
      getRecentActivities(8),
      getDashboardConfig(user.id),
    ]);

  const openOpps = opportunities.filter(
    (o) => o.stage !== "customer" && o.stage !== "lost",
  );
  const wonOpps = opportunities.filter((o) => o.stage === "customer");
  const lostOpps = opportunities.filter((o) => o.stage === "lost");
  const pipelineValue = openOpps.reduce((s, o) => s + (o.amount ?? 0), 0);
  const wonValue = wonOpps.reduce((s, o) => s + (o.amount ?? 0), 0);
  const closed = wonOpps.length + lostOpps.length;
  const winRate = closed ? Math.round((wonOpps.length / closed) * 100) : 0;
  const openTasks = tasks.filter((t) => t.status !== "done");

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  function resolveActivity(targetType: TargetType, targetId: string) {
    if (targetType === "person") {
      const p = people.find((x) => x.id === targetId);
      return p
        ? { label: `${p.firstName} ${p.lastName}`, href: `/people/${p.id}` }
        : undefined;
    }
    if (targetType === "company") {
      const c = companies.find((x) => x.id === targetId);
      return c ? { label: c.name, href: `/companies/${c.id}` } : undefined;
    }
    const o = opportunities.find((x) => x.id === targetId);
    return o ? { label: o.name, href: `/opportunities/${o.id}` } : undefined;
  }

  const data: DashboardData = {
    stats: {
      open_pipeline: formatCurrency(pipelineValue),
      won_value: formatCurrency(wonValue),
      win_rate: `${winRate}%`,
      open_deals: String(openOpps.length),
      people_count: String(people.length),
      companies_count: String(companies.length),
      open_tasks_count: String(openTasks.length),
    },
    barData: OPPORTUNITY_STAGES.map((stage) => {
      const items = opportunities.filter((o) => o.stage === stage);
      return {
        label: STAGE_LABELS[stage],
        value: items.reduce((s, o) => s + (o.amount ?? 0), 0),
        count: items.length,
        color: STAGE_COLORS[stage],
      };
    }),
    donut: [
      { label: "Open", value: openOpps.length, color: "#60a5fa" },
      { label: "Won", value: wonOpps.length, color: "#34d399" },
      { label: "Lost", value: lostOpps.length, color: "#fb7185" },
    ],
    totalDeals: opportunities.length,
    topOpps: [...openOpps]
      .sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))
      .slice(0, 5)
      .map((o) => ({
        id: o.id,
        name: o.name,
        stage: o.stage,
        company: o.company?.name ?? "—",
        amount: formatCurrency(o.amount),
      })),
    myTasks: openTasks
      .filter((t) => t.assigneeId === user.id)
      .slice(0, 6)
      .map((t) => ({
        id: t.id,
        title: t.title,
        due: t.dueDate ? formatDate(t.dueDate) : undefined,
      })),
    upcoming: [...events]
      .filter((e) => new Date(e.endAt).getTime() >= startOfToday.getTime())
      .sort((a, b) => a.startAt.localeCompare(b.startAt))
      .slice(0, 6)
      .map((e) => ({
        id: e.id,
        title: e.title,
        when: e.allDay
          ? formatDate(e.startAt)
          : `${formatDate(e.startAt)} · ${new Date(e.startAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`,
        color: APPOINTMENT_TYPE_COLORS[e.type],
      })),
    recent: activities.map((a) => {
      const rec = resolveActivity(a.targetType, a.targetId);
      return {
        id: a.id,
        summary: a.summary,
        who: a.actorName,
        when: formatRelative(a.createdAt),
        href: rec?.href,
        label: rec?.label,
      };
    }),
  };

  const content = Object.fromEntries(
    DASHBOARD_WIDGETS.map((type) => [
      type,
      <DashboardWidget key={type} type={type} data={data} />,
    ]),
  ) as Record<WidgetType, ReactNode>;

  const widgets = config?.widgets ?? DEFAULT_DASHBOARD;

  return (
    <div>
      <PageHeader
        title={`Welcome back, ${user.name.split(" ")[0]}`}
        description="Here's what's happening across your workspace."
      />
      <div className="p-4 md:p-8">
        <DashboardGrid widgets={widgets} content={content} />
      </div>
    </div>
  );
}
