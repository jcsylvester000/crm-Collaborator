import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import {
  getEventsForTarget,
  getPerson,
  listAttachments,
  listFavorites,
} from "@/lib/data/repositories";
import { deletePersonAction, updatePersonField } from "@/lib/actions";
import { getCurrentUser } from "@/lib/auth";
import { canWrite } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { ActivityPanel } from "@/components/activity-panel";
import { AppointmentsMini } from "@/components/calendar/appointments-mini";
import { AttachmentsPanel } from "@/components/attachments-panel";
import { DeleteRecordButton } from "@/components/delete-record-button";
import { FavoriteStar } from "@/components/data-table/favorite-star";
import { InlineEditField } from "@/components/inline-edit-field";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { initials } from "@/lib/utils";

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [person, user] = await Promise.all([getPerson(id), getCurrentUser()]);
  if (!person) notFound();
  const writable = !!user && canWrite(user.role);
  const favorites = user ? await listFavorites(user.id) : [];
  const isFavorite = favorites.some(
    (f) => f.targetType === "person" && f.targetId === person.id,
  );
  const attachments = await listAttachments("person", person.id);
  const appointments = user
    ? await getEventsForTarget(user.id, "person", person.id)
    : [];

  const fullName = `${person.firstName} ${person.lastName}`;

  return (
    <div>
      <PageHeader
        title={fullName}
        description={person.jobTitle}
        action={
          <div className="flex items-center gap-3">
            <Link
              href="/people"
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" /> Back to People
            </Link>
            <FavoriteStar
              targetType="person"
              targetId={person.id}
              favorite={isFavorite}
              className="border"
            />
            {writable ? (
              <DeleteRecordButton
                action={deletePersonAction.bind(null, person.id)}
                recordLabel={fullName}
              />
            ) : null}
          </div>
        }
      />

      <div className="grid gap-6 p-4 md:p-8 lg:grid-cols-3">
        <div className="lg:col-span-1">
          <Card className="p-5">
            <div className="mb-4 flex items-center gap-3">
              <Avatar className="h-12 w-12">
                <AvatarFallback>{initials(fullName)}</AvatarFallback>
              </Avatar>
              <div>
                <p className="font-semibold">{fullName}</p>
                {person.company ? (
                  <Link
                    href={`/companies/${person.company.id}`}
                    className="text-sm text-primary hover:underline"
                  >
                    {person.company.name}
                  </Link>
                ) : null}
              </div>
            </div>

            <div className="divide-y">
              <InlineEditField
                label="First name"
                value={person.firstName}
                readOnly={!writable}
                action={updatePersonField.bind(null, person.id, "firstName")}
              />
              <InlineEditField
                label="Last name"
                value={person.lastName}
                readOnly={!writable}
                action={updatePersonField.bind(null, person.id, "lastName")}
              />
              <InlineEditField
                label="Job title"
                value={person.jobTitle}
                readOnly={!writable}
                action={updatePersonField.bind(null, person.id, "jobTitle")}
              />
              <InlineEditField
                label="Email"
                type="email"
                value={person.email}
                readOnly={!writable}
                action={updatePersonField.bind(null, person.id, "email")}
              />
              <InlineEditField
                label="Phone"
                type="phone"
                value={person.phone}
                readOnly={!writable}
                action={updatePersonField.bind(null, person.id, "phone")}
              />
              <InlineEditField
                label="City"
                value={person.city}
                readOnly={!writable}
                action={updatePersonField.bind(null, person.id, "city")}
              />
              <InlineEditField
                label="LinkedIn"
                type="url"
                value={person.linkedinUrl}
                readOnly={!writable}
                action={updatePersonField.bind(null, person.id, "linkedinUrl")}
              />
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <AppointmentsMini
            targetType="person"
            targetId={person.id}
            recordLabel={fullName}
            events={appointments}
          />
          <AttachmentsPanel
            targetType="person"
            targetId={person.id}
            attachments={attachments}
            canWrite={writable}
          />
          <ActivityPanel
            targetType="person"
            targetId={person.id}
            canWrite={writable}
          />
        </div>
      </div>
    </div>
  );
}
