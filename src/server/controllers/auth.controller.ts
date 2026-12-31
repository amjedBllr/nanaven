import { created, handle, ok, readJson } from "@/server/lib/http";
import { clearSessionCookie, getSessionUserId, setSessionCookie } from "@/server/lib/session";
import { getUserDTO, loginUser, registerUser } from "@/server/services/auth.service";

/** POST /api/auth/register */
export function registerController(request: Request) {
  return handle(async () => {
    const body = await readJson(request);
    const user = await registerUser({
      username: body.username,
      password: body.password,
      displayName: body.displayName,
    });
    await setSessionCookie(user.id);
    return created({ user });
  });
}

/** POST /api/auth/login */
export function loginController(request: Request) {
  return handle(async () => {
    const body = await readJson(request);
    const user = await loginUser({ username: body.username, password: body.password });
    await setSessionCookie(user.id);
    return ok({ user });
  });
}

/** POST /api/auth/logout */
export function logoutController() {
  return handle(async () => {
    await clearSessionCookie();
    return ok({ loggedOut: true });
  });
}

/** GET /api/auth/me */
export function meController() {
  return handle(async () => {
    const userId = await getSessionUserId();
    if (!userId) return ok({ user: null });
    try {
      return ok({ user: await getUserDTO(userId) });
    } catch {
      // The session points at a user that no longer exists.
      await clearSessionCookie();
      return ok({ user: null });
    }
  });
}
