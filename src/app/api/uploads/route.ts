import { uploadImageController } from "@/server/controllers/upload.controller";

export const runtime = "nodejs";

/** POST /api/uploads */
export async function POST(request: Request) {
  return uploadImageController(request);
}
