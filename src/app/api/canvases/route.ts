import { createCanvasController, listCanvasesController } from "@/server/controllers/canvas.controller";

export const runtime = "nodejs";

/** List your canvases. */
export function GET() {
  return listCanvasesController();
}

/** Create a canvas. */
export function POST(request: Request) {
  return createCanvasController(request);
}
