"use client";

import { useRouter } from "next/navigation";
import type { Attachment, User } from "@prisma/client";

type AttachmentWithUploader = Attachment & { uploadedBy: Pick<User, "id" | "name"> };

export function AttachmentList({ attachments }: { attachments: AttachmentWithUploader[] }) {
  const router = useRouter();

  async function handleDelete(id: string) {
    if (!confirm("Remove this attachment?")) return;
    await fetch(`/api/attachments/${id}`, { method: "DELETE" });
    router.refresh();
  }

  if (attachments.length === 0) {
    return <p className="text-sm text-gray-400">No attachments yet.</p>;
  }

  return (
    <ul className="space-y-2">
      {attachments.map((a) => (
        <li key={a.id} className="flex items-center justify-between gap-4 p-3 rounded-md border border-gray-100 bg-gray-50">
          <div className="min-w-0">
            <a
              href={`/api/attachments/${a.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium text-brand-600 hover:underline truncate block"
            >
              {a.filename}
            </a>
            <div className="text-xs text-gray-400 mt-0.5">
              {(a.size / 1024).toFixed(1)} KB · {a.uploadedBy.name} · {new Date(a.createdAt).toLocaleDateString()}
            </div>
          </div>
          <button
            onClick={() => handleDelete(a.id)}
            className="text-xs text-red-500 hover:text-red-700 shrink-0"
          >
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}
