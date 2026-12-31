import { loginController } from "@/server/controllers/auth.controller";

export const runtime = "nodejs";

/** Sign in with username and password. */
export function POST(request: Request) {
  return loginController(request);
}
