import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertTeamMembership } from "@/lib/permissions";
import { notFound, redirect } from "next/navigation";
import { TeamDetail } from "@/components/teams/TeamDetail";

export default async function TeamPage({ params }: { params: { id: string } }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");

  const membership = await assertTeamMembership(params.id, session.user.id);
  if (!membership) notFound();

  const team = await db.team.findUnique({
    where: { id: params.id },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      memberships: {
        include: { user: { select: { id: true, name: true, email: true } } },
        orderBy: { joinedAt: "asc" }
      },
      tasks: {
        orderBy: { updatedAt: "desc" },
        take: 20
      }
    }
  });

  if (!team) notFound();

  const isOwner = team.ownerId === session.user.id;

  return <TeamDetail team={team} isOwner={isOwner} currentUserId={session.user.id} />;
}
