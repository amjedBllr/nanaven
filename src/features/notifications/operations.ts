import { useMemo } from "react";
import { useAppDispatch, useAppSelector, type AppThunk } from "@/store";
import { apiDelete, apiErrorMessage, apiGet, apiPatch, apiPost } from "@/shared/lib/api";
import { toastError, toastMessage } from "@/store/notify";
import { selectCollectionsByIdMap, collectionsActions } from "@/features/collections";
import { canvasesActions } from "@/features/canvas/slice";
import type { Collection } from "@/features/collections/model";
import type { CanvasProject } from "@/features/canvas/model";
import type { AppNotification } from "./model";
import { notificationsActions } from "./slice";

/** Load the signed-in user's notifications from the API. */
export const fetchNotificationsThunk = (): AppThunk<Promise<boolean>> => async (dispatch) => {
  try {
    const list = await apiGet<AppNotification[]>("/notifications");
    dispatch(notificationsActions.setNotifications(list));
    return true;
  } catch (error) {
    toastError(dispatch, error, "Could not load notifications.");
    return false;
  }
};

/** Mark one notification as read. Read status is permanent and saved in the database. */
export const markNotificationReadThunk =
  (id: string): AppThunk<Promise<void>> =>
  async (dispatch, getState) => {
    const item = getState().notifications.byId[id];
    if (!item || item.isRead) return;
    dispatch(notificationsActions.updateNotification({ id, patch: { isRead: true } }));
    try {
      await apiPatch<AppNotification>(`/notifications/${id}`, { isRead: true });
      dispatch(notificationsActions.updateNotification({ id, patch: { isRead: true } }));
    } catch (error) {
      dispatch(notificationsActions.updateNotification({ id, patch: { isRead: false } }));
      toastError(dispatch, error, "Could not update the notification.");
    }
  };

export const markAllNotificationsReadThunk = (): AppThunk<Promise<void>> => async (dispatch) => {
  dispatch(notificationsActions.markAllRead());
  try {
    await apiPost("/notifications/read-all");
  } catch (error) {
    toastError(dispatch, error, "Could not mark notifications as read.");
    void dispatch(fetchNotificationsThunk());
  }
};

export const deleteNotificationThunk =
  (id: string): AppThunk<Promise<void>> =>
  async (dispatch) => {
    try {
      await apiDelete(`/notifications/${id}`);
      dispatch(notificationsActions.removeNotification(id));
    } catch (error) {
      toastError(dispatch, error, "Could not delete the notification.");
    }
  };

/**
 * Accept or decline an invitation from its notification.
 * A collection invitation makes the user a member of that collection.
 * A canvas invitation makes the user a member of that canvas.
 */
export const respondInvitationNotificationThunk =
  (notification: AppNotification, status: "accepted" | "declined"): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    try {
      if (
        notification.type === "collection_invitation" &&
        notification.collectionId &&
        notification.invitationId
      ) {
        const col = await apiPatch<Collection>(
          `/collections/${notification.collectionId}/invitations/${notification.invitationId}`,
          { status }
        );
        dispatch(collectionsActions.replaceCollection(col));
        dispatch(
          notificationsActions.updateNotification({
            id: notification.id,
            patch: { isRead: true, invitationStatus: status },
          })
        );
        toastMessage(
          dispatch,
          status === "accepted" ? `You joined ${col.name}.` : `You declined “${col.name}”.`,
          "success"
        );
        return true;
      }

      if (notification.type === "canvas_invitation" && notification.canvasId && notification.invitationId) {
        const project = await apiPatch<CanvasProject>(
          `/canvases/${notification.canvasId}/invitations/${notification.invitationId}`,
          { status }
        );
        dispatch(canvasesActions.replaceCanvas(project));
        dispatch(
          notificationsActions.updateNotification({
            id: notification.id,
            patch: { isRead: true, invitationStatus: status },
          })
        );
        toastMessage(
          dispatch,
          status === "accepted" ? `You joined the canvas ${project.name}.` : `You declined “${project.name}”.`,
          "success"
        );
        return true;
      }

      toastMessage(dispatch, "This invitation is no longer available.", "error");
      return false;
    } catch (error) {
      toastError(dispatch, error, "Could not answer the invitation.");
      return false;
    }
  };

export function useNotificationActions() {
  const dispatch = useAppDispatch();
  const collectionsById = useAppSelector(selectCollectionsByIdMap);
  return useMemo(
    () => ({
      refresh: () => dispatch(fetchNotificationsThunk()),
      markRead: (id: string) => dispatch(markNotificationReadThunk(id)),
      markAllRead: () => dispatch(markAllNotificationsReadThunk()),
      remove: (id: string) => dispatch(deleteNotificationThunk(id)),
      respondInvitation: (notification: AppNotification, status: "accepted" | "declined") =>
        dispatch(respondInvitationNotificationThunk(notification, status)),
      /** Collection name for display, when the collection is already loaded. */
      collectionName: (notification: AppNotification) =>
        notification.entityName ??
        (notification.collectionId ? collectionsById[notification.collectionId]?.name : undefined) ??
        "a collection",
      errorMessage: (error: unknown, fallback?: string) => apiErrorMessage(error, fallback),
    }),
    [dispatch, collectionsById]
  );
}
