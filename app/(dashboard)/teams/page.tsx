import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import Link from "next/link";
import { CreateTeamButton } from "@/components/teams/CreateTeamButton";

export const metadata = { title: "Teams — TaskFlow" };

export default async function TeamsPage() {
  const session = await getSession();
  const userId = session!.user.id;

  const teams = await db.team.findMany({
    where: { memberships: { some: { userId } } },
    include: {
      _count: { select: { memberships: true, tasks: true } },
      owner: { select: { id: true, name: true } }
    },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Teams</h1>
        <CreateTeamButton />
      </div>

      {teams.length === 0 ? (
        <div className="card text-center text-gray-500 py-12">
          You haven&apos;t joined any teams yet.
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {teams.map((team) => (
            <Link
              key={team.id}
              href={`/teams/${team.id}`}
              className="card hover:border-brand-300 transition-colors"
            >
              <div className="font-semibold text-gray-900">{team.name}</div>
              {team.description && (
                <div className="text-sm text-gray-500 mt-1 truncate">{team.description}</div>
              )}
              <div className="flex gap-4 mt-4 text-xs text-gray-400">
                <span>{team._count.memberships} members</span>
                <span>{team._count.tasks} tasks</span>
              </div>
              <div className="text-xs text-gray-400 mt-1">
                Owned by {team.owner.id === userId ? "you" : team.owner.name}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
