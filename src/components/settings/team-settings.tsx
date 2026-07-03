"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Check, Copy, UserPlus, X } from "lucide-react";
import {
  inviteMemberAction,
  removeMemberAction,
  revokeInvitationAction,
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
import { initials } from "@/lib/utils";

const selectStyles =
  "h-9 rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export function TeamSettings({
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
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Invite a teammate</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            action={inviteMemberAction}
            className="flex flex-wrap items-end gap-3"
          >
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
              <select
                id="invite-role"
                name="role"
                defaultValue="member"
                className={selectStyles}
              >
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
            No email is sent yet — copy the invite link below and share it
            directly.
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Members ({members.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="divide-y">
            {members.map((member) => (
              <MemberRow
                key={member.id}
                member={member}
                isSelf={member.id === currentUserId}
                isLastAdmin={member.role === "admin" && adminCount <= 1}
              />
            ))}
          </ul>
        </CardContent>
      </Card>

      {invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle>Pending invitations ({invitations.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {invitations.map((invite) => (
                <InvitationRow key={invite.id} invite={invite} />
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}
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
}: {
  member: WorkspaceMember;
  isSelf: boolean;
  isLastAdmin: boolean;
}) {
  const [pending, startTransition] = React.useTransition();

  function onRole(role: Role) {
    if (role === member.role) return;
    startTransition(() => updateMemberRoleAction(member.id, role));
  }

  function onRemove() {
    if (!window.confirm(`Remove ${member.name} from the workspace?`)) return;
    startTransition(() => removeMemberAction(member.id));
  }

  return (
    <li className="flex items-center gap-3 py-3">
      <Avatar className="h-8 w-8">
        {member.avatarUrl ? (
          <AvatarImage src={member.avatarUrl} alt={member.name} />
        ) : null}
        <AvatarFallback className="text-[10px]">
          {initials(member.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">
          {member.name}
          {isSelf ? (
            <Badge variant="muted" className="ml-2">
              You
            </Badge>
          ) : null}
        </p>
        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        <select
          value={member.role}
          disabled={pending || isLastAdmin}
          title={
            isLastAdmin ? "Can't change the only admin's role" : undefined
          }
          onChange={(e) => onRole(e.target.value as Role)}
          className={selectStyles}
        >
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {ROLE_LABELS[r]}
            </option>
          ))}
        </select>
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
    </li>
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
    <li className="flex items-center gap-3 py-3">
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
