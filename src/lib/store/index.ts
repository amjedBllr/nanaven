import { useMemo } from "react";
import { configureStore, type ThunkAction, type UnknownAction } from "@reduxjs/toolkit";
import { useDispatch, useSelector, useStore } from "react-redux";
import { currentUserId } from "../mock-data";
import type {
  CanvasProject,
  Collection,
  CollectionAppearance,
  CollectionPermissions,
  FeedbackRequest,
  Picture,
  ProfileAppearance,
  SpaceTheme,
  ThemeMode,
  User,
} from "../types";
import { themePresets } from "../theme";
import { uid } from "../utils";
import {
  activityActions,
  canvasesActions,
  collectionsActions,
  feedbackActions,
  picturesActions,
  profileAppearanceActions,
  rootReducer,
  spaceThemeActions,
  toastsActions,
  usersActions,
  type Toast,
} from "./slices";
import type { RootState } from "./selectors";
import { LEGACY_KEYS, MIGRATED_FLAG, V2_KEYS, createIndexedDbBackend } from "../persistence";

export * from "./slices";
export * from "./selectors";

export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState: preloadedState as RootState | undefined,
    devTools: process.env.NODE_ENV !== "production",
    middleware: (getDefault) => getDefault({ serializableCheck: false }),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
export type AppThunk<R = void> = ThunkAction<R, RootState, unknown, UnknownAction>;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
export const useAppStore = useStore.withTypes<AppStore>();

/* ----------------------------- thunks ----------------------------- */

export const createCollectionThunk =
  (input: Partial<Omit<Collection, "appearance">> & { name: string; appearance?: Partial<CollectionAppearance> }): AppThunk<Collection> =>
  (dispatch) => {
    const now = new Date().toISOString();
    const collabIds = (input.members ?? []).filter((m) => m.userId !== currentUserId);
    const col: Collection = {
      id: uid("c"),
      name: input.name,
      description: input.description ?? "",
      cover: input.cover ?? null,
      coverColor: input.coverColor ?? "#c9a27e",
      ownerId: currentUserId,
      members: [{ userId: currentUserId, role: "owner", joinedAt: now }, ...collabIds],
      invitations: [],
      pictureIds: [],
      privacy: input.privacy ?? "private",
      archived: false,
      createdAt: now,
      updatedAt: now,
      lastAccessedAt: now,
      appearance: {
        background: "#f7efe4",
        backgroundImage: null,
        accent: "#b0764f",
        text: "#43372c",
        cardRadius: 18,
        cardShadow: true,
        coverPosition: "50% 50%",
        layout: "grid",
        frame: "soft",
        ...(input.appearance ?? {}),
      },
      permissions: input.permissions ?? { upload: "collaborators", remove: "uploader", editDetails: "collaborators" },
    };
    dispatch(collectionsActions.addCollection(col));
    dispatch(
      activityActions.addActivity({
        id: uid("a"),
        kind: "collection",
        userId: currentUserId,
        collectionId: col.id,
        text: `created the collection ${col.name}`,
        createdAt: now,
      })
    );
    return col;
  };

export const deleteCollectionThunk =
  (id: string): AppThunk =>
  (dispatch) => {
    dispatch(collectionsActions.removeCollection(id));
    dispatch(picturesActions.removePicturesOfCollection(id));
  };

export const addPictureThunk =
  (collectionId: string, input: { url: string; caption?: string; description?: string; width?: number; height?: number }): AppThunk<Picture> =>
  (dispatch, getState) => {
    const now = new Date().toISOString();
    const pic: Picture = {
      id: uid("p"),
      collectionId,
      url: input.url,
      uploaderId: currentUserId,
      caption: input.caption ?? "",
      description: input.description ?? "",
      createdAt: now,
      width: input.width ?? 900,
      height: input.height ?? 700,
    };
    dispatch(picturesActions.addPicture(pic));
    dispatch(collectionsActions.addPictureToCollection({ collectionId, pictureId: pic.id, at: now }));
    const name = getState().collections.byId[collectionId]?.name ?? "a collection";
    dispatch(
      activityActions.addActivity({
        id: uid("a"),
        kind: "picture",
        userId: currentUserId,
        collectionId,
        text: `added a new picture to ${name}`,
        createdAt: now,
      })
    );
    return pic;
  };

export const removePictureThunk =
  (id: string): AppThunk =>
  (dispatch) => {
    dispatch(picturesActions.removePicture(id));
    dispatch(collectionsActions.removePictureFromCollections(id));
  };

