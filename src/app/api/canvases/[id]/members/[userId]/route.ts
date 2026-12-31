import {
  removeCanvasMemberController,
  updateCanvasMemberController,
} from "@/server/controllers/canvas.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string; userId: string }>;
}

/** Change a collaborator role. Send { role: "editor" | "viewer" }. */
export async function PATCH(request: Request, context: Context) {
  const { id, userId } = await context.params;
  return updateCanvasMemberController(request, id, userId);
}

/** Remove a collaborator (owner only). */
export async function DELETE(request: Request, context: Context) {
  const { id, userId } = await context.params;
  return removeCanvasMemberController(request, id, userId);
}
