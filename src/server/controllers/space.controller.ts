import { handle, ok, readJson } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import { getSpace, resetSpace, updateSpace } from "@/server/services/space.service";

/** GET /api/space */
export function getSpaceController() {
  return handle(async () => ok(await getSpace(await requireUserId())));
}

/** PATCH /api/space */
export function updateSpaceController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateSpace(userId, await readJson(request)));
  });
}

/** DELETE /api/space (reset to the default theme) */
export function resetSpaceController() {
  return handle(async () => ok(await resetSpace(await requireUserId())));
}
