import {
  getCompanies,
  getOpportunities,
  getPeople,
  listFavorites,
  listViews,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import {
  canWrite,
  STAGE_LABELS,
  type OpportunityStage,
} from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { OpportunitiesView } from "@/components/opportunities-view";
import { CreateRecordDialog } from "@/components/create-record-dialog";
import type {
  BadgeVariant,
  TableColumn,
  TableRow,
} from "@/components/data-table/types";
import { formatCurrency, formatDate } from "@/lib/utils";

const stageBadge: Record<OpportunityStage, BadgeVariant> = {
  new: "muted",
  screening: "secondary",
  meeting: "secondary",
  proposal: "warning",
  customer: "success",
  lost: "muted",
};

const columns: TableColumn[] = [
  { key: "name", label: "Opportunity", primary: true, sortable: true, filterable: true },
  {
    key: "stage",
    label: "Stage",
    sortable: true,
    filterable: true,
    groupable: true,
  },
  {
    key: "company",
    label: "Company",
    sortable: true,
    filterable: true,
    groupable: true,
  },
  { key: "closeDate", label: "Close date", sortable: true },
  { key: "amount", label: "Amount", sortable: true, align: "right" },
];

export default async function OpportunitiesPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  const user = await getCurrentUser();
  const [opportunities, companies, people, views, favorites] =
    await Promise.all([
      getOpportunities(),
      getCompanies(),
      getPeople(),
      user ? listViews("opportunity", user.id) : Promise.resolve([]),
      user ? listFavorites(user.id) : Promise.resolve([]),
    ]);

  const favSet = new Set(
    favorites
      .filter((f) => f.targetType === "opportunity")
      .map((f) => f.targetId),
  );
  const openValue = opportunities
    .filter((o) => o.stage !== "customer" && o.stage !== "lost")
    .reduce((sum, o) => sum + (o.amount ?? 0), 0);
  const companyOptions = companies.map((c) => ({ id: c.id, label: c.name }));
  const peopleOptions = people.map((p) => ({
    id: p.id,
    label: `${p.firstName} ${p.lastName}`,
  }));
  const writable = !!user && canWrite(user.role);

  const rows: TableRow[] = opportunities.map((o) => ({
    id: o.id,
    href: `/opportunities/${o.id}`,
    favorite: favSet.has(o.id),
    targetType: "opportunity",
    cells: {
      name: { value: o.name, display: o.name },
      stage: {
        value: STAGE_LABELS[o.stage],
        display: STAGE_LABELS[o.stage],
        badge: stageBadge[o.stage],
      },
      company: {
        value: o.company?.name ?? null,
        display: o.company?.name ?? "",
      },
      closeDate: {
        value: o.closeDate ?? null,
        display: o.closeDate ? formatDate(o.closeDate) : "",
      },
      amount: {
        value: o.amount ?? null,
        display: o.amount != null ? formatCurrency(o.amount) : "",
      },
    },
  }));

  return (
    <div>
      <PageHeader
        title="Opportunities"
        description={`${opportunities.length} deals · ${formatCurrency(
          openValue,
        )} open pipeline`}
        action={
          writable ? (
            <CreateRecordDialog
              type="opportunity"
              companies={companyOptions}
              people={peopleOptions}
            />
          ) : undefined
        }
      />
      <div className="p-4 md:p-8">
        <OpportunitiesView
          opportunities={opportunities}
          canWrite={writable}
          tableColumns={columns}
          tableRows={rows}
          views={views}
          initialViewId={view}
        />
      </div>
    </div>
  );
}
