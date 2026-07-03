import { listAuditLogs } from "@/lib/data/repositories";
import { AdminAuditFeed } from "@/components/admin/admin-audit-feed";

export default async function AdminAuditPage() {
  const entries = await listAuditLogs(200);
  return <AdminAuditFeed entries={entries} />;
}
