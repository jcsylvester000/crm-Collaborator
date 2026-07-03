import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { canManageTeam } from "@/lib/data/types";
import { PageHeader } from "@/components/page-header";
import { AdminNav } from "@/components/admin/admin-nav";

// Admin-only area. Every /admin route is gated here on the server, so a
// non-admin who guesses the URL is redirected home before any data loads.
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!canManageTeam(user.role)) redirect("/home");

  return (
    <div>
      <PageHeader
        title="Admin"
        description="Workspace controls, member management, and audit trail"
      />
      <div className="border-b px-4 md:px-8">
        <AdminNav />
      </div>
      <div className="p-4 md:p-8">{children}</div>
    </div>
  );
}
