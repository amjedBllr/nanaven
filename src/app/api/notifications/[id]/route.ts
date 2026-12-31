import {
  deleteNotificationController,
  updateNotificationController,
} from "@/server/controllers/notification.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Mark one notification read or unread. Send { isRead }. */
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return updateNotificationController(request, id);
}

/** Delete one notification. */
export async function DELETE(request: Request, context: Context) {
  const { id } = await context.params;
  return deleteNotificationController(request, id);
}
