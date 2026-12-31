import { duplicateCanvasController } from "@/server/controllers/canvas.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Copy a canvas into a new private canvas owned by you. */
export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  return duplicateCanvasController(request, id);
}
