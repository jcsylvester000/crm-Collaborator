import {
  getCompanies,
  getMembers,
  getOpportunities,
  getPeople,
  getTasks,
} from "@/lib/data/repositories";
import { getCurrentUser } from "@/lib/auth";
import { canWrite } from "@/lib/data/types";
import { recordOptions, resolveTargets } from "@/lib/targets";
import { PageHeader } from "@/components/page-header";
import { AddTaskDialog } from "@/components/add-item-dialogs";
import { TasksList, type TaskListItem } from "@/components/tasks-list";

export default async function TasksPage() {
  const [tasks, people, companies, opportunities, members, user] =
    await Promise.all([
      getTasks(),
      getPeople(),
      getCompanies(),
      getOpportunities(),
      getMembers(),
      getCurrentUser(),
    ]);
  const writable = !!user && canWrite(user.role);
  const records = recordOptions({ people, companies, opportunities });
  const memberOptions = members
    .filter((m) => m.active)
    .map((m) => ({ id: m.id, name: m.name }));

  const items: TaskListItem[] = tasks.map((task) => ({
    id: task.id,
    title: task.title,
    status: task.status,
    dueDate: task.dueDate,
    assigneeName: members.find((m) => m.id === task.assigneeId)?.name,
    targets: resolveTargets(task.targets, { people, companies, opportunities }),
  }));

  const open = items.filter((t) => t.status !== "done");

  return (
    <div>
      <PageHeader
        title="Tasks"
        description={`${open.length} open · ${items.length} total`}
        action={
          writable ? (
            <AddTaskDialog
              records={records}
              members={memberOptions}
              currentUserId={user?.id}
            />
          ) : undefined
        }
      />
      <div className="p-4 md:p-8">
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No tasks yet.</p>
        ) : (
          <TasksList tasks={items} canWrite={writable} />
        )}
      </div>
    </div>
  );
}
