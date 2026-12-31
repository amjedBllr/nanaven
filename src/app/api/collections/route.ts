import { createCollectionController, listCollectionsController } from "@/server/controllers/collection.controller";

export const runtime = "nodejs";

/** List your collections. */
export function GET() {
  return listCollectionsController();
}

/** Create a collection. */
export function POST(request: Request) {
  return createCollectionController(request);
}
