import { useMemo } from "react";
import type { UnknownAction } from "@reduxjs/toolkit";
import { useAppDispatch, type AppThunk } from "@/store";
import { apiDelete, apiErrorMessage, apiGet, apiPatch, apiPost } from "@/shared/lib/api";
import { toastError, toastMessage } from "@/store/notify";
import { uid } from "@/shared/lib/utils";
import { activityActions } from "@/features/activity";
import { picturesActions } from "@/features/pictures/slice";
import { usersActions } from "@/features/profile/slice";
import type { User } from "@/features/profile/model";
import type { Collection, CollectionAppearance, CollectionPermissions } from "./model";
import { collectionsActions } from "./slice";

export type CreateCollectionInput = {
  name: string;
  description?: string;
  cover?: string | null;
  coverPublicId?: string | null;
  coverColor?: string;
  privacy?: Collection["privacy"];
  appearance?: Partial<CollectionAppearance>;
  permissions?: Partial<CollectionPermissions>;
  /** Usernames to invite right after the collection is created. */
  inviteUsernames?: string[];
};

type PlainDispatch = (action: UnknownAction) => unknown;

async function mergeUserByUsername(dispatch: PlainDispatch, username: string): Promise<void> {
  try {
    const users = await apiGet<User[]>(`/users?search=${encodeURIComponent(username)}`);
    if (users.length) dispatch(usersActions.mergeUsers(users));
  } catch {
    // Only used for display names.
  }
}

export const createCollectionThunk =
  (input: CreateCollectionInput): AppThunk<Promise<Collection | null>> =>
  async (dispatch, getState) => {
    const userId = getState().session.userId;
    try {
      let col = await apiPost<Collection>("/collections", {
        name: input.name,
        description: input.description ?? "",
        cover: input.cover ?? null,
        coverPublicId: input.coverPublicId ?? null,
        coverColor: input.coverColor ?? "#c9a27e",
        privacy: input.privacy ?? "private",
        appearance: input.appearance ?? {},
        permissions: input.permissions ?? {},
      });
      const invites = (input.inviteUsernames ?? []).map((u) => u.trim().replace(/^@/, "")).filter(Boolean);
      if (invites.length) {
        for (const username of invites) {
          try {
            col = await apiPost<Collection>(`/collections/${col.id}/invitations`, { username });
            await mergeUserByUsername(dispatch, username);
          } catch (error) {
            toastError(dispatch, error, `Could not invite ${username}.`);
          }
        }
      }
      dispatch(collectionsActions.replaceCollection(col));
      dispatch(
        activityActions.addActivity({
          id: uid("a"),
          kind: "collection",
          userId,
          collectionId: col.id,
          text: `created the collection ${col.name}`,
          createdAt: col.createdAt,
        })
      );
      return col;
    } catch (error) {
      toastError(dispatch, error, "Could not create the collection.");
      return null;
    }
  };

export const deleteCollectionThunk =
  (id: string): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    try {
      await apiDelete(`/collections/${id}`);
      dispatch(collectionsActions.removeCollection(id));
      dispatch(picturesActions.removePicturesOfCollection(id));
      return true;
    } catch (error) {
      toastError(dispatch, error, "Could not delete the collection.");
      return false;
    }
  };

export const inviteCollaboratorThunk =
  (collectionId: string, username: string): AppThunk<Promise<{ ok: boolean; message: string }>> =>
  async (dispatch) => {
    const clean = username.trim().replace(/^@/, "");
    if (!clean) return { ok: false, message: "Enter a username to invite." };
    try {
      const col = await apiPost<Collection>(`/collections/${collectionId}/invitations`, { username: clean });
      dispatch(collectionsActions.replaceCollection(col));
      await mergeUserByUsername(dispatch, clean);
      return { ok: true, message: `Invitation sent to @${clean}.` };
    } catch (error) {
      return { ok: false, message: apiErrorMessage(error, "Could not send the invitation.") };
    }
  };

export const respondCollectionInvitationThunk =
  (collectionId: string, invitationId: string, status: "accepted" | "declined"): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    try {
      const col = await apiPatch<Collection>(
        `/collections/${collectionId}/invitations/${invitationId}`,
        { status }
      );
      dispatch(collectionsActions.replaceCollection(col));
      return true;
    } catch (error) {
      toastError(dispatch, error, "Could not answer the invitation.");
      return false;
    }
  };

async function saveCollection(
  dispatch: PlainDispatch,
  request: () => Promise<Collection>,
  fallback: string
): Promise<boolean> {
  try {
    const col = await request();
    dispatch(collectionsActions.replaceCollection(col));
    return true;
  } catch (error) {
    toastError(dispatch, error, fallback);
    return false;
  }
}

const EDITABLE_FIELDS = ["name", "description", "cover", "coverPublicId", "coverColor", "privacy"] as const;

export function useCollectionActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      createCollection: (input: CreateCollectionInput) => dispatch(createCollectionThunk(input)),
      updateCollection: (id: string, patch: Partial<Collection>) => {
        const body: Record<string, unknown> = {};
        for (const key of EDITABLE_FIELDS) {
          if (key in patch) body[key] = patch[key];
        }
        return saveCollection(
          dispatch,
          () => apiPatch<Collection>(`/collections/${id}`, body),
          "Could not save the collection."
        );
      },
      updateCollectionAppearance: (id: string, patch: Partial<CollectionAppearance>) =>
        saveCollection(
          dispatch,
          () => apiPatch<Collection>(`/collections/${id}/appearance`, { appearance: patch }),
          "Could not save the collection appearance."
        ),
      updateCollectionPermissions: (id: string, patch: Partial<CollectionPermissions>) =>
        saveCollection(
          dispatch,
          () => apiPatch<Collection>(`/collections/${id}/permissions`, { permissions: patch }),
          "Could not save the permissions."
        ),
      deleteCollection: (id: string) => dispatch(deleteCollectionThunk(id)),
      setArchived: (id: string, archived: boolean) =>
        saveCollection(
          dispatch,
          () => apiPost<Collection>(`/collections/${id}/archive`, { archived }),
          "Could not update the collection."
        ),
      touchCollection: (id: string) => {
        dispatch(collectionsActions.touchCollection({ id, at: new Date().toISOString() }));
        void apiPost(`/collections/${id}/touch`).catch(() => {
          // Opening a collection should still work when the touch request fails.
        });
      },
      inviteCollaborator: (collectionId: string, username: string) =>
        dispatch(inviteCollaboratorThunk(collectionId, username)),
      respondInvitation: (collectionId: string, invitationId: string, status: "accepted" | "declined") =>
        dispatch(respondCollectionInvitationThunk(collectionId, invitationId, status)),
      cancelInvitation: (collectionId: string, invitationId: string) =>
        saveCollection(
          dispatch,
          () => apiDelete<Collection>(`/collections/${collectionId}/invitations/${invitationId}`),
          "Could not cancel the invitation."
        ),
      removeCollaborator: (collectionId: string, userId: string) =>
        saveCollection(
          dispatch,
          () => apiDelete<Collection>(`/collections/${collectionId}/members/${userId}`),
          "Could not remove the collaborator."
        ),
      updateMemberRole: (collectionId: string, userId: string, role: "editor" | "viewer") =>
        saveCollection(
          dispatch,
          () => apiPatch<Collection>(`/collections/${collectionId}/members/${userId}`, { role }),
          "Could not update the role."
        ),
      notify: (message: string) => toastMessage(dispatch, message, "success"),
    }),
    [dispatch]
  );
}

export type CollectionActions = ReturnType<typeof useCollectionActions>;
