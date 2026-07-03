import {
  getCompanies,
  getOpportunities,
  getPeople,
  listCalendarEventsWithLinks,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import { PageHeader } from "@/components/page-header";
import { CalendarView } from "@/components/calendar/calendar-view";
import type { RecordOptions } from "@/components/calendar/event-modal";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  if (!user) return null;

  const [events, people, companies, opportunities] = await Promise.all([
    listCalendarEventsWithLinks(user.id),
    getPeople(),
    getCompanies(),
    getOpportunities(),
  ]);

  const recordOptions: RecordOptions = {
    people: people.map((p) => ({
      id: p.id,
      label: `${p.firstName} ${p.lastName}`,
    })),
    companies: companies.map((c) => ({ id: c.id, label: c.name })),
    opportunities: opportunities.map((o) => ({ id: o.id, label: o.name })),
  };

  return (
    <div>
      <PageHeader
        title="Calendar"
        description={`${events.length} appointment${events.length === 1 ? "" : "s"}`}
      />
      <div className="p-4 md:p-8">
        <CalendarView events={events} recordOptions={recordOptions} />
      </div>
    </div>
  );
}
