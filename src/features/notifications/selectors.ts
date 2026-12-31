import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store/root-reducer";
import { isInvitationNotification, type AppNotification } from "./model";

const selectById = (s: RootState) => s.notifications.byId;
const selectIds = (s: RootState) => s.notifications.allIds;

/** All notifications, newest first. */
export const selectNotifications = createSelector([selectById, selectIds], (byId, ids) =>
  ids
    .map((id) => byId[id])
    .filter((item): item is AppNotification => Boolean(item))
    .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
);

export const selectUnreadNotificationsCount = createSelector([selectNotifications], (list) =>
  list.filter((n) => !n.isRead).length
);

/** Invitations that still wait for an answer. */
export const selectPendingInvitationsCount = createSelector([selectNotifications], (list) =>
  list.filter((n) => isInvitationNotification(n.type) && n.invitationStatus === "pending").length
);
