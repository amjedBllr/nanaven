import { updateCollectionPermissionsController } from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Update who can upload, remove, and edit details. */
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return updateCollectionPermissionsController(request, id);
}
