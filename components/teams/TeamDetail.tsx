"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Task, Team, User, Membership } from "@prisma/client";

type FullTeam = Team & {
  owner: Pick<User, "id" | "name" | "email">;
  memberships: (Membership & { user: Pick<User, "id" | "name" | "email"> })[];
  tasks: Task[];
};

interface Props {
  team: FullTeam;
  isOwner: boolean;
  currentUserId: string;
}

export function TeamDetail({ team, isOwner, currentUserId }: Props) {
  const router = useRouter();
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteError, setInviteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setInviteError("");
    setInviteLoading(true);

    const res = await fetch(`/api/teams/${team.id}/members`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: inviteEmail })
    });

    setInviteLoading(false);

    if (!res.ok) {
      const data = await res.json();
      setInviteError(data.error ?? "Failed to invite member");
      return;
    }

    setInviteEmail("");
    router.refresh();
  }

  async function handleRemoveMember(userId: string) {
    if (!confirm("Remove this member?")) return;
    await fetch(`/api/teams/${team.id}/members`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId })
    });
    router.refresh();
  }

  async function handleDeleteTeam() {
    if (!confirm("Delete this team? All team tasks will be unassigned.")) return;
    setDeleting(true);
    await fetch(`/api/teams/${team.id}`, { method: "DELETE" });
    router.push("/teams");
    router.refresh();
  }

  const statusColor: Record<string, string> = {
    TODO: "bg-gray-100 text-gray-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    DONE: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700"
  };

  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{team.name}</h1>
          {team.description && <p className="text-gray-500 mt-1">{team.description}</p>}
          <p className="text-sm text-gray-400 mt-1">Owned by {team.owner.name}</p>
        </div>
        {isOwner && (
          <button onClick={handleDeleteTeam} disabled={deleting} className="btn-danger text-sm">
            {deleting ? "Deleting..." : "Delete Team"}
          </button>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Members ({team.memberships.length})
          </h2>
          <ul className="space-y-2">
            {team.memberships.map(({ user, role }) => (
              <li key={user.id} className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-sm font-medium text-gray-900">
                    {user.name} {user.id === currentUserId && "(you)"}
                  </div>
                  <div className="text-xs text-gray-400">{user.email}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${role === "OWNER" ? "bg-brand-100 text-brand-700" : "bg-gray-100 text-gray-600"}`}>
                    {role}
                  </span>
                  {isOwner && user.id !== currentUserId && (
                    <button
                      onClick={() => handleRemoveMember(user.id)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {isOwner && (
            <form onSubmit={handleInvite} className="mt-4 pt-4 border-t border-gray-100 space-y-2">
              <label className="label">Invite by email</label>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="user@example.com"
                  required
                  className="input flex-1"
                />
                <button type="submit" disabled={inviteLoading} className="btn-primary shrink-0">
                  {inviteLoading ? "..." : "Invite"}
                </button>
              </div>
              {inviteError && <p className="text-xs text-red-500">{inviteError}</p>}
            </form>
          )}
        </div>

        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Team Tasks ({team.tasks.length})
          </h2>
          {team.tasks.length === 0 ? (
            <p className="text-sm text-gray-400">No tasks assigned to this team yet.</p>
          ) : (
            <ul className="space-y-2">
              {team.tasks.map((task) => (
                <li key={task.id}>
                  <Link
                    href={`/tasks/${task.id}`}
                    className="flex items-center justify-between gap-2 p-2 rounded-md hover:bg-gray-50"
                  >
                    <span className="text-sm text-gray-900 truncate">{task.title}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${statusColor[task.status]}`}>
                      {task.status.replace("_", " ")}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
