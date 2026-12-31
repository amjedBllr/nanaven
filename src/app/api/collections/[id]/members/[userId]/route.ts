import {
  removeCollectionMemberController,
  updateCollectionMemberController,
} from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string; userId: string }>;
}

/** Change a collaborator role. Send { role: "editor" | "viewer" }. */
export async function PATCH(request: Request, context: Context) {
  const { id, userId } = await context.params;
  return updateCollectionMemberController(request, id, userId);
}

/** Remove a collaborator (owner only). */
export async function DELETE(request: Request, context: Context) {
  const { id, userId } = await context.params;
  return removeCollectionMemberController(request, id, userId);
}
