import { handle, ok, readJson } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import {
  deleteNotification,
  listNotifications,
  markAllNotificationsRead,
  setNotificationRead,
} from "@/server/services/notification.service";

/** GET /api/notifications */
export function listNotificationsController() {
  return handle(async () => ok(await listNotifications(await requireUserId())));
}

/** POST /api/notifications/read-all */
export function readAllNotificationsController() {
  return handle(async () => ok(await markAllNotificationsRead(await requireUserId())));
}

/** PATCH /api/notifications/[id] — body { isRead } */
export function updateNotificationController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await setNotificationRead(userId, id, await readJson(request)));
  });
}

/** DELETE /api/notifications/[id] */
export function deleteNotificationController(_request: Request, id: string) {
  return handle(async () => {
    await deleteNotification(await requireUserId(), id);
    return ok({ deleted: true });
  });
}
