import {
  getMembers,
  getWorkspaceSettings,
  listInvitations,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import { canManageTeam, ROLE_LABELS } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { ProfileSettings } from "@/components/settings/profile-settings";
import { TeamSettings } from "@/components/settings/team-settings";
import { WorkspaceNameForm } from "@/components/settings/workspace-settings";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { initials } from "@/lib/utils";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const isAdmin = canManageTeam(user.role);
  const [members, invitations, settings] = await Promise.all([
    getMembers(),
    isAdmin ? listInvitations() : Promise.resolve([]),
    getWorkspaceSettings(),
  ]);
  const adminCount = members.filter((m) => m.role === "admin").length;

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Your profile, workspace, and team"
      />
      <div className="max-w-3xl space-y-8 p-4 md:p-8">
        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Account
          </h2>
          <ProfileSettings user={user} />
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Workspace
          </h2>
          <Card>
            <CardContent className="space-y-3 p-5 text-sm">
              {isAdmin ? (
                <WorkspaceNameForm name={settings.name} />
              ) : (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Name</span>
                  <span className="font-medium">{settings.name}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-muted-foreground">Your role</span>
                <Badge variant="secondary" className="capitalize">
                  {ROLE_LABELS[user.role]}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Database</span>
                <Badge variant="warning">
                  {process.env.DATABASE_URL
                    ? "Neon Postgres"
                    : "In-memory · Neon Postgres pending"}
                </Badge>
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="space-y-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
            Team
          </h2>
          {isAdmin ? (
            <TeamSettings
              members={members}
              invitations={invitations}
              currentUserId={user.id}
              adminCount={adminCount}
            />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Members ({members.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {members.map((member) => (
                    <li
                      key={member.id}
                      className="flex items-center gap-3 py-3"
                    >
                      <Avatar className="h-8 w-8">
                        {member.avatarUrl ? (
                          <AvatarImage src={member.avatarUrl} alt={member.name} />
                        ) : null}
                        <AvatarFallback className="text-[10px]">
                          {initials(member.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-medium">{member.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {member.email}
                        </p>
                      </div>
                      <Badge variant="muted" className="ml-auto capitalize">
                        {ROLE_LABELS[member.role]}
                      </Badge>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">
                  Only admins can invite or manage members.
                </p>
              </CardContent>
            </Card>
          )}
        </section>
      </div>
    </div>
  );
}
