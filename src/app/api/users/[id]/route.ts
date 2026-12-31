import {
  deleteUserController,
  getUserController,
  updateUserController,
} from "@/server/controllers/user.controller";

export const runtime = "nodejs";

interface Context {
  params: Promise<{ id: string }>;
}

/** Read one user. */
export async function GET(request: Request, context: Context) {
  const { id } = await context.params;
  return getUserController(request, id);
}

/** Change your own username or password. */
export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params;
  return updateUserController(request, id);
}

/** Delete your own account. */
export async function DELETE(request: Request, context: Context) {
  const { id } = await context.params;
  return deleteUserController(request, id);
}
