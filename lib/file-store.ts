import path from "path";
import fs from "fs/promises";
import { v4 as uuidv4 } from "uuid";

const UPLOADS_DIR = path.join(process.cwd(), "uploads");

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
  const fullPath = path.join(UPLOADS_DIR, storagePath);

  // Prevent path traversal: resolved path must stay within UPLOADS_DIR
  const resolved = path.resolve(fullPath);
  if (!resolved.startsWith(path.resolve(UPLOADS_DIR))) {
    throw new Error("Invalid storage path");
  }

  return fs.readFile(resolved);
}

export async function deleteFile(storagePath: string): Promise<void> {
  const fullPath = path.join(UPLOADS_DIR, storagePath);
  const resolved = path.resolve(fullPath);
  if (!resolved.startsWith(path.resolve(UPLOADS_DIR))) {
    throw new Error("Invalid storage path");
  }
  await fs.unlink(resolved).catch(() => {});
}
