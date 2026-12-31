import { inviteCollectionController } from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Invite a user by username. Send { username }. */
export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  return inviteCollectionController(request, id);
}
