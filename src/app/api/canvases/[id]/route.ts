import {
  deleteCanvasController,
  getCanvasController,
  updateCanvasController,
} from "@/server/controllers/canvas.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Read one canvas project. */
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return getCanvasController(request, id);
}

/** Update a canvas project (name, size, background, elements, thumbnail, privacy). */
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return updateCanvasController(request, id);
}

/** Delete a canvas project (owner only). */
export async function DELETE(request: Request, context: Context) {
  const { id } = await context.params;
  return deleteCanvasController(request, id);
}
