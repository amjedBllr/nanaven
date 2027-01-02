import { badRequest } from "@/server/lib/errors";
import { handle, ok, readForm } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import { uploadUserImage } from "@/server/services/upload.service";

/** POST /api/uploads (multipart: file). Uploads a cover or background image and returns { url, publicId }. */
export function uploadImageController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    const form = await readForm(request);
    const file = form.get("file");
    if (!(file instanceof File)) throw badRequest("Choose an image file.");
    if (!file.type.startsWith("image/")) throw badRequest("The file must be an image.");
    if (file.size > 8 * 1024 * 1024) throw badRequest("The image must be 8 MB or less.");
    const buffer = Buffer.from(await file.arrayBuffer());
    return ok(await uploadUserImage(userId, buffer));
  });
}
