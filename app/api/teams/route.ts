import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { createTeamSchema } from "@/lib/validations";

export async function GET() {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const teams = await db.team.findMany({
      where: { memberships: { some: { userId: session.user.id } } },
      include: {
        _count: { select: { memberships: true, tasks: true } },
        owner: { select: { id: true, name: true } }
      },
      orderBy: { createdAt: "desc" }
    });

    return NextResponse.json({ data: teams });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = createTeamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const team = await db.team.create({
      data: {
        ...parsed.data,
        ownerId: session.user.id,
        memberships: {
          create: { userId: session.user.id, role: "OWNER" }
        }
      },
      include: { _count: { select: { memberships: true, tasks: true } } }
    });

    return NextResponse.json({ data: team }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
