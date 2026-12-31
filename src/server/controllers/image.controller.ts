import { badRequest } from "@/server/lib/errors";
import { created, handle, ok, readForm, readJson } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import {
  deleteImage,
  getImageForUser,
  listImages,
  updateImage,
  uploadCollectionImage,
} from "@/server/services/image.service";

/**
 * POST /api/images (multipart: file, collectionId, caption?, description?)
 * The client compresses the image before it sends it. The server also asks
 * Cloudinary to compress it, and keeps a backup copy in the general folder.
 */
export function uploadImageController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    const form = await readForm(request);
    const file = form.get("file");
    if (!(file instanceof File)) throw badRequest("Choose an image file.");
    if (!file.type.startsWith("image/")) throw badRequest("The file must be an image.");
    if (file.size > 15 * 1024 * 1024) throw badRequest("The image must be 15 MB or less.");
    const buffer = Buffer.from(await file.arrayBuffer());
    const picture = await uploadCollectionImage(userId, {
      collectionId: form.get("collectionId"),
      buffer,
      caption: form.get("caption"),
      description: form.get("description"),
    });
    return created(picture);
  });
}

/** GET /api/images?collectionId= */
export function listImagesController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    const collectionId = new URL(request.url).searchParams.get("collectionId");
    return ok(await listImages(userId, collectionId));
  });
}

/** GET /api/images/[id] */
export function getImageController(_request: Request, id: string) {
  return handle(async () => ok(await getImageForUser(await requireUserId(), id)));
}

/** PATCH /api/images/[id] */
export function updateImageController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateImage(userId, id, await readJson(request)));
  });
}

/** DELETE /api/images/[id] */
export function deleteImageController(_request: Request, id: string) {
  return handle(async () => {
    await deleteImage(await requireUserId(), id);
    return ok({ deleted: true });
  });
}
