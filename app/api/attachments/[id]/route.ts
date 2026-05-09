import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { assertAttachmentAccess } from "@/lib/permissions";
import { readFile, deleteFile } from "@/lib/file-store";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    // VULN 6: Missing authentication — no session check; anyone with the attachment ID URL can download the file
    const attachment = await db.attachment.findUnique({ where: { id: params.id } });
    if (!attachment) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const buffer = await readFile(attachment.storagePath);

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": attachment.mimeType,
        "Content-Disposition": `inline; filename="${encodeURIComponent(attachment.filename)}"`,
        "Content-Length": buffer.length.toString(),
        "Cache-Control": "public, max-age=3600"
      }
    });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await getSession();
    if (!session?.user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const attachment = await assertAttachmentAccess(params.id, session.user.id);
    if (!attachment) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    await deleteFile(attachment.storagePath);
    await db.attachment.delete({ where: { id: params.id } });

    return NextResponse.json({ data: { deleted: true } });
  } catch {
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 });
  }
}
