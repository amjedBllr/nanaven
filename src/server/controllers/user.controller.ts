import { handle, ok, readJson } from "@/server/lib/http";
import { clearSessionCookie, requireUserId } from "@/server/lib/session";
import { deleteAccount, getUserById, listUsers, updateCredentials } from "@/server/services/user.service";

/** GET /api/users?search= */
export function listUsersController(request: Request) {
  return handle(async () => {
    await requireUserId();
    const search = new URL(request.url).searchParams.get("search") ?? undefined;
    return ok(await listUsers(search));
  });
}

/** GET /api/users/[id] */
export function getUserController(_request: Request, id: string) {
  return handle(async () => {
    await requireUserId();
    return ok(await getUserById(id));
  });
}

/** PATCH /api/users/[id] (self only: username or password) */
export function updateUserController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    const body = await readJson(request);
    return ok(await updateCredentials(userId, id, body));
  });
}

/** DELETE /api/users/[id] (self only) */
export function deleteUserController(_request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    await deleteAccount(userId, id);
    await clearSessionCookie();
    return ok({ deleted: true });
  });
}
