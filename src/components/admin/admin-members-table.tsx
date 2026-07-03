"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Ban, Check, Copy, RotateCcw, Send, UserPlus, X } from "lucide-react";
import {
  bulkUpdateRolesAction,
  inviteMemberAction,
  removeMemberAction,
  resendInvitationAction,
  revokeInvitationAction,
  setMemberActiveAction,
  updateMemberRoleAction,
} from "@/lib/actions";
import {
  ROLES,
  ROLE_LABELS,
  type Invitation,
  type Role,
  type WorkspaceMember,
} from "@/lib/data/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn, formatRelative, initials } from "@/lib/utils";

const selectStyles =
  "h-9 rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

type RoleFilter = "all" | Role;
type StatusFilter = "all" | "active" | "inactive";

export function AdminMembersTable({
  members,
  invitations,
  currentUserId,
  adminCount,
}: {
  members: WorkspaceMember[];
  invitations: Invitation[];
  currentUserId: string;
  adminCount: number;
}) {
  const [search, setSearch] = React.useState("");
  const [roleFilter, setRoleFilter] = React.useState<RoleFilter>("all");
  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [selected, setSelected] = React.useState<Set<string>>(new Set());
  const [pending, startTransition] = React.useTransition();

  const q = search.trim().toLowerCase();
  const filtered = members.filter((m) => {
    if (roleFilter !== "all" && m.role !== roleFilter) return false;
    if (statusFilter === "active" && !m.active) return false;
    if (statusFilter === "inactive" && m.active) return false;
    if (q && !`${m.name} ${m.email}`.toLowerCase().includes(q)) return false;
    return true;
  });

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }
  const allShownSelected =
    filtered.length > 0 && filtered.every((m) => selected.has(m.id));
  function toggleAll() {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allShownSelected) filtered.forEach((m) => next.delete(m.id));
      else filtered.forEach((m) => next.add(m.id));
      return next;
    });
  }

  function bulkSetRole(role: Role) {
    const ids = [...selected];
    if (ids.length === 0) return;
    startTransition(async () => {
      await bulkUpdateRolesAction(ids, role);
      setSelected(new Set());
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Invite a teammate</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={inviteMemberAction} className="flex flex-wrap items-end gap-3">
            <div className="min-w-[200px] flex-1 space-y-1.5">
              <Label htmlFor="invite-email">Email</Label>
              <Input
                id="invite-email"
                name="email"
                type="email"
                placeholder="teammate@company.com"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="invite-role">Role</Label>
              <select id="invite-role" name="role" defaultValue="member" className={selectStyles}>
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <InviteButton />
          </form>
          <p className="mt-2 text-xs text-muted-foreground">
            No email is sent — copy the invite link from the pending list below and share it directly.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="gap-3">
          <CardTitle>Members ({members.length})</CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or email…"
              className="h-9 max-w-xs"
            />
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilter)}
              className={selectStyles}
              aria-label="Filter by role"
            >
              <option value="all">All roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className={selectStyles}
              aria-label="Filter by status"
            >
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Deactivated</option>
            </select>
          </div>
          {selected.size > 0 ? (
            <div className="flex flex-wrap items-center gap-2 rounded-md bg-muted/50 px-3 py-2 text-sm">
              <span className="font-medium">{selected.size} selected</span>
              <span className="text-muted-foreground">— set role to</span>
              {ROLES.map((r) => (
                <Button
                  key={r}
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => bulkSetRole(r)}
                >
                  {ROLE_LABELS[r]}
                </Button>
              ))}
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setSelected(new Set())}
                className="ml-auto"
              >
                Clear
              </Button>
            </div>
          ) : null}
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="w-8 py-2">
                    <input
                      type="checkbox"
                      aria-label="Select all"
                      checked={allShownSelected}
                      onChange={toggleAll}
                      className="h-4 w-4 rounded border-input"
                    />
                  </th>
                  <th className="py-2 pr-3 font-medium">Member</th>
                  <th className="py-2 pr-3 font-medium">Last active</th>
                  <th className="py-2 pr-3 font-medium">Role</th>
                  <th className="py-2 pr-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {filtered.map((member) => (
                  <MemberRow
                    key={member.id}
                    member={member}
                    isSelf={member.id === currentUserId}
                    isLastAdmin={member.role === "admin" && member.active && adminCount <= 1}
                    selected={selected.has(member.id)}
                    onToggle={() => toggle(member.id)}
                  />
                ))}
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-muted-foreground">
                      No members match your filters.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Pending invitations ({invitations.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {invitations.length === 0 ? (
            <p className="text-sm text-muted-foreground">No pending invitations.</p>
          ) : (
            <ul className="divide-y">
              {invitations.map((invite) => (
                <InvitationRow key={invite.id} invite={invite} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function InviteButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending}>
      <UserPlus className="h-4 w-4" />
      {pending ? "Inviting…" : "Send invite"}
    </Button>
  );
}

function MemberRow({
  member,
  isSelf,
  isLastAdmin,
  selected,
  onToggle,
}: {
  member: WorkspaceMember;
  isSelf: boolean;
  isLastAdmin: boolean;
  selected: boolean;
  onToggle: () => void;
}) {
  const [pending, startTransition] = React.useTransition();

  function onRole(role: Role) {
    if (role === member.role) return;
    startTransition(() => updateMemberRoleAction(member.id, role));
  }
  function onToggleActive() {
    const next = !member.active;
    if (!next && !window.confirm(`Deactivate ${member.name}? They won't be able to sign in.`)) return;
    startTransition(() => setMemberActiveAction(member.id, next));
  }
  function onRemove() {
    if (!window.confirm(`Remove ${member.name} from the workspace? This deletes their account.`)) return;
    startTransition(() => removeMemberAction(member.id));
  }

  return (
    <tr className={cn(!member.active && "opacity-60")}>
      <td className="py-3">
        <input
          type="checkbox"
          aria-label={`Select ${member.name}`}
          checked={selected}
          onChange={onToggle}
          className="h-4 w-4 rounded border-input"
        />
      </td>
      <td className="py-3 pr-3">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            {member.avatarUrl ? (
              <AvatarImage src={member.avatarUrl} alt={member.name} />
            ) : null}
            <AvatarFallback className="text-[10px]">
              {initials(member.name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-medium">
              {member.name}
              {isSelf ? <Badge variant="muted" className="ml-2">You</Badge> : null}
              {!member.active ? (
                <Badge variant="warning" className="ml-2">Deactivated</Badge>
              ) : null}
            </p>
            <p className="truncate text-xs text-muted-foreground">{member.email}</p>
          </div>
        </div>
      </td>
      <td className="py-3 pr-3 text-muted-foreground">
        {member.lastActiveAt ? formatRelative(member.lastActiveAt) : "Never"}
      </td>
      <td className="py-3 pr-3">
        <select
          value={member.role}
          disabled={pending || isLastAdmin}
          title={isLastAdmin ? "Can't change the only admin's role" : undefined}
          onChange={(e) => onRole(e.target.value as Role)}
          className={selectStyles}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
      </td>
      <td className="py-3 pr-1">
        <div className="flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={pending || isSelf || isLastAdmin}
            title={
              isSelf
                ? "You can't deactivate yourself"
                : member.active
                  ? "Deactivate"
                  : "Reactivate"
            }
            onClick={onToggleActive}
            className={member.active ? "text-muted-foreground hover:text-amber-600" : "text-emerald-600"}
          >
            {member.active ? <Ban className="h-4 w-4" /> : <RotateCcw className="h-4 w-4" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={pending || isSelf || isLastAdmin}
            title={isSelf ? "You can't remove yourself" : "Remove member"}
            onClick={onRemove}
            className="text-muted-foreground hover:text-destructive"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </td>
    </tr>
  );
}

function InvitationRow({ invite }: { invite: Invitation }) {
  const [pending, startTransition] = React.useTransition();
  const [copied, setCopied] = React.useState(false);

  function copyLink() {
    const url = `${window.location.origin}/invite/${invite.token}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{invite.email}</p>
        <p className="text-xs text-muted-foreground">
          Invited as {ROLE_LABELS[invite.role]}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copyLink}>
          {copied ? (
            <>
              <Check className="h-4 w-4" /> Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" /> Copy link
            </>
          )}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          title="Refresh the invite link"
          onClick={() =>
            startTransition(() => resendInvitationAction(invite.email, invite.role))
          }
        >
          <Send className="h-4 w-4" /> Resend
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={pending}
          title="Revoke invitation"
          onClick={() => startTransition(() => revokeInvitationAction(invite.id))}
          className="text-muted-foreground hover:text-destructive"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </li>
  );
}
