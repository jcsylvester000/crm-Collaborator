import {
  getCompanies,
  listFavorites,
  listViews,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import { canWrite } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { CreateRecordDialog } from "@/components/create-record-dialog";
import { DataTable } from "@/components/data-table/data-table";
import type { TableColumn, TableRow } from "@/components/data-table/types";
import { formatCurrency } from "@/lib/utils";

const columns: TableColumn[] = [
  { key: "name", label: "Name", primary: true, sortable: true, filterable: true },
  { key: "domain", label: "Domain", sortable: true, filterable: true },
  { key: "address", label: "Address", filterable: true, groupable: true },
  {
    key: "employees",
    label: "Employees",
    sortable: true,
    align: "right",
  },
  {
    key: "revenue",
    label: "Annual revenue",
    sortable: true,
    align: "right",
  },
];

export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  const user = await getCurrentUser();
  const [companies, views, favorites] = await Promise.all([
    getCompanies(),
    user ? listViews("company", user.id) : Promise.resolve([]),
    user ? listFavorites(user.id) : Promise.resolve([]),
  ]);
  const favSet = new Set(
    favorites.filter((f) => f.targetType === "company").map((f) => f.targetId),
  );
  const writable = !!user && canWrite(user.role);

  const rows: TableRow[] = companies.map((c) => ({
    id: c.id,
    href: `/companies/${c.id}`,
    favorite: favSet.has(c.id),
    targetType: "company",
    cells: {
      name: { value: c.name, display: c.name },
      domain: { value: c.domainName ?? null, display: c.domainName ?? "" },
      address: { value: c.address ?? null, display: c.address ?? "" },
      employees: {
        value: c.employees ?? null,
        display: c.employees != null ? String(c.employees) : "",
      },
      revenue: {
        value: c.annualRevenue ?? null,
        display: c.annualRevenue != null ? formatCurrency(c.annualRevenue) : "",
      },
    },
  }));

  return (
    <div>
      <PageHeader
        title="Companies"
        description={`${companies.length} organizations`}
        action={writable ? <CreateRecordDialog type="company" /> : undefined}
      />
      <div className="p-4 md:p-8">
        <DataTable
          objectType="company"
          columns={columns}
          rows={rows}
          views={views}
          initialViewId={view}
        />
      </div>
    </div>
  );
}
