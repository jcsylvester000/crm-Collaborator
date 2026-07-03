"use client";

import { useFormStatus } from "react-dom";
import { updateWorkspaceSettingsAction } from "@/lib/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function SaveButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" disabled={pending}>
      {pending ? "Saving…" : "Save"}
    </Button>
  );
}

// Admin-only editor for the workspace name (shown as the app brand).
export function WorkspaceNameForm({ name }: { name: string }) {
  return (
    <form
      action={updateWorkspaceSettingsAction}
      className="flex items-end gap-3"
    >
      <div className="flex-1 space-y-1.5">
        <Label htmlFor="workspace-name">Workspace name</Label>
        <Input id="workspace-name" name="name" defaultValue={name} required />
      </div>
      <SaveButton />
    </form>
  );
}
