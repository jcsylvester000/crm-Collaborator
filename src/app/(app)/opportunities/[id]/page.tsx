import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getEventsForTarget,
  getOpportunity,
  listAttachments,
  listFavorites,
} from "@/lib/data/repositories";
import { deleteOpportunityAction, updateOpportunityField } from "@/lib/actions";
import { getCurrentUser } from "@/lib/auth";
import { canWrite } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { ActivityPanel } from "@/components/activity-panel";
import { AppointmentsMini } from "@/components/calendar/appointments-mini";
import { AttachmentsPanel } from "@/components/attachments-panel";
import { DeleteRecordButton } from "@/components/delete-record-button";
import { FavoriteStar } from "@/components/data-table/favorite-star";
import { InlineEditField } from "@/components/inline-edit-field";
import { StageSelect } from "@/components/stage-select";
import { Card } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";

export default async function OpportunityDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [opp, user] = await Promise.all([getOpportunity(id), getCurrentUser()]);
  if (!opp) notFound();
  const writable = !!user && canWrite(user.role);
  const favorites = user ? await listFavorites(user.id) : [];
  const isFavorite = favorites.some(
    (f) => f.targetType === "opportunity" && f.targetId === opp.id,
  );
  const attachments = await listAttachments("opportunity", opp.id);
  const appointments = user
    ? await getEventsForTarget(user.id, "opportunity", opp.id)
    : [];

  return (
    <div>
      <PageHeader
        title={opp.name}
        description={opp.company?.name}
        action={
          <div className="flex items-center gap-3">
            <Link
              href="/opportunities"
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Opportunities
            </Link>
            <FavoriteStar
              targetType="opportunity"
              targetId={opp.id}
              favorite={isFavorite}
              className="border"
            />
            {writable ? (
              <DeleteRecordButton
                action={deleteOpportunityAction.bind(null, opp.id)}
                recordLabel={opp.name}
              />
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 p-4 md:p-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Stage</span>
              <StageSelect id={opp.id} stage={opp.stage} readOnly={!writable} />
            </div>
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Amount</span>
              <span className="text-lg font-semibold">
                {formatCurrency(opp.amount)}
              </span>
            </div>

            <div className="divide-y border-t pt-2">
              <InlineEditField
                label="Name"
                value={opp.name}
                readOnly={!writable}
                action={updateOpportunityField.bind(null, opp.id, "name")}
              />
              <InlineEditField
                label="Amount"
                type="number"
                value={opp.amount?.toString()}
                readOnly={!writable}
                action={updateOpportunityField.bind(null, opp.id, "amount")}
              />
              <InlineEditField
                label="Close date"
                type="date"
                value={opp.closeDate?.slice(0, 10)}
                readOnly={!writable}
                action={updateOpportunityField.bind(null, opp.id, "closeDate")}
              />
            </div>

            <div className="mt-4 space-y-2 border-t pt-4 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Company</span>
                {opp.company ? (
                  <Link
                    href={`/companies/${opp.company.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {opp.company.name}
                  </Link>
                ) : (
                  <span>—</span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Point of contact</span>
                {opp.pointOfContact ? (
                  <Link
                    href={`/people/${opp.pointOfContact.id}`}
                    className="font-medium text-primary hover:underline"
                  >
                    {opp.pointOfContact.firstName} {opp.pointOfContact.lastName}
                  </Link>
                ) : (
                  <span>—</span>
                )}
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Owner</span>
                <span className="font-medium">{opp.owner?.name ?? "—"}</span>
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <AppointmentsMini
            targetType="opportunity"
            targetId={opp.id}
            recordLabel={opp.name}
            events={appointments}
          />
          <AttachmentsPanel
            targetType="opportunity"
            targetId={opp.id}
            attachments={attachments}
            canWrite={writable}
          />
          <ActivityPanel
            targetType="opportunity"
            targetId={opp.id}
            canWrite={writable}
          />
        </div>
      </div>
    </div>
  );
}
