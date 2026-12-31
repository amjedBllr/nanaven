import { created, handle, readJson } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import { createFeedback } from "@/server/services/feedback.service";

/** POST /api/feedback */
export function createFeedbackController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    const body = await readJson(request);
    return created(await createFeedback(userId, body, { userAgent: request.headers.get("user-agent") ?? "" }));
  });
}
