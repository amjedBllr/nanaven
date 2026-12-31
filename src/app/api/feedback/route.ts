import { createFeedbackController } from "@/server/controllers/feedback.controller";

export const runtime = "nodejs";

/** Send a feedback note. Send { type, subject, description, attachment, page }. */
export async function POST(request: Request) {
  return createFeedbackController(request);
}
