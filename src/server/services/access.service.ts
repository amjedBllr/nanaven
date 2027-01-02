import { connectDb } from "@/server/lib/db";
import type { RequestMeta } from "@/server/lib/request-info";
import { AccessEventModel, type AccessEventType } from "@/server/models/access-event.model";
import { UserModel } from "@/server/models/user.model";

/** Activity events closer together than this are merged, so normal browsing stays light. */
const ACTIVITY_INTERVAL_MS = Number(process.env.ACCESS_ACTIVITY_INTERVAL_MS ?? 5 * 60 * 1000);
/** Historical records expire after this many days (MongoDB TTL index). */
const RETENTION_DAYS = Number(process.env.ACCESS_LOG_RETENTION_DAYS ?? 180);

interface ThrottleEntry {
  at: number;
  ip: string | null;
}

const globalForAccess = globalThis as unknown as {
  __nanavenActivity?: Map<string, ThrottleEntry>;
};
const activityLog: Map<string, ThrottleEntry> = (globalForAccess.__nanavenActivity ??= new Map());

function retentionDate(now: Date): Date {
  return new Date(now.getTime() + RETENTION_DAYS * 24 * 60 * 60 * 1000);
}

async function insertEvent(
  userId: string,
  sessionId: string | null,
  event: AccessEventType,
  meta: RequestMeta,
  now: Date
): Promise<void> {
  await AccessEventModel.create({
    userId,
    sessionId: sessionId ?? null,
    event,
    ip: meta.ip,
    userAgent: meta.userAgent,
    browser: meta.browser,
    os: meta.os,
    device: meta.device,
    createdAt: now.toISOString(),
    expiresAt: retentionDate(now),
  });
}

/** Record a successful sign-in and update the last login summary on the user. */
export async function recordLogin(
  userId: string,
  sessionId: string | null,
  meta: RequestMeta
): Promise<void> {
  try {
    await connectDb();
    const now = new Date();
    const at = now.toISOString();
    await Promise.all([
      UserModel.updateOne(
        { _id: userId },
        {
          $set: {
            lastLoginIp: meta.ip,
            lastLoginAt: at,
            lastLoginUserAgent: meta.userAgent,
            lastActivityIp: meta.ip,
            lastActivityAt: at,
            lastActivityUserAgent: meta.userAgent,
            updatedAt: at,
          },
        }
      ),
      insertEvent(userId, sessionId, "login", meta, now),
    ]);
    activityLog.set(`${userId}:${sessionId ?? "none"}`, { at: now.getTime(), ip: meta.ip });
  } catch (error) {
    // Security logging must never block a successful sign-in.
    console.error("[access] Could not record login:", error);
  }
}

/**
 * Record meaningful application usage. Repeated requests in one session from
 * the same IP within the interval update nothing, so the database stays light.
 * A new IP or a long gap always creates a new historical record.
 */
export async function recordActivity(
  userId: string,
  sessionId: string | null,
  meta: RequestMeta
): Promise<void> {
  const now = Date.now();
  const key = `${userId}:${sessionId ?? "none"}`;
  const previous = activityLog.get(key);
  if (previous && previous.ip === meta.ip && now - previous.at < ACTIVITY_INTERVAL_MS) return;
  activityLog.set(key, { at: now, ip: meta.ip });
  try {
    await connectDb();
    const date = new Date(now);
    const at = date.toISOString();
    await Promise.all([
      UserModel.updateOne(
        { _id: userId },
        {
          $set: {
            lastActivityIp: meta.ip,
            lastActivityAt: at,
            lastActivityUserAgent: meta.userAgent,
          },
        }
      ),
      insertEvent(userId, sessionId, "activity", meta, date),
    ]);
  } catch (error) {
    console.error("[access] Could not record activity:", error);
  }
}

/** Remove every access record of a deleted account. */
export async function deleteAccessEventsForUser(userId: string): Promise<void> {
  await connectDb();
  await AccessEventModel.deleteMany({ userId });
  for (const key of activityLog.keys()) {
    if (key.startsWith(`${userId}:`)) activityLog.delete(key);
  }
}
