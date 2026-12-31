import { listNotificationsController } from "@/server/controllers/notification.controller";

export const runtime = "nodejs";

/** List the signed-in user's notifications, newest first. */
export async function GET() {
  return listNotificationsController();
}
