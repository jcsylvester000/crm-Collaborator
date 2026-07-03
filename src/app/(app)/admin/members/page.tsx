import {
  getMembers,
  listInvitations,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import { AdminMembersTable } from "@/components/admin/admin-members-table";

export default async function AdminMembersPage() {
  const user = await getCurrentUser();
  if (!user) return null;
  const [members, invitations] = await Promise.all([
    getMembers(),
    listInvitations(),
  ]);
  const adminCount = members.filter((m) => m.role === "admin" && m.active).length;

  return (
    <AdminMembersTable
      members={members}
      invitations={invitations}
      currentUserId={user.id}
      adminCount={adminCount}
    />
  );
}
