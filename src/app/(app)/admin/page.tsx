import Link from "next/link";
import {
  Building2,
  CircleDollarSign,
  Mail,
  Paperclip,
  ShieldCheck,
  User,
  UserX,
} from "lucide-react";
import {
  getAttachmentStats,
  getCompanies,
  getMembers,
  getOpportunities,
  getPeople,
  getTasks,
  listAuditLogs,
  listInvitations,
} from "@/lib/data/repositories";
import {
  AUDIT_ACTION_LABELS,
  ROLE_LABELS,
  type Role,
} from "@/lib/data/types";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatBytes, formatCurrency, formatRelative } from "@/lib/utils";

export default async function AdminOverviewPage() {
  const [members, people, companies, opportunities, tasks, attachments, invitations, audit] =
    await Promise.all([
      getMembers(),
      getPeople(),
      getCompanies(),
      getOpportunities(),
      getTasks(),
      getAttachmentStats(),
      listInvitations(),
      listAuditLogs(6),
    ]);

  const activeMembers = members.filter((m) => m.active);
  const roleCounts = (["admin", "member", "viewer"] as Role[]).map((role) => ({
    role,
    count: members.filter((m) => m.role === role).length,
  }));
  const openValue = opportunities
    .filter((o) => o.stage !== "customer" && o.stage !== "lost")
    .reduce((s, o) => s + (o.amount ?? 0), 0);
  const openTasks = tasks.filter((t) => t.status !== "done").length;

  const stats = [
    { label: "Active members", value: String(activeMembers.length), sub: `${members.length} total`, icon: User },
    { label: "Deactivated", value: String(members.length - activeMembers.length), sub: "no sign-in", icon: UserX },
    { label: "Pending invites", value: String(invitations.length), sub: "unaccepted", icon: Mail },
    { label: "Open pipeline", value: formatCurrency(openValue), sub: `${opportunities.length} deals`, icon: CircleDollarSign },
    { label: "People", value: String(people.length), sub: `${companies.length} companies`, icon: Building2 },
    { label: "Attachments", value: String(attachments.count), sub: formatBytes(attachments.totalBytes), icon: Paperclip },
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-semibold tracking-tight">{s.value}</p>
                  <p className="truncate text-sm text-muted-foreground">
                    {s.label} · {s.sub}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Members by role</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {roleCounts.map((r) => (
                <li key={r.role} className="flex items-center gap-3">
                  <Badge variant="muted" className="capitalize">
                    {ROLE_LABELS[r.role]}
                  </Badge>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${members.length ? (r.count / members.length) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <span className="w-8 text-right text-sm font-medium tabular-nums">
                    {r.count}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
              <span>Open tasks: {openTasks}</span>
              <Link href="/admin/members" className="text-primary hover:underline">
                Manage members →
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4" /> Recent activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            {audit.length === 0 ? (
              <p className="text-sm text-muted-foreground">No admin activity yet.</p>
            ) : (
              <ul className="space-y-3">
                {audit.map((entry) => (
                  <li key={entry.id} className="flex gap-3 text-sm">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                    <div className="min-w-0">
                      <p>
                        <span className="font-medium">
                          {AUDIT_ACTION_LABELS[entry.action]}
                        </span>{" "}
                        — {entry.summary}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {entry.actorName ? `${entry.actorName} · ` : ""}
                        {formatRelative(entry.createdAt)}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/admin/audit"
              className="mt-4 inline-block text-sm font-medium text-primary hover:underline"
            >
              View full audit log →
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
