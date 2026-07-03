"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { changePasswordAction, updateProfileAction } from "@/lib/actions";
import type { WorkspaceMember } from "@/lib/data/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function SaveButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving…" : label}
    </Button>
  );
}

export function ProfileSettings({ user }: { user: WorkspaceMember }) {
  const [pwState, pwAction] = useActionState(changePasswordAction, {});

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Your profile</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={updateProfileAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" defaultValue={user.name} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="avatarUrl">Avatar URL (optional)</Label>
              <Input
                id="avatarUrl"
                name="avatarUrl"
                defaultValue={user.avatarUrl ?? ""}
                placeholder="https://…"
              />
            </div>
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">{user.email}</p>
              <SaveButton label="Save profile" />
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Change password</CardTitle>
        </CardHeader>
        <CardContent>
          <form action={pwAction} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="currentPassword">Current password</Label>
              <Input
                id="currentPassword"
                name="currentPassword"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="newPassword">New password</Label>
              <Input
                id="newPassword"
                name="newPassword"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </div>
            {pwState?.error ? (
              <p className="text-sm text-destructive">{pwState.error}</p>
            ) : null}
            {pwState?.success ? (
              <p className="text-sm text-green-600">{pwState.success}</p>
            ) : null}
            <div className="flex justify-end">
              <SaveButton label="Update password" />
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
