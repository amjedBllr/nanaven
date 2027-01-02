import { fail } from "@/server/lib/http";
import { subscribeCanvas } from "@/server/lib/canvas-events";
import { ApiError } from "@/server/lib/errors";
import { requireUserId } from "@/server/lib/session";
import { getCanvasForUser } from "@/server/services/canvas.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface Context {
  params: Promise<{ id: string }>;
}

/**
 * Server-Sent Events stream of canvas edits for one canvas.
 * Only people who can open the canvas may subscribe.
 */
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  try {
    const userId = await requireUserId();
    await getCanvasForUser(userId, id);

    const encoder = new TextEncoder();
    let cleanup = () => {};

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const send = (payload: string) => {
          try {
            controller.enqueue(encoder.encode(payload));
          } catch {
            cleanup();
          }
        };
        send(`: connected\n\n`);
        const unsubscribe = subscribeCanvas(id, (event) => {
          send(`event: canvas\ndata: ${JSON.stringify(event)}\n\n`);
        });
        const heartbeat = setInterval(() => send(`: ping\n\n`), 25000);
        cleanup = () => {
          clearInterval(heartbeat);
          unsubscribe();
          try {
            controller.close();
          } catch {
            /* already closed */
          }
        };
        if (request.signal.aborted) {
          cleanup();
          return;
        }
        request.signal.addEventListener("abort", cleanup);
      },
      cancel() {
        cleanup();
      },
    });

    return new Response(stream, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) return fail(error.message, error.status);
    console.error("[canvas-stream] Unexpected error:", error);
    return fail("Could not open the canvas stream.", 500);
  }
}
