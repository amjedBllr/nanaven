import { inviteCanvasController } from "@/server/controllers/canvas.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Invite a user to a canvas by username. Send { username }. */
export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  return inviteCanvasController(request, id);
}
