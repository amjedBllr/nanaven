import { logoutController } from "@/server/controllers/auth.controller";

export const runtime = "nodejs";

/** Remove the session cookie. */
export function POST() {
  return logoutController();
}
