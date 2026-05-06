import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertTaskAccess } from "@/lib/permissions";
import { notFound, redirect } from "next/navigation";
import { TaskDetail } from "@/components/tasks/TaskDetail";

export default async function TaskPage({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const access = await assertTaskAccess(params.id, session.user.id);
  if (!access) notFound();

  const task = await db.task.findUnique({
    where: { id: params.id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      team: { select: { id: true, name: true } },
      attachments: {
        include: { uploadedBy: { select: { id: true, name: true } } },
        orderBy: { createdAt: "desc" }
      }
    }
  });

  if (!task) notFound();

  const isOwner = task.ownerId === session.user.id;

  return <TaskDetail task={task} isOwner={isOwner} currentUserId={session.user.id} />;
}
