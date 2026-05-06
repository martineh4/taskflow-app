import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { TaskStatus } from "@prisma/client";
import { CreateTaskButton } from "@/components/tasks/CreateTaskButton";

export const metadata = { title: "Tasks — TaskFlow" };

const statusColor: Record<TaskStatus, string> = {
  TODO: "bg-gray-100 text-gray-700",
  IN_PROGRESS: "bg-blue-100 text-blue-700",
  DONE: "bg-green-100 text-green-700",
  CANCELLED: "bg-red-100 text-red-700"
};

const priorityColor = { LOW: "text-gray-400", MEDIUM: "text-yellow-500", HIGH: "text-red-500" };

export default async function TasksPage() {
  const session = await getSession();
  const userId = session!.user.id;

  const tasks = await db.task.findMany({
    where: { ownerId: userId },
    include: { team: { select: { id: true, name: true } } },
    orderBy: { updatedAt: "desc" }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Tasks</h1>
        <CreateTaskButton />
      </div>

      {tasks.length === 0 ? (
        <div className="card text-center text-gray-500 py-12">
          No tasks yet. Create your first task to get started.
        </div>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => (
            <Link
              key={task.id}
              href={`/tasks/${task.id}`}
              className="card flex items-center justify-between gap-4 hover:border-brand-300 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900 truncate">{task.title}</div>
                <div className="flex items-center gap-2 mt-1">
                  {task.team && (
                    <span className="text-xs text-gray-500">{task.team.name}</span>
                  )}
                  {task.dueDate && (
                    <span className="text-xs text-gray-400">
                      Due {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`text-xs font-medium ${priorityColor[task.priority]}`}>
                  {task.priority}
                </span>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor[task.status]}`}>
                  {task.status.replace("_", " ")}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
