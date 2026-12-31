import {
  resetProfileAppearanceController,
  updateProfileAppearanceController,
} from "@/server/controllers/profile.controller";

export const runtime = "nodejs";

/** Update part of your profile theme. */
export function PATCH(request: Request) {
  return updateProfileAppearanceController(request);
}

/** Reset your profile theme to the default. */
export function DELETE() {
  return resetProfileAppearanceController();
}
