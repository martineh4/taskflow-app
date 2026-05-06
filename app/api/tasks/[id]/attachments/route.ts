import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertTaskAccess } from "@/lib/permissions";
import { saveFile, isAllowedMimeType, isAllowedFileSize } from "@/lib/file-store";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const task = await assertTaskAccess(params.id, session.user.id);
    if (!task) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });
    if (!isAllowedMimeType(file.type)) return NextResponse.json({ error: "File type not allowed" }, { status: 400 });
    if (!isAllowedFileSize(file.size)) return NextResponse.json({ error: "File exceeds 10 MB limit" }, { status: 400 });

    const buffer = Buffer.from(await file.arrayBuffer());
    const storagePath = await saveFile(buffer, file.name);

    const attachment = await db.attachment.create({
      data: {
        filename: file.name,
        mimeType: file.type,
        size: file.size,
        storagePath,
        taskId: params.id,
        uploadedById: session.user.id
      }
    });

    return NextResponse.json({ data: attachment }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
