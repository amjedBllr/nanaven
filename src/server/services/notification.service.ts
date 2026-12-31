import { Types } from "mongoose";
import type { AppNotification, NotificationInvitationStatus, NotificationType } from "@/features/notifications/model";
import { connectDb } from "@/server/lib/db";
import { notFound } from "@/server/lib/errors";
import { optionalBoolean } from "@/server/lib/validate";
import type { Doc } from "@/server/lib/serialize";
import { NotificationModel, type NotificationRecord } from "@/server/models/notification.model";
import { ProfileModel, type ProfileRecord } from "@/server/models/profile.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";

export interface CreateNotificationInput {
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  actorId?: string | null;
  collectionId?: string | null;
  canvasId?: string | null;
  invitationId?: string | null;
  invitationStatus?: NotificationInvitationStatus | null;
  entityName?: string | null;
  role?: string | null;
  link?: string | null;
}

function toNotificationDTO(doc: Doc<NotificationRecord>): AppNotification {
  const { _id, ...rest } = doc;
  return { ...rest, id: String(_id) } as AppNotification;
}

/** Display name of a user, used inside notification text. */
export async function displayNameOf(userId: string): Promise<string> {
  try {
    await connectDb();
    const profile = await ProfileModel.findOne({ userId }).lean<ProfileRecord>();
    if (profile?.name) return profile.name;
    const user = await UserModel.findById(userId).lean<Doc<UserRecord>>();
    return user?.username ?? "Someone";
  } catch {
    return "Someone";
  }
}

/**
 * Create one notification. A failure here never breaks the action that
 * triggered it, so the error is logged and swallowed.
 */
export async function createNotification(input: CreateNotificationInput): Promise<void> {
  try {
    await connectDb();
    await NotificationModel.create({
      recipientId: input.recipientId,
      type: input.type,
      title: input.title,
      body: input.body,
      actorId: input.actorId ?? null,
      collectionId: input.collectionId ?? null,
      canvasId: input.canvasId ?? null,
      invitationId: input.invitationId ?? null,
      invitationStatus: input.invitationStatus ?? null,
      entityName: input.entityName ?? null,
      role: input.role ?? null,
      link: input.link ?? null,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[notifications] Could not create notification:", error);
  }
}

/** Newest first, at most 100 notifications. */
export async function listNotifications(userId: string): Promise<AppNotification[]> {
  await connectDb();
  const docs = await NotificationModel.find({ recipientId: userId })
    .sort({ createdAt: -1 })
    .limit(100)
    .lean<Doc<NotificationRecord>[]>();
  return docs.map(toNotificationDTO);
}

/** Mark one notification read or unread. */
export async function setNotificationRead(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<AppNotification> {
  await connectDb();
  if (!Types.ObjectId.isValid(id)) throw notFound("Notification not found.");
  const isRead = optionalBoolean(body.isRead, "isRead") ?? true;
  const updated = await NotificationModel.findOneAndUpdate(
    { _id: id, recipientId: userId },
    { $set: { isRead } },
    { returnDocument: "after" }
  ).lean<Doc<NotificationRecord>>();
  if (!updated) throw notFound("Notification not found.");
  return toNotificationDTO(updated);
}

/** Mark every unread notification of the user as read. Returns the count. */
export async function markAllNotificationsRead(userId: string): Promise<{ updated: number }> {
  await connectDb();
  const result = await NotificationModel.updateMany(
    { recipientId: userId, isRead: false },
    { $set: { isRead: true } }
  );
  return { updated: result.modifiedCount ?? 0 };
}

export async function deleteNotification(userId: string, id: string): Promise<void> {
  await connectDb();
  if (!Types.ObjectId.isValid(id)) throw notFound("Notification not found.");
  const result = await NotificationModel.deleteOne({ _id: id, recipientId: userId });
  if (!result.deletedCount) throw notFound("Notification not found.");
}

/**
 * Record the answer to an invitation on the invitation notification itself.
 * Called when the user accepts or declines from any screen.
 */
export async function resolveInvitationNotification(
  invitationId: string,
  status: "accepted" | "declined" | "withdrawn"
): Promise<void> {
  try {
    await connectDb();
    await NotificationModel.updateMany(
      { invitationId, type: { $in: ["collection_invitation", "canvas_invitation"] } },
      { $set: { invitationStatus: status, isRead: true } }
    );
  } catch (error) {
    console.error("[notifications] Could not update invitation notification:", error);
  }
}

/** Remove every notification linked to a collection or canvas that was deleted. */
export async function deleteNotificationsFor(
  field: "collectionId" | "canvasId",
  id: string
): Promise<void> {
  try {
    await connectDb();
    await NotificationModel.deleteMany({ [field]: id });
  } catch (error) {
    console.error("[notifications] Could not clean up notifications:", error);
  }
}

/** Remove all notifications of a deleted account. */
export async function deleteNotificationsForUser(userId: string): Promise<void> {
  try {
    await connectDb();
    await NotificationModel.deleteMany({ $or: [{ recipientId: userId }, { actorId: userId }] });
  } catch (error) {
    console.error("[notifications] Could not clean up user notifications:", error);
  }
}
