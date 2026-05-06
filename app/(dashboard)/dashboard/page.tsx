import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { TaskStatus } from "@prisma/client";

export const metadata = { title: "Dashboard — TaskFlow" };

export default async function DashboardPage() {
  const session = await getSession();
  const userId = session!.user.id;

  const [taskCounts, recentTasks, teamCount] = await Promise.all([
    db.task.groupBy({
      by: ["status"],
      where: { ownerId: userId },
      _count: { _all: true }
    }),
    db.task.findMany({
      where: { ownerId: userId },
      orderBy: { updatedAt: "desc" },
      take: 5,
      include: { team: { select: { name: true } } }
    }),
    db.membership.count({ where: { userId } })
  ]);

  const countByStatus = (status: TaskStatus) =>
    taskCounts.find((g) => g.status === status)?._count._all ?? 0;

  const statusColor: Record<TaskStatus, string> = {
    TODO: "bg-gray-100 text-gray-800",
    IN_PROGRESS: "bg-blue-100 text-blue-800",
    DONE: "bg-green-100 text-green-800",
    CANCELLED: "bg-red-100 text-red-800"
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">Welcome back, {session!.user.name}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {(["TODO", "IN_PROGRESS", "DONE", "CANCELLED"] as TaskStatus[]).map((status) => (
          <div key={status} className="card text-center">
            <div className="text-3xl font-bold text-gray-900">{countByStatus(status)}</div>
            <div className="text-sm text-gray-500 mt-1">{status.replace("_", " ")}</div>
          </div>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-4">
        <div className="card">
          <div className="text-2xl font-bold text-gray-900">{teamCount}</div>
          <div className="text-sm text-gray-500 mt-1">Teams joined</div>
        </div>
        <div className="card flex items-center justify-between">
          <div>
            <div className="font-medium text-gray-900">Quick actions</div>
            <div className="text-sm text-gray-500 mt-1">Create a task or team</div>
          </div>
          <div className="flex gap-2">
            <Link href="/tasks" className="btn-primary text-xs">New Task</Link>
            <Link href="/teams" className="btn-secondary text-xs">New Team</Link>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Recent Tasks</h2>
        {recentTasks.length === 0 ? (
          <div className="card text-center text-gray-500">
            No tasks yet.{" "}
            <Link href="/tasks" className="text-brand-600 hover:underline">Create your first task</Link>
          </div>
        ) : (
          <div className="space-y-2">
            {recentTasks.map((task) => (
              <Link
                key={task.id}
                href={`/tasks/${task.id}`}
                className="card flex items-center justify-between hover:border-brand-300 transition-colors"
              >
                <div>
                  <div className="font-medium text-gray-900">{task.title}</div>
                  {task.team && <div className="text-xs text-gray-500 mt-0.5">{task.team.name}</div>}
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor[task.status]}`}>
                  {task.status.replace("_", " ")}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
