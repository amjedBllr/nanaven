import { handle, ok, readJson } from "@/server/lib/http";
import { clearSessionCookie, requireUserId } from "@/server/lib/session";
import { deleteAccount, getUserById, listUsers, updateCredentials } from "@/server/services/user.service";
import { listReferencedUsers } from "@/server/services/workspace.service";

/**
 * GET /api/users
 * - ?search=<username> returns the one user with that exact username (case-insensitive).
 * - ?ids=<id,id,...> returns the public details of those referenced users.
 * Without a parameter nothing is returned: there is no public user directory.
 */
export function listUsersController(request: Request) {
  return handle(async () => {
    await requireUserId();
    const params = new URL(request.url).searchParams;
    const ids = params.get("ids");
    if (ids !== null) {
      const list = ids.split(",").map((id) => id.trim()).filter(Boolean);
      return ok(await listReferencedUsers(list));
    }
    const search = params.get("search");
    if (search === null) return ok([]);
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
