import { listUsersController } from "@/server/controllers/user.controller";

export const runtime = "nodejs";

/** List users. Use ?search= to find a username. */
export function GET(request: Request) {
  return listUsersController(request);
}
