import { getCurrentUser } from "@/lib/auth";
import { canWrite } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { CsvImporter } from "@/components/csv-importer";

export default async function ImportPage() {
  const user = await getCurrentUser();
  const writable = !!user && canWrite(user.role);

  return (
    <div>
      <PageHeader
        title="Import"
        description="Bulk-add people or companies from a CSV file."
      />
      <div className="mx-auto max-w-3xl p-4 md:p-8">
        {writable ? (
          <CsvImporter />
        ) : (
          <div className="rounded-xl border bg-card p-8 text-center text-sm text-muted-foreground">
            You need edit access to import records. Ask an admin to change your
            role.
          </div>
        )}
      </div>
    </div>
  );
}
