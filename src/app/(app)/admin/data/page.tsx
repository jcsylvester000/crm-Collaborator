import {
  getAttachmentStats,
  getCompanies,
  getOpportunities,
  getPeople,
  getWorkspaceSettings,
} from "@/lib/data/repositories";
import { ATTACHMENT_CAP_MB_MAX } from "@/lib/data/types";
import { AdminDataPanel } from "@/components/admin/admin-data-panel";

export default async function AdminDataPage() {
  const [settings, attachments, people, companies, opportunities] =
    await Promise.all([
      getWorkspaceSettings(),
      getAttachmentStats(),
      getPeople(),
      getCompanies(),
      getOpportunities(),
    ]);

  return (
    <AdminDataPanel
      attachmentCapMb={settings.attachmentCapMb}
      capMax={ATTACHMENT_CAP_MB_MAX}
      attachments={attachments}
      counts={{
        person: people.length,
        company: companies.length,
        opportunity: opportunities.length,
      }}
    />
  );
}
