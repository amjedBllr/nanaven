import { registerController } from "@/server/controllers/auth.controller";

export const runtime = "nodejs";

/** Create an account and sign the user in. */
export function POST(request: Request) {
  return registerController(request);
}
