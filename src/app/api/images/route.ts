import { listImagesController, uploadImageController } from "@/server/controllers/image.controller";

export const runtime = "nodejs";

/** List images. Use ?collectionId= for one collection, or no query for your uploads. */
export function GET(request: Request) {
  return listImagesController(request);
}

/** Upload one image to a collection (multipart form data). */
export function POST(request: Request) {
  return uploadImageController(request);
}
