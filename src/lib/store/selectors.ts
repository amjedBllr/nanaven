import { createSelector } from "@reduxjs/toolkit";
import type { CanvasProject, Collection, Picture, User } from "../types";
import { currentUserId } from "../mock-data";
import type {
  CanvasesSliceState,
  CollectionsSliceState,
  Normalized,
  PicturesSliceState,
} from "./slices";
import type { FeedbackRequest } from "../types";

export interface RootState {
  app: { hydrated: boolean; storageError: string | null };
  users: Normalized<User>;
  collections: CollectionsSliceState;
  pictures: PicturesSliceState;
  canvases: CanvasesSliceState;
  activity: import("../types").ActivityItem[];
  feedback: FeedbackRequest[];
  profileAppearance: import("../types").ProfileAppearance;
  spaceTheme: import("../types").SpaceTheme;
  toasts: import("./slices").Toast[];
}

/* ------------------------------- primitives ------------------------------- */

const selectCollectionsById = (s: RootState) => s.collections.byId;
const selectCollectionIds = (s: RootState) => s.collections.allIds;
const selectPicturesById = (s: RootState) => s.pictures.byId;
const selectPictureIds = (s: RootState) => s.pictures.allIds;
const selectCanvasesById = (s: RootState) => s.canvases.byId;
const selectCanvasIds = (s: RootState) => s.canvases.allIds;
const selectUsersById = (s: RootState) => s.users.byId;
const selectActivity = (s: RootState) => s.activity;

export const selectHydrated = (s: RootState) => s.app.hydrated;
export const selectStorageError = (s: RootState) => s.app.storageError;
export const selectToasts = (s: RootState) => s.toasts;
export const selectProfileAppearance = (s: RootState) => s.profileAppearance;
export const selectSpaceTheme = (s: RootState) => s.spaceTheme;
export const selectFeedback = (s: RootState) => s.feedback;

export const selectCollectionById = (s: RootState, id: string): Collection | undefined => s.collections.byId[id];
export const selectCanvasById = (s: RootState, id: string): CanvasProject | undefined => s.canvases.byId[id];
export const selectPictureById = (s: RootState, id: string): Picture | undefined => s.pictures.byId[id];
export const selectUserById = (s: RootState, id: string): User | undefined => s.users.byId[id];

/* ------------------------------- lists (memoized) ------------------------------- */

export const selectCollections = createSelector([selectCollectionsById, selectCollectionIds], (byId, ids) =>
  ids.map((id) => byId[id]).filter(Boolean)
);

export const selectPictures = createSelector([selectPicturesById, selectPictureIds], (byId, ids) =>
  ids.map((id) => byId[id]).filter(Boolean)
);

export const selectCanvases = createSelector([selectCanvasesById, selectCanvasIds], (byId, ids) =>
  ids.map((id) => byId[id]).filter(Boolean)
);

export const selectUsers = createSelector([selectUsersById], (byId) => Object.values(byId));

export const selectCurrentUser = (s: RootState): User => s.users.byId[currentUserId] ?? s.users.byId[s.users.allIds[0]];

/* ------------------------------- indexes ------------------------------- */

/** Number of pictures per collection id. Built once per pictures change. */
export const selectPictureCountByCollection = createSelector([selectPicturesById, selectPictureIds], (byId, ids) => {
  const counts: Record<string, number> = {};
  for (const id of ids) {
    const p = byId[id];
    if (!p) continue;
    counts[p.collectionId] = (counts[p.collectionId] ?? 0) + 1;
  }
  return counts;
});

export const selectCollectionPictureIds = createSelector([selectPicturesById, selectPictureIds], (byId, ids) => {
  const map: Record<string, string[]> = {};
  for (const id of ids) {
    const p = byId[id];
    if (!p) continue;
    (map[p.collectionId] ??= []).push(id);
  }
  return map;
});

/* ------------------------------- recent lists ------------------------------- */

export const selectRecentCollections = createSelector([selectCollections], (collections) =>
  collections
    .filter((c) => !c.archived)
    .sort((a, b) => +new Date(b.lastAccessedAt) - +new Date(a.lastAccessedAt))
    .slice(0, 3)
);

export const selectRecentPictures = createSelector(
  [selectPictures, selectCollectionsById],
  (pictures, collectionsById) =>
    pictures
      .filter((p) => {
        const c = collectionsById[p.collectionId];
        return c && !c.archived;
      })
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 4)
);

export const selectRecentCanvases = createSelector([selectCanvases], (canvases) =>
  [...canvases].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)).slice(0, 2)
);

export const selectRecentActivity = createSelector([selectActivity], (activity) =>
  [...activity].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 6)
);

export const selectPendingInvitesCount = createSelector(
  [selectCollections, (s: RootState) => s.users.byId[currentUserId]?.id ?? currentUserId],
  (collections, userId) =>
    collections.reduce(
      (n, c) => n + c.invitations.filter((i) => i.status === "pending" && i.invitedBy !== userId).length,
      0
    )
);

/* ------------------------------- permissions ------------------------------- */

export interface MembershipInfo {
  role: "owner" | "editor" | "viewer";
}

export function membershipOf(c: Collection, userId: string) {
  return c.members.find((m) => m.userId === userId);
}

export function canUploadCollection(c: Collection, userId: string): boolean {
  const m = membershipOf(c, userId);
  if (!m) return false;
  if (m.role === "owner") return true;
  if (m.role === "viewer") return false;
  return c.permissions.upload === "collaborators";
}

export function canEditCollectionFor(c: Collection, userId: string): boolean {
  const m = membershipOf(c, userId);
  if (!m) return false;
  if (m.role === "owner") return true;
  return c.permissions.editDetails === "collaborators" && m.role === "editor";
}

export function canDeletePictureFor(
  p: Picture,
  collectionsById: Record<string, Collection>,
  userId: string
): boolean {
  const c = collectionsById[p.collectionId];
  if (!c) return p.uploaderId === userId;
  const m = membershipOf(c, userId);
  if (!m) return false;
  if (m.role === "owner") return true;
  if (c.permissions.remove === "collaborators" && m.role === "editor") return true;
  if (c.permissions.remove === "uploader") return p.uploaderId === userId;
  return false;
}

export const selectCanDeletePicture = (s: RootState, pictureId: string): boolean => {
  const p = s.pictures.byId[pictureId];
  if (!p) return false;
  return canDeletePictureFor(p, s.collections.byId, currentUserId);
};

export const selectUploadableCollections = createSelector(
  [selectCollections],
  (collections) => collections.filter((c) => !c.archived && canUploadCollection(c, currentUserId))
);

/** Stats for a user profile, using indexes instead of nested scans. */
export const selectProfileStats = createSelector(
  [selectCollections, selectPictureCountByCollection, selectPictures],
  (collections, countByCollection, pictures) => {
    const owned = collections.filter(
      (c) => c.ownerId === currentUserId || c.members.some((m) => m.userId === currentUserId)
    );
    const contributions = pictures.filter((p) => p.uploaderId === currentUserId);
    let pictureTotal = 0;
    for (const c of owned) pictureTotal += countByCollection[c.id] ?? 0;
    return {
      owned,
      contributions,
      stats: {
        collections: owned.length,
        pictures: pictureTotal,
        contributions: contributions.length,
      },
    };
  }
);
