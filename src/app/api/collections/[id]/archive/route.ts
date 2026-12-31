import { archiveCollectionController } from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Archive or unarchive a collection. Send { archived: true | false }. */
export async function POST(request: Request, context: Context) {
  const { id } = await context.params;
  return archiveCollectionController(request, id);
}
