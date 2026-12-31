import { meController } from "@/server/controllers/auth.controller";

export const runtime = "nodejs";

/** Return the signed-in user, or null. */
export function GET() {
  return meController();
}
