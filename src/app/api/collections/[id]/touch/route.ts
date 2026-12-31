import { touchCollectionController } from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Mark a collection as opened now. */
export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  return touchCollectionController(request, id);
}
