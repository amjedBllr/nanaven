import { uploadAvatarController } from "@/server/controllers/profile.controller";

export const runtime = "nodejs";

/** Upload a profile picture. Send multipart form data with a "file" field. */
export function POST(request: Request) {
  return uploadAvatarController(request);
}
