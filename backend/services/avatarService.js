import { unlink } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const uploadsDirectory = fileURLToPath(new URL("../uploads/", import.meta.url));

export async function removeLocalAvatar(avatarUrl) {
  if (!avatarUrl?.startsWith("/uploads/")) return;
  const filename = path.basename(avatarUrl);
  if (filename !== avatarUrl.slice("/uploads/".length)) return;

  try {
    await unlink(path.join(uploadsDirectory, filename));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
