import { getMyProfileController, updateMyProfileController } from "@/server/controllers/profile.controller";

export const runtime = "nodejs";

/** Read your profile and profile theme. */
export function GET() {
  return getMyProfileController();
}

/** Update display name, bio, pronouns, location, avatar color, avatar link, cover link. */
export function PATCH(request: Request) {
  return updateMyProfileController(request);
}
