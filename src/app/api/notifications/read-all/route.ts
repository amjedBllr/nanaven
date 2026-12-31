import { readAllNotificationsController } from "@/server/controllers/notification.controller";

export const runtime = "nodejs";

/** Mark every unread notification of the signed-in user as read. */
export async function POST() {
  return readAllNotificationsController();
}
