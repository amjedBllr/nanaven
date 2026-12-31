import { badRequest } from "@/server/lib/errors";
import { handle, ok, readForm, readJson } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import {
  getProfileView,
  getPublicProfileCollections,
  resetProfileAppearance,
  updateProfile,
  updateProfileAppearance,
  uploadAvatar,
} from "@/server/services/profile.service";

/** GET /api/profiles/me */
export function getMyProfileController() {
  return handle(async () => ok(await getProfileView(await requireUserId())));
}

/** PATCH /api/profiles/me */
export function updateMyProfileController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateProfile(userId, await readJson(request)));
  });
}

/** GET /api/profiles/[id] */
export function getProfileController(_request: Request, id: string) {
  return handle(async () => {
    await requireUserId();
    return ok(await getProfileView(id));
  });
}

/** GET /api/profiles/[id]/collections — public collections for profile previews. */
export function getProfileCollectionsController(_request: Request, id: string) {
  return handle(async () => {
    await requireUserId();
    return ok(await getPublicProfileCollections(id));
  });
}

/** PATCH /api/profiles/me/appearance */
export function updateProfileAppearanceController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateProfileAppearance(userId, await readJson(request)));
  });
}

/** DELETE /api/profiles/me/appearance */
export function resetProfileAppearanceController() {
  return handle(async () => ok(await resetProfileAppearance(await requireUserId())));
}

/** POST /api/profiles/me/avatar (multipart: file) */
export function uploadAvatarController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    const form = await readForm(request);
    const file = form.get("file");
    if (!(file instanceof File)) throw badRequest("Choose an image file.");
    if (!file.type.startsWith("image/")) throw badRequest("The file must be an image.");
    if (file.size > 8 * 1024 * 1024) throw badRequest("The image must be 8 MB or less.");
    const buffer = Buffer.from(await file.arrayBuffer());
    return ok(await uploadAvatar(userId, buffer));
  });
}
