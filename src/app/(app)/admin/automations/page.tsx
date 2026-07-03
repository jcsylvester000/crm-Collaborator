import { listAutomations } from "@/lib/data/repositories";
import { AdminAutomations } from "@/components/admin/admin-automations";

export default async function AdminAutomationsPage() {
  const automations = await listAutomations();
  return <AdminAutomations automations={automations} />;
}
