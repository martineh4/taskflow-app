import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { inviteMemberSchema } from "@/lib/validations";
import { assertTeamOwner, assertTeamMembership } from "@/lib/permissions";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const team = await assertTeamOwner(params.id, session.user.id);
    if (!team) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await req.json();
    const parsed = inviteMemberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const invitee = await db.user.findUnique({ where: { email: parsed.data.email } });
    if (!invitee) return NextResponse.json({ error: "No user found with that email" }, { status: 404 });

    const existing = await assertTeamMembership(params.id, invitee.id);
    if (existing) return NextResponse.json({ error: "User is already a member" }, { status: 409 });

    const membership = await db.membership.create({
      data: { teamId: params.id, userId: invitee.id, role: "MEMBER" },
      include: { user: { select: { id: true, name: true, email: true } } }
    });

    return NextResponse.json({ data: membership }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const team = await assertTeamOwner(params.id, session.user.id);
    if (!team) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { userId } = await req.json();
    if (!userId) return NextResponse.json({ error: "userId is required" }, { status: 400 });

    if (userId === team.ownerId) {
      return NextResponse.json({ error: "Cannot remove the team owner" }, { status: 400 });
    }

    await db.membership.deleteMany({
      where: { teamId: params.id, userId }
    });

    return NextResponse.json({ data: { removed: true } });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
