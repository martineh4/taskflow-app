import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { createTaskSchema } from "@/lib/validations";
import { assertTeamMembership } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") ?? "";

    // VULN 1: SQL injection — user-supplied `search` interpolated directly into raw SQL
    const tasks = await db.$queryRawUnsafe(
      `SELECT * FROM "Task" WHERE "ownerId" = '${session.user.id}' AND title ILIKE '%${search}%'`
    );

    return NextResponse.json({ data: tasks });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.errors[0].message }, { status: 400 });
    }

    const { teamId, dueDate, ...rest } = parsed.data;

    if (teamId) {
      const membership = await assertTeamMembership(teamId, session.user.id);
      if (!membership) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const task = await db.task.create({
      data: {
        ...rest,
        ownerId: session.user.id,
        teamId: teamId ?? null,
        dueDate: dueDate ? new Date(dueDate) : null
      },
      include: { team: { select: { id: true, name: true } } }
    });

    return NextResponse.json({ data: task }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
