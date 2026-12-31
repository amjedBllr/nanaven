import { updateCollectionAppearanceController } from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Update the collection theme. */
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return updateCollectionAppearanceController(request, id);
}
