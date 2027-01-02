import { headers } from "next/headers";
import { created, handle, ok, readJson } from "@/server/lib/http";
import { requestMetaFromHeaders } from "@/server/lib/request-info";
import { clearSessionCookie, getSessionUserId, setSessionCookie } from "@/server/lib/session";
import { recordLogin } from "@/server/services/access.service";
import { getUserDTO, loginUser, registerUser } from "@/server/services/auth.service";

async function logSignIn(userId: string, sessionId: string): Promise<void> {
  try {
    const requestHeaders = await headers();
    await recordLogin(userId, sessionId, requestMetaFromHeaders(requestHeaders));
  } catch {
    // Login must succeed even when access logging fails.
  }
}

/** POST /api/auth/register */
export function registerController(request: Request) {
  return handle(async () => {
    const body = await readJson(request);
    const user = await registerUser({
      username: body.username,
      password: body.password,
      displayName: body.displayName,
    });
    const { sessionId } = await setSessionCookie(user.id);
    await logSignIn(user.id, sessionId);
    return created({ user });
  });
}

/** POST /api/auth/login */
export function loginController(request: Request) {
  return handle(async () => {
    const body = await readJson(request);
    const user = await loginUser({ username: body.username, password: body.password });
    const { sessionId } = await setSessionCookie(user.id);
    await logSignIn(user.id, sessionId);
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