export const inviteCollaboratorThunk =
  (collectionId: string, username: string): AppThunk<{ ok: boolean; message: string }> =>
  (dispatch, getState) => {
    const state = getState();
    const q = username.trim().toLowerCase().replace(/^@/, "");
    if (!q) return { ok: false, message: "Enter a username to invite." };
    const user = Object.values(state.users.byId).find((u) => u.username.toLowerCase() === q);
    if (!user) return { ok: false, message: `No user found with the username “${username}”.` };
    if (user.id === currentUserId) return { ok: false, message: "You are already the owner of this space." };
    const col = state.collections.byId[collectionId];
    if (!col) return { ok: false, message: "Collection not found." };
    if (col.members.some((m) => m.userId === user.id)) return { ok: false, message: `${user.name} is already a collaborator.` };
    if (col.invitations.some((i) => i.userId === user.id && i.status === "pending"))
      return { ok: false, message: `An invitation to ${user.name} is already pending.` };
    const now = new Date().toISOString();
    const inv = { id: uid("inv"), userId: user.id, status: "pending" as const, invitedAt: now, invitedBy: currentUserId };
    dispatch(collectionsActions.addInvitation({ collectionId, invitation: inv }));
    dispatch(
      activityActions.addActivity({
        id: uid("a"),
        kind: "invite",
        userId: currentUserId,
        collectionId,
        text: `invited ${user.name} to ${col.name}`,
        createdAt: now,
      })
    );
    return { ok: true, message: `Invitation sent to ${user.name}.` };
  };

export const createCanvasThunk =
  (input: Partial<CanvasProject> & { name: string }): AppThunk<CanvasProject> =>
  (dispatch) => {
    const now = new Date().toISOString();
    const project: CanvasProject = {
      id: uid("cv"),
      name: input.name,
      width: input.width ?? 1080,
      height: input.height ?? 1080,
      background: input.background ?? "#f6efe4",
      backgroundImage: input.backgroundImage ?? null,
      elements: [],
      ownerId: currentUserId,
      createdAt: now,
      updatedAt: now,
      thumbnail: null,
    };
    dispatch(canvasesActions.addCanvas(project));
    dispatch(
      activityActions.addActivity({
        id: uid("a"),
        kind: "canvas",
        userId: currentUserId,
        canvasId: project.id,
        text: `created the canvas ${project.name}`,
        createdAt: now,
      })
    );
    return project;
  };

export const duplicateCanvasThunk =
  (id: string): AppThunk<CanvasProject | null> =>
  (dispatch, getState) => {
    const src = getState().canvases.byId[id];
    if (!src) return null;
    const now = new Date().toISOString();
    const copy: CanvasProject = {
      ...src,
      id: uid("cv"),
      name: `${src.name} copy`,
      createdAt: now,
      updatedAt: now,
      elements: src.elements.map((el) => ({ ...el, id: uid("e") })),
    };
    dispatch(canvasesActions.addCanvas(copy));
    return copy;
  };

export const submitFeedbackThunk =
  (input: Omit<FeedbackRequest, "id" | "createdAt">): AppThunk<FeedbackRequest> =>
  (dispatch) => {
    const item: FeedbackRequest = { ...input, id: uid("fb"), createdAt: new Date().toISOString() };
    dispatch(feedbackActions.addFeedback(item));
    return item;
  };

export const resetDemoDataThunk = (): AppThunk => async (dispatch) => {
  if (typeof window !== "undefined") {
    try {
      for (const key of [...Object.values(LEGACY_KEYS), ...Object.values(V2_KEYS).filter(Boolean)]) {
        window.localStorage.removeItem(key as string);
      }
      for (const key of Object.keys(LEGACY_KEYS)) {
        window.localStorage.removeItem(MIGRATED_FLAG(key as keyof typeof LEGACY_KEYS));
      }
    } catch {
      /* ignore */
    }
    try {
      const backend = createIndexedDbBackend();
      for (const key of Object.values(V2_KEYS).filter(Boolean)) {
        await backend.remove(key as string);
      }
    } catch {
      /* ignore */
    }
  }
  dispatch(collectionsActions.resetCollections());
  dispatch(picturesActions.resetPictures());
  dispatch(canvasesActions.resetCanvases());
  dispatch(activityActions.resetActivity());
  dispatch(usersActions.resetUsers());
  dispatch(profileAppearanceActions.resetProfileAppearance());
  dispatch(spaceThemeActions.resetSpaceTheme());
  dispatch(feedbackActions.resetFeedback());
};

