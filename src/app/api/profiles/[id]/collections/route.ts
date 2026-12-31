import { getProfileCollectionsController } from "@/server/controllers/profile.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Public collections and pictures of one user, for profile previews. */
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return getProfileCollectionsController(request, id);
}
