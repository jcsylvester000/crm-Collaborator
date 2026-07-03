import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import {
  getWorkspaceSettings,
  listFavoritesWithRecords,
} from "@/lib/data/repositories";
import { canManageTeam, canWrite } from "@/lib/data/types";
import { Sidebar } from "@/components/shell/sidebar";
import { Topbar } from "@/components/shell/topbar";
import { CommandMenu } from "@/components/command-menu";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const writable = canWrite(user.role);
  const isAdmin = canManageTeam(user.role);
  const [favorites, settings] = await Promise.all([
    listFavoritesWithRecords(user.id),
    getWorkspaceSettings(),
  ]);

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar
        canWrite={writable}
        isAdmin={isAdmin}
        favorites={favorites}
        brand={settings.name}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          userName={user.name}
          userEmail={user.email}
          userAvatarUrl={user.avatarUrl}
          canWrite={writable}
          isAdmin={isAdmin}
          brand={settings.name}
        />
        <main className="flex-1 overflow-y-auto scrollbar-thin">
          {children}
        </main>
      </div>
      <CommandMenu />
    </div>
  );
}
