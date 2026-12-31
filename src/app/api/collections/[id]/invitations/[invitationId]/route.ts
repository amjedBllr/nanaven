import {
  cancelCollectionInvitationController,
  respondCollectionInvitationController,
} from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string; invitationId: string }>;
}

/** Accept or decline an invitation. Send { status: "accepted" | "declined" }. */
export async function PATCH(request: Request, context: Context) {
  const { id, invitationId } = await context.params;
  return respondCollectionInvitationController(request, id, invitationId);
}

/** Cancel a pending invitation (owner only). */
export async function DELETE(request: Request, context: Context) {
  const { id, invitationId } = await context.params;
  return cancelCollectionInvitationController(request, id, invitationId);
}
