import {
  deleteImageController,
  getImageController,
  updateImageController,
} from "@/server/controllers/image.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Read one image record. */
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return getImageController(request, id);
}

/** Update caption or description. */
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return updateImageController(request, id);
}

/** Delete an image and its primary Cloudinary copy. The backup copy stays. */
export async function DELETE(request: Request, context: Context) {
  const { id } = await context.params;
  return deleteImageController(request, id);
}
