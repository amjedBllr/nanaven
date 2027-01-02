import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { serverEnv } from "./env";
import { unauthorized } from "./errors";
import { requestMetaFromHeaders } from "./request-info";
import { recordActivity } from "@/server/services/access.service";

const SESSION_COOKIE = "nanaven_session";
const SESSION_DAYS = 7;

export interface SessionInfo {
  userId: string;
  /** Unique id of this sign-in session, stored as `sid` in the token. */
  sessionId: string | null;
}

function secretKey(): Uint8Array {
  return new TextEncoder().encode(serverEnv.authSecret);
}

async function createToken(userId: string): Promise<{ token: string; sessionId: string }> {
  const sessionId = randomUUID();
  const token = await new SignJWT({ sub: userId, sid: sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secretKey());
  return { token, sessionId };
}

async function readToken(token: string): Promise<SessionInfo | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (typeof payload.sub !== "string") return null;
    return {
      userId: payload.sub,
      sessionId: typeof payload.sid === "string" ? payload.sid : null,
    };
  } catch {
    return null;
  }
}

/** Sign a user in by setting an http-only session cookie. */
export async function setSessionCookie(userId: string): Promise<{ sessionId: string }> {
  const { token, sessionId } = await createToken(userId);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
  return { sessionId };
}

/** Sign a user out by removing the session cookie. */
export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

/** Return the signed-in user and session, or null. */
export async function getSessionInfo(): Promise<SessionInfo | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return readToken(token);
}

/** Return the signed-in user id, or null. */
export async function getSessionUserId(): Promise<string | null> {
  return (await getSessionInfo())?.userId ?? null;
}

/** Record usage for security history. Runs in the background and never blocks. */
async function logActivity(info: SessionInfo): Promise<void> {
  try {
    const requestHeaders = await headers();
    await recordActivity(info.userId, info.sessionId, requestMetaFromHeaders(requestHeaders));
  } catch {
    // Access logging must never break a request.
  }
}

/** Require a signed-in user. Throws 401 when there is no valid session. */
export async function requireUserId(): Promise<string> {
  const info = await getSessionInfo();
  if (!info) throw unauthorized("You need to sign in first.");
  void logActivity(info);
  return info.userId;
}
