"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Task, Attachment, User, Team } from "@prisma/client";
import { AttachmentList } from "@/components/tasks/AttachmentList";
import { UploadButton } from "@/components/tasks/UploadButton";

type FullTask = Task & {
  owner: Pick<User, "id" | "name" | "email">;
  team: Pick<Team, "id" | "name"> | null;
  attachments: (Attachment & { uploadedBy: Pick<User, "id" | "name"> })[];
};

interface Props {
  task: FullTask;
  isOwner: boolean;
  currentUserId: string;
}

const STATUSES = ["TODO", "IN_PROGRESS", "DONE", "CANCELLED"] as const;
const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;

export function TaskDetail({ task, isOwner }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const form = new FormData(e.currentTarget);
    const body: Record<string, string | null> = {
      title: form.get("title") as string,
      description: form.get("description") as string || "",
      status: form.get("status") as string,
      priority: form.get("priority") as string,
      dueDate: form.get("dueDate") ? new Date(form.get("dueDate") as string).toISOString() : null
    };

    const res = await fetch(`/api/tasks/${task.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });

    setSaving(false);

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to save");
      return;
    }

    setEditing(false);
    router.refresh();
  }

  async function handleDelete() {
    if (!confirm("Delete this task? This cannot be undone.")) return;
    setDeleting(true);

    await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
    router.push("/tasks");
    router.refresh();
  }

  const statusColor: Record<string, string> = {
    TODO: "bg-gray-100 text-gray-700",
    IN_PROGRESS: "bg-blue-100 text-blue-700",
    DONE: "bg-green-100 text-green-700",
    CANCELLED: "bg-red-100 text-red-700"
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{task.title}</h1>
          <div className="flex items-center gap-3 mt-2">
            <span className={`text-xs px-2 py-1 rounded-full font-medium ${statusColor[task.status]}`}>
              {task.status.replace("_", " ")}
            </span>
            {task.team && <span className="text-sm text-gray-500">{task.team.name}</span>}
            <span className="text-sm text-gray-400">by {task.owner.name}</span>
          </div>
        </div>
        {isOwner && (
          <div className="flex gap-2 shrink-0">
            <button onClick={() => setEditing(!editing)} className="btn-secondary text-sm">
              {editing ? "Cancel" : "Edit"}
            </button>
            <button onClick={handleDelete} disabled={deleting} className="btn-danger text-sm">
              {deleting ? "Deleting..." : "Delete"}
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <form onSubmit={handleSave} className="card space-y-4">
          {error && <div className="text-sm text-red-600">{error}</div>}
          <div>
            <label className="label">Title</label>
            <input name="title" type="text" defaultValue={task.title} required className="input" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea name="description" rows={4} defaultValue={task.description ?? ""} className="input resize-none" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Status</label>
              <select name="status" defaultValue={task.status} className="input">
                {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select name="priority" defaultValue={task.priority} className="input">
                {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Due Date</label>
              <input
                name="dueDate"
                type="date"
                defaultValue={task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : ""}
                className="input"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button type="submit" disabled={saving} className="btn-primary">{saving ? "Saving..." : "Save"}</button>
            <button type="button" onClick={() => setEditing(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      ) : (
        <div className="card">
          <div className="grid grid-cols-3 gap-4 mb-4 pb-4 border-b border-gray-100">
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">Priority</div>
              <div className="font-medium text-gray-900 mt-1">{task.priority}</div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">Due Date</div>
              <div className="font-medium text-gray-900 mt-1">
                {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "—"}
              </div>
            </div>
            <div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">Created</div>
              <div className="font-medium text-gray-900 mt-1">
                {new Date(task.createdAt).toLocaleDateString()}
              </div>
            </div>
          </div>
          <div>
            <div className="text-xs text-gray-500 uppercase tracking-wide mb-2">Description</div>
            {task.description ? (
              <p className="text-gray-700 whitespace-pre-wrap">{task.description}</p>
            ) : (
              <p className="text-gray-400 italic">No description</p>
            )}
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Attachments</h2>
          <UploadButton taskId={task.id} />
        </div>
        <AttachmentList attachments={task.attachments} />
      </div>
    </div>
  );
}
