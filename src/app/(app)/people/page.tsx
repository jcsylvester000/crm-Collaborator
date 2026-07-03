import {
  getCompanies,
  getPeople,
  listFavorites,
  listViews,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import { canWrite } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { CreateRecordDialog } from "@/components/create-record-dialog";
import { DataTable } from "@/components/data-table/data-table";
import type { TableColumn, TableRow } from "@/components/data-table/types";

const columns: TableColumn[] = [
  { key: "name", label: "Name", primary: true, sortable: true, filterable: true },
  { key: "jobTitle", label: "Job title", sortable: true, filterable: true },
  {
    key: "company",
    label: "Company",
    sortable: true,
    filterable: true,
    groupable: true,
  },
  { key: "email", label: "Email", filterable: true },
  { key: "city", label: "City", filterable: true, groupable: true },
];

export default async function PeoplePage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  const user = await getCurrentUser();
  const [people, companies, views, favorites] = await Promise.all([
    getPeople(),
    getCompanies(),
    user ? listViews("person", user.id) : Promise.resolve([]),
    user ? listFavorites(user.id) : Promise.resolve([]),
  ]);
  const favSet = new Set(
    favorites.filter((f) => f.targetType === "person").map((f) => f.targetId),
  );
  const companyOptions = companies.map((c) => ({ id: c.id, label: c.name }));
  const writable = !!user && canWrite(user.role);

  const rows: TableRow[] = people.map((p) => {
    const fullName = `${p.firstName} ${p.lastName}`;
    return {
      id: p.id,
      href: `/people/${p.id}`,
      favorite: favSet.has(p.id),
      targetType: "person",
      cells: {
        name: { value: fullName, display: fullName },
        jobTitle: { value: p.jobTitle ?? null, display: p.jobTitle ?? "" },
        company: {
          value: p.company?.name ?? null,
          display: p.company?.name ?? "",
        },
        email: { value: p.email ?? null, display: p.email ?? "" },
        city: { value: p.city ?? null, display: p.city ?? "" },
      },
    };
  });

  return (
    <div>
      <PageHeader
        title="People"
        description={`${people.length} contacts`}
        action={
          writable ? (
            <CreateRecordDialog type="person" companies={companyOptions} />
          ) : undefined
        }
      />
      <div className="p-4 md:p-8">
        <DataTable
          objectType="person"
          columns={columns}
          rows={rows}
          views={views}
          initialViewId={view}
        />
      </div>
    </div>
  );
}
