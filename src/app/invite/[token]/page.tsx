import Link from "next/link";
import { getInvitationByToken } from "@/lib/data/repositories";
import { ROLE_LABELS } from "@/lib/data/types";
import { AcceptInvitationForm } from "@/components/accept-invitation-form";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const invitation = await getInvitationByToken(token);

  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 p-4">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-lg font-bold text-primary-foreground">
            C
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {invitation ? "Join Collaborator" : "Invitation unavailable"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {invitation
              ? invitation.invitedByName
                ? `${invitation.invitedByName} invited you to the workspace`
                : "You've been invited to the workspace"
              : "This invitation link is invalid or has expired."}
          </p>
        </div>

        {invitation ? (
          <AcceptInvitationForm
            token={token}
            email={invitation.email}
            roleLabel={ROLE_LABELS[invitation.role]}
          />
        ) : (
          <div className="rounded-xl border bg-card p-6 text-center shadow-sm">
            <p className="text-sm text-muted-foreground">
              Ask an admin to send you a fresh invitation, or{" "}
              <Link
                href="/login"
                className="font-medium text-primary hover:underline"
              >
                sign in
              </Link>{" "}
              if you already have an account.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
