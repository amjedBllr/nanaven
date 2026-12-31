import {
  getSpaceController,
  resetSpaceController,
  updateSpaceController,
} from "@/server/controllers/space.controller";

export const runtime = "nodejs";

/** Read your app theme. */
export function GET() {
  return getSpaceController();
}

/** Update mode, preset, or palettes. */
export function PATCH(request: Request) {
  return updateSpaceController(request);
}

/** Reset the app theme to the default. */
export function DELETE() {
  return resetSpaceController();
}
