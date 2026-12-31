import { Schema, model, models, type Model } from "mongoose";
import type { AppNotification } from "@/features/notifications/model";

/** A notification record as stored in MongoDB. */
export type NotificationRecord = Omit<AppNotification, "id">;

const NOTIFICATION_TYPES = [
  "collection_invitation",
  "canvas_invitation",
  "invitation_accepted",
  "invitation_declined",
  "picture_added",
  "role_changed",
  "member_removed",
  "welcome",
  "system",
];

const notificationSchema = new Schema<NotificationRecord>(
  {
    recipientId: { type: String, required: true, index: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true },
    body: { type: String, default: "" },
    actorId: { type: String, default: null },
    collectionId: { type: String, default: null },
    canvasId: { type: String, default: null },
    invitationId: { type: String, default: null },
    invitationStatus: {
      type: String,
      enum: ["pending", "accepted", "declined", "withdrawn", null],
      default: null,
    },
    entityName: { type: String, default: null },
    role: { type: String, default: null },
    link: { type: String, default: null },
    isRead: { type: Boolean, default: false, index: true },
    createdAt: { type: String, required: true },
  },
  { versionKey: false, collection: "notifications" }
);

notificationSchema.index({ recipientId: 1, createdAt: -1 });

export const NotificationModel: Model<NotificationRecord> =
  (models.Notification as Model<NotificationRecord> | undefined) ??
  model<NotificationRecord>("Notification", notificationSchema);
