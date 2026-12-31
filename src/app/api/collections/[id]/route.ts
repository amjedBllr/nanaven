import {
  deleteCollectionController,
  getCollectionController,
  updateCollectionController,
} from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Read one collection. */
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return getCollectionController(request, id);
}

/** Update name, description, cover, cover color, or privacy. */
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return updateCollectionController(request, id);
}

/** Delete a collection, its images, and their primary Cloudinary copies. */
export async function DELETE(request: Request, context: Context) {
  const { id } = await context.params;
  return deleteCollectionController(request, id);
}
