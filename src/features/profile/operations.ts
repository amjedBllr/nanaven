import { useMemo } from "react";
import type { UnknownAction } from "@reduxjs/toolkit";
import { useAppDispatch, type AppThunk } from "@/store";
import { apiDelete, apiPatch, apiUpload } from "@/shared/lib/api";
import { toastError } from "@/store/notify";
import { usersActions, profileAppearanceActions } from "./slice";
import type { ProfileAppearance, User } from "./model";

export type ProfilePatch = Partial<Pick<User, "name" | "username" | "avatar" | "bio" | "cover" | "pronouns" | "location">> & {
  /** Cloudinary public id of a new cover upload. */
  coverPublicId?: string | null;
};

type ProfileView = User & { appearance: ProfileAppearance };

type PlainDispatch = (action: UnknownAction) => unknown;

/** Put a server profile payload into the users map and the appearance slice. */
function applyProfileView(dispatch: PlainDispatch, view: ProfileView): void {
  const { appearance, ...user } = view;
  dispatch(usersActions.mergeUsers([user]));
  dispatch(profileAppearanceActions.hydrateProfileAppearance(appearance));
}

const updateCurrentUserThunk =
  (patch: ProfilePatch): AppThunk<Promise<boolean>> =>
  async (dispatch, getState) => {
    const userId = getState().session.userId;
    try {
      const { username, ...profilePatch } = patch;
      if (username !== undefined) {
        const current = getState().users.byId[userId];
        if (!current || current.username !== username) {
          const updated = await apiPatch<User>(`/users/${userId}`, { username });
          dispatch(usersActions.mergeUsers([updated]));
        }
      }
      if (Object.keys(profilePatch).length > 0) {
        const view = await apiPatch<ProfileView>("/profiles/me", profilePatch);
        applyProfileView(dispatch, view);
      }
      return true;
    } catch (error) {
      toastError(dispatch, error, "Could not save your profile.");
      return false;
    }
  };

const updateProfileAppearanceThunk =
  (patch: Partial<ProfileAppearance>): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    try {
      const view = await apiPatch<ProfileView>("/profiles/me/appearance", patch);
      applyProfileView(dispatch, view);
      return true;
    } catch (error) {
      toastError(dispatch, error, "Could not save your profile appearance.");
      return false;
    }
  };

const uploadAvatarThunk =
  (blob: Blob): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    try {
      const form = new FormData();
      form.append("file", blob, "avatar.jpg");
      const view = await apiUpload<ProfileView>("/profiles/me/avatar", form);
      applyProfileView(dispatch, view);
      return true;
    } catch (error) {
      toastError(dispatch, error, "Could not upload your profile picture.");
      return false;
    }
  };

/** Remove local caches so another account on this browser starts clean. */
function clearLocalAccountData(): void {
  try {
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith("nanaven:")) window.localStorage.removeItem(key);
    }
  } catch {
    /* ignore blocked storage */
  }
  try {
    window.indexedDB?.deleteDatabase("nanaven-storage");
  } catch {
    /* ignore blocked storage */
  }
}

/** Permanently delete the signed-in account, then return to the login page. */
const deleteAccountThunk = (): AppThunk<Promise<boolean>> => async (dispatch, getState) => {
  const userId = getState().session.userId;
  try {
    await apiDelete<{ deleted: boolean }>(`/users/${userId}`);
    clearLocalAccountData();
    window.location.assign("/login");
    return true;
  } catch (error) {
    toastError(dispatch, error, "Could not delete your account.");
    return false;
  }
};

const resetProfileAppearanceThunk = (): AppThunk<Promise<boolean>> => async (dispatch) => {
  try {
    const view = await apiDelete<ProfileView>("/profiles/me/appearance");
    applyProfileView(dispatch, view);
    return true;
  } catch (error) {
    toastError(dispatch, error, "Could not reset your profile appearance.");
    return false;
  }
};

export function useProfileActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      updateProfile: (patch: ProfilePatch) => dispatch(updateCurrentUserThunk(patch)),
      updateProfileAppearance: (patch: Partial<ProfileAppearance>) =>
        dispatch(updateProfileAppearanceThunk(patch)),
      uploadAvatar: (blob: Blob) => dispatch(uploadAvatarThunk(blob)),
      deleteAccount: () => dispatch(deleteAccountThunk()),
      resetProfileAppearance: () => dispatch(resetProfileAppearanceThunk()),
    }),
    [dispatch]
  );
}
