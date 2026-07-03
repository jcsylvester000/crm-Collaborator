import Link from "next/link";
import {
  getCompanies,
  getMembers,
  getNotes,
  getOpportunities,
  getPeople,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import { canWrite } from "@/lib/data/types";
import { recordOptions, resolveTargets } from "@/lib/targets";
import { PageHeader } from "@/components/page-header";
import { AddNoteDialog } from "@/components/add-item-dialogs";
import { Card } from "@/components/ui/card";
import { formatRelative } from "@/lib/utils";

export default async function NotesPage() {
  const [notes, people, companies, opportunities, members, user] =
    await Promise.all([
      getNotes(),
      getPeople(),
      getCompanies(),
      getOpportunities(),
      getMembers(),
      getCurrentUser(),
    ]);
  const writable = !!user && canWrite(user.role);
  const records = recordOptions({ people, companies, opportunities });

  return (
    <div>
      <PageHeader
        title="Notes"
        description={`${notes.length} notes`}
        action={writable ? <AddNoteDialog records={records} /> : undefined}
      />
      <div className="space-y-3 p-4 md:p-8">
        {notes.length === 0 ? (
          <p className="text-sm text-muted-foreground">No notes yet.</p>
        ) : (
          notes.map((note) => {
            const targets = resolveTargets(note.targets, {
              people,
              companies,
              opportunities,
            });
            const author = members.find((m) => m.id === note.authorId);
            return (
              <Card key={note.id} className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{note.title}</p>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatRelative(note.createdAt)}
                  </span>
                </div>
                {note.body ? (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {note.body}
                  </p>
                ) : null}
                <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                  {author ? <span>{author.name}</span> : null}
                  {targets.map((target, index) => (
                    <span
                      key={`${target.href}-${index}`}
                      className="flex items-center gap-2"
                    >
                      {author || index > 0 ? <span>·</span> : null}
                      <Link
                        href={target.href}
                        className="text-primary hover:underline"
                      >
                        {target.label}
                      </Link>
                    </span>
                  ))}
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
