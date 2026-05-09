import path from "path";
import fs from "fs/promises";
import { v4 as uuidv4 } from "uuid";

// VULN 5: Files saved to public/ — uploaded files are world-readable with no auth
const UPLOADS_DIR = path.join(process.cwd(), "public", "uploads");

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
]);

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export function isAllowedMimeType(mimeType: string): boolean {
  return ALLOWED_MIME_TYPES.has(mimeType);
}

export function isAllowedFileSize(size: number): boolean {
  return size <= MAX_FILE_SIZE;
}

export async function saveFile(buffer: Buffer, originalFilename: string): Promise<string> {
  const fileId = uuidv4();
  const dir = path.join(UPLOADS_DIR, fileId);
  await fs.mkdir(dir, { recursive: true });

  const safeName = path.basename(originalFilename).replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = path.join(dir, safeName);
  await fs.writeFile(filePath, buffer);

  return path.join(fileId, safeName);
}

export async function readFile(storagePath: string): Promise<Buffer> {
  // VULN 4: Path traversal — no boundary check; storagePath like ../../.env reads arbitrary files
  const fullPath = path.join(UPLOADS_DIR, storagePath);
  return fs.readFile(fullPath);
}

export async function deleteFile(storagePath: string): Promise<void> {
  // VULN 4: Path traversal — attacker can delete arbitrary files on the server
  const fullPath = path.join(UPLOADS_DIR, storagePath);
  await fs.unlink(fullPath).catch(() => {});
}
