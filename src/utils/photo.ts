import { statSync } from "node:fs";
import { join } from "node:path";
import { InputFile } from "grammy";
import type { Message } from "grammy/types";
import { config } from "../config.js";

interface LocalPhoto {
  path: string;
  mtimeMs: number;
}

/** Uploads in flight: which local file each InputFile was created from. */
const pendingUploads = new WeakMap<InputFile, LocalPhoto>();
/** file_id Telegram assigned to each uploaded local file, valid while the file is unchanged. */
const uploadedFileIds = new Map<string, { mtimeMs: number; fileId: string }>();

function statLocalPhoto(path: string): LocalPhoto | undefined {
  try {
    const stats = statSync(path);
    return stats.isFile() ? { path, mtimeMs: stats.mtimeMs } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Turns the `photo` field of a menu item into something Telegram accepts:
 * - http(s) URL → passed as is
 * - existing file in photos/ → its file_id if it was uploaded before, otherwise uploaded from disk
 * - anything else → treated as a Telegram file_id
 */
export function resolvePhoto(photo?: string): string | InputFile | undefined {
  if (!photo) return undefined;
  if (/^https?:\/\//.test(photo)) return photo;

  const local = statLocalPhoto(join(config.photosDir, photo));
  if (!local) return photo;

  const uploaded = uploadedFileIds.get(local.path);
  if (uploaded?.mtimeMs === local.mtimeMs) return uploaded.fileId;

  const file = new InputFile(local.path);
  pendingUploads.set(file, local);
  return file;
}

/**
 * Remembers the file_id of a photo that was just uploaded from disk,
 * so later views reuse it instead of uploading the same file again.
 */
export function rememberUploadedPhoto(photo: string | InputFile, message: Message | true): void {
  if (!(photo instanceof InputFile) || message === true) return;

  const local = pendingUploads.get(photo);
  const sizes = message.photo;
  if (!local || !sizes?.length) return;

  // Telegram lists sizes from smallest to largest; reuse the largest one
  uploadedFileIds.set(local.path, {
    mtimeMs: local.mtimeMs,
    fileId: sizes[sizes.length - 1].file_id,
  });
  pendingUploads.delete(photo);
}
