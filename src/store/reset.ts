import { useCallback } from "react";
import { useAppDispatch, type AppThunk } from "@/store";
import { clearPersistedDomains, createIndexedDbBackend } from "./persistence";
import { collectionsActions } from "@/features/collections";
import { picturesActions } from "@/features/pictures";
import { canvasesActions } from "@/features/canvas";
import { activityActions } from "@/features/activity";
import { usersActions, profileAppearanceActions } from "@/features/profile";
import { spaceThemeActions } from "@/features/appearance";
import { feedbackActions } from "@/features/feedback";
import { notificationsActions } from "@/features/notifications";

/** Clear saved local data and put every feature back to its demo starting state. */
export const resetDemoDataThunk = (): AppThunk => async (dispatch) => {
  if (typeof window !== "undefined") {
    let ls: Storage | null = null;
    try {
      ls = window.localStorage;
    } catch {
      ls = null;
    }
    if (ls) await clearPersistedDomains(createIndexedDbBackend(), ls);
  }
  dispatch(collectionsActions.resetCollections());
  dispatch(picturesActions.resetPictures());
  dispatch(canvasesActions.resetCanvases());
  dispatch(activityActions.resetActivity());
  dispatch(usersActions.resetUsers());
  dispatch(profileAppearanceActions.resetProfileAppearance());
  dispatch(spaceThemeActions.resetSpaceTheme());
  dispatch(feedbackActions.resetFeedback());
  dispatch(notificationsActions.resetNotifications());
};

export function useResetDemoData() {
  const dispatch = useAppDispatch();
  return useCallback(() => dispatch(resetDemoDataThunk()), [dispatch]);
}
