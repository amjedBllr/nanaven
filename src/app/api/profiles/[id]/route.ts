import { getProfileController } from "@/server/controllers/profile.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Read one profile and its theme. */
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return getProfileController(request, id);
}
