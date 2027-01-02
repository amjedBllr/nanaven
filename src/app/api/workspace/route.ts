import { handle, ok } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import { getWorkspace } from "@/server/services/workspace.service";

export const runtime = "nodejs";

/** Load the whole signed-in workspace in one request. */
export function GET() {
  return handle(async () => ok(await getWorkspace(await requireUserId())));
}
