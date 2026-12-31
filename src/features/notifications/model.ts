/** Every kind of notification a user can receive. */
export type NotificationType =
  | "collection_invitation"
  | "canvas_invitation"
  | "invitation_accepted"
  | "invitation_declined"
  | "picture_added"
  | "role_changed"
  | "member_removed"
  | "welcome"
  | "system";

export type NotificationInvitationStatus = "pending" | "accepted" | "declined" | "withdrawn";

/** One notification document as the frontend sees it. */
export interface AppNotification {
  id: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  actorId: string | null;
  collectionId: string | null;
  canvasId: string | null;
  invitationId: string | null;
  invitationStatus: NotificationInvitationStatus | null;
  entityName: string | null;
  role: string | null;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

/** Notifications that carry an invitation the user can answer. */
export const invitationNotificationTypes: NotificationType[] = [
  "collection_invitation",
  "canvas_invitation",
];

export function isInvitationNotification(type: NotificationType): boolean {
  return invitationNotificationTypes.includes(type);
}
