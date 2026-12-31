import { updateCanvasPermissionsController } from "@/server/controllers/canvas.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Update who can edit and invite on a canvas. */
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return updateCanvasPermissionsController(request, id);
}
