import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2 } from "lucide-react";
import {
  getCompany,
  getOpportunitiesByCompany,
  getPeopleByCompany,
} from "@/lib/data/repositories";
import { deleteCompanyAction, updateCompanyField } from "@/lib/actions";
import { getCurrentUser } from "@/lib/auth";
import { canWrite, STAGE_LABELS } from "@/lib/data/types";
import {
  getEventsForTarget,
  listAttachments,
  listFavorites,
} from "@/lib/data/repositories";
import { PageHeader } from "@/components/page-header";
import { ActivityPanel } from "@/components/activity-panel";
import { AppointmentsMini } from "@/components/calendar/appointments-mini";
import { AttachmentsPanel } from "@/components/attachments-panel";
import { DeleteRecordButton } from "@/components/delete-record-button";
import { FavoriteStar } from "@/components/data-table/favorite-star";
import { InlineEditField } from "@/components/inline-edit-field";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { formatCurrency, initials } from "@/lib/utils";

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [company, user] = await Promise.all([getCompany(id), getCurrentUser()]);
  if (!company) notFound();
  const writable = !!user && canWrite(user.role);
  const favorites = user ? await listFavorites(user.id) : [];
  const isFavorite = favorites.some(
    (f) => f.targetType === "company" && f.targetId === company.id,
  );

  const [people, opportunities] = await Promise.all([
    getPeopleByCompany(id),
    getOpportunitiesByCompany(id),
  ]);
  const attachments = await listAttachments("company", company.id);
  const appointments = user
    ? await getEventsForTarget(user.id, "company", company.id)
    : [];

  return (
    <div>
      <PageHeader
        title={company.name}
        description={company.domainName}
        action={
          <div className="flex items-center gap-3">
            <Link
              href="/companies"
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> Back to Companies
            </Link>
            <FavoriteStar
              targetType="company"
              targetId={company.id}
              favorite={isFavorite}
              className="border"
            />
            {writable ? (
              <DeleteRecordButton
                action={deleteCompanyAction.bind(null, company.id)}
                recordLabel={company.name}
              />
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 p-4 md:p-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <Card className="p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Building2 className="h-6 w-6" />
              </span>
              <p className="font-semibold">{company.name}</p>
            </div>
            <div className="divide-y">
              <InlineEditField
                label="Name"
                value={company.name}
                readOnly={!writable}
                action={updateCompanyField.bind(null, company.id, "name")}
              />
              <InlineEditField
                label="Domain"
                type="url"
                value={company.domainName}
                readOnly={!writable}
                action={updateCompanyField.bind(null, company.id, "domainName")}
              />
              <InlineEditField
                label="Address"
                value={company.address}
                readOnly={!writable}
                action={updateCompanyField.bind(null, company.id, "address")}
              />
              <InlineEditField
                label="Employees"
                type="number"
                value={company.employees?.toString()}
                readOnly={!writable}
                action={updateCompanyField.bind(null, company.id, "employees")}
              />
              <InlineEditField
                label="Annual revenue"
                type="number"
                value={company.annualRevenue?.toString()}
                readOnly={!writable}
                action={updateCompanyField.bind(
                  null,
                  company.id,
                  "annualRevenue",
                )}
              />
              <InlineEditField
                label="LinkedIn"
                type="url"
                value={company.linkedinUrl}
                readOnly={!writable}
                action={updateCompanyField.bind(null, company.id, "linkedinUrl")}
              />
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold">People</h2>
            {people.length === 0 ? (
              <p className="text-sm text-muted-foreground">No people linked.</p>
            ) : (
              <ul className="space-y-2">
                {people.map((person) => (
                  <li key={person.id}>
                    <Link
                      href={`/people/${person.id}`}
                      className="flex items-center gap-2 text-sm hover:text-primary"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-[10px] font-semibold text-primary">
                        {initials(`${person.firstName} ${person.lastName}`)}
                      </span>
                      {person.firstName} {person.lastName}
                      <span className="ml-auto text-xs text-muted-foreground">
                        {person.jobTitle}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Card className="p-5">
            <h2 className="mb-3 text-sm font-semibold">Opportunities</h2>
            {opportunities.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No opportunities yet.
              </p>
            ) : (
              <ul className="divide-y">
                {opportunities.map((opp) => (
                  <li
                    key={opp.id}
                    className="flex items-center gap-3 py-2 first:pt-0"
                  >
                    <Link
                      href={`/opportunities/${opp.id}`}
                      className="text-sm font-medium hover:text-primary"
                    >
                      {opp.name}
                    </Link>
                    <Badge variant="secondary" className="ml-auto">
                      {STAGE_LABELS[opp.stage]}
                    </Badge>
                    <span className="w-24 text-right text-sm">
                      {formatCurrency(opp.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <AppointmentsMini
            targetType="company"
            targetId={company.id}
            recordLabel={company.name}
            events={appointments}
          />
          <AttachmentsPanel
            targetType="company"
            targetId={company.id}
            attachments={attachments}
            canWrite={writable}
          />
          <ActivityPanel
            targetType="company"
            targetId={company.id}
            canWrite={writable}
          />
        </div>
      </div>
    </div>
  );
}
