import { db } from "@/lib/db";

export async function assertTaskAccess(taskId: string, userId: string) {
  const task = await db.task.findUnique({
    where: { id: taskId },
    include: {
      team: {
        include: { memberships: { where: { userId } } }
      }
    }
  });

  if (!task) return null;

  const isOwner = task.ownerId === userId;
  const isTeamMember = task.team?.memberships.length ? task.team.memberships.length > 0 : false;

  if (!isOwner && !isTeamMember) return null;

  return task;
}

export async function assertTaskOwner(taskId: string, userId: string) {
  const task = await db.task.findUnique({ where: { id: taskId } });
  if (!task || task.ownerId !== userId) return null;
  return task;
}

export async function assertTeamMembership(teamId: string, userId: string) {
  const membership = await db.membership.findUnique({
    where: { userId_teamId: { userId, teamId } }
  });
  return membership ?? null;
}

export async function assertTeamOwner(teamId: string, userId: string) {
  const team = await db.team.findUnique({ where: { id: teamId } });
  if (!team || team.ownerId !== userId) return null;
  return team;
}

export async function assertAttachmentAccess(attachmentId: string, userId: string) {
  const attachment = await db.attachment.findUnique({
    where: { id: attachmentId },
    include: {
      task: {
        include: {
          team: {
            include: { memberships: { where: { userId } } }
          }
        }
      }
    }
  });

  if (!attachment) return null;

  const isTaskOwner = attachment.task.ownerId === userId;
  const isTeamMember = attachment.task.team?.memberships.length
    ? attachment.task.team.memberships.length > 0
    : false;

  if (!isTaskOwner && !isTeamMember) return null;

  return attachment;
}