/* ----------------------------- actions hook ----------------------------- */

export function useAppActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      toast: (message: string, kind: Toast["kind"] = "success") => {
        const id = uid("toast");
        dispatch(toastsActions.pushToast({ id, message, kind }));
        window.setTimeout(() => dispatch(toastsActions.dismissToast(id)), 3200);
      },
      dismissToast: (id: string) => dispatch(toastsActions.dismissToast(id)),

      createCollection: (
        input: Partial<Omit<Collection, "appearance">> & { name: string; appearance?: Partial<CollectionAppearance> }
      ) => dispatch(createCollectionThunk(input)),
      updateCollection: (id: string, patch: Partial<Collection>) =>
        dispatch(collectionsActions.updateCollection({ id, patch })),
      updateCollectionAppearance: (id: string, patch: Partial<CollectionAppearance>) =>
        dispatch(collectionsActions.updateCollectionAppearance({ id, patch })),
      updateCollectionPermissions: (id: string, patch: Partial<CollectionPermissions>) =>
        dispatch(collectionsActions.updateCollectionPermissions({ id, patch })),
      deleteCollection: (id: string) => dispatch(deleteCollectionThunk(id)),
      setArchived: (id: string, archived: boolean) => dispatch(collectionsActions.setArchived({ id, archived })),
      touchCollection: (id: string) => dispatch(collectionsActions.touchCollection(id)),
      addPicture: (
        collectionId: string,
        input: { url: string; caption?: string; description?: string; width?: number; height?: number }
      ) => dispatch(addPictureThunk(collectionId, input)),
      updatePicture: (id: string, patch: Partial<Picture>) => dispatch(picturesActions.updatePicture({ id, patch })),
      removePicture: (id: string) => dispatch(removePictureThunk(id)),
      inviteCollaborator: (collectionId: string, username: string) =>
        dispatch(inviteCollaboratorThunk(collectionId, username)),
      cancelInvitation: (collectionId: string, invitationId: string) =>
        dispatch(collectionsActions.removeInvitation({ collectionId, invitationId })),
      removeCollaborator: (collectionId: string, userId: string) =>
        dispatch(collectionsActions.removeCollaborator({ collectionId, userId })),
      updateMemberRole: (collectionId: string, userId: string, role: "editor" | "viewer") =>
        dispatch(collectionsActions.updateMemberRole({ collectionId, userId, role })),

      updateProfile: (
        patch: Partial<Pick<User, "name" | "username" | "avatar" | "bio" | "cover" | "pronouns" | "location">>
      ) => dispatch(usersActions.updateUser({ id: currentUserId, patch })),
      updateProfileAppearance: (patch: Partial<ProfileAppearance>) =>
        dispatch(profileAppearanceActions.updateProfileAppearance(patch)),
      resetProfileAppearance: () => dispatch(profileAppearanceActions.resetProfileAppearance()),

      updateSpaceTheme: (patch: Partial<SpaceTheme>) => dispatch(spaceThemeActions.updateSpaceTheme(patch)),
      applyThemePreset: (presetId: string) => {
        if (!themePresets.some((p) => p.id === presetId)) return;
        dispatch(spaceThemeActions.applyThemePreset(presetId));
      },
      resetSpaceTheme: () => dispatch(spaceThemeActions.resetSpaceTheme()),
      setThemeMode: (mode: ThemeMode) => dispatch(spaceThemeActions.setThemeMode(mode)),

      createCanvas: (input: Partial<CanvasProject> & { name: string }) => dispatch(createCanvasThunk(input)),
      updateCanvas: (id: string, patch: Partial<CanvasProject>, options?: { touch?: boolean }) =>
        dispatch(canvasesActions.updateCanvas({ id, patch, options })),
      deleteCanvas: (id: string) => dispatch(canvasesActions.removeCanvas(id)),
      duplicateCanvas: (id: string) => dispatch(duplicateCanvasThunk(id)),

      submitFeedback: (input: Omit<FeedbackRequest, "id" | "createdAt">) =>
        dispatch(submitFeedbackThunk(input)),
      resetDemoData: () => dispatch(resetDemoDataThunk()),
    }),
    [dispatch]
  );
}

export type AppActions = ReturnType<typeof useAppActions>;
