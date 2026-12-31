import {
  cancelCanvasInvitationController,
  respondCanvasInvitationController,
} from "@/server/controllers/canvas.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string; invitationId: string }>;
}

/** Accept or decline an invitation. Send { status: "accepted" | "declined" }. */
export async function PATCH(request: Request, context: Context) {
  const { id, invitationId } = await context.params;
  return respondCanvasInvitationController(request, id, invitationId);
}

/** Cancel a pending invitation. */
export async function DELETE(request: Request, context: Context) {
  const { id, invitationId } = await context.params;
  return cancelCanvasInvitationController(request, id, invitationId);
}
