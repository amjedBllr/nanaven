import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store/root-reducer";
import type { Collection } from "./model";
import { canUploadCollection } from "./permissions";

const selectCollectionsById = (s: RootState) => s.collections.byId;
const selectCollectionIds = (s: RootState) => s.collections.allIds;

export const selectCollectionsByIdMap = selectCollectionsById;

export const selectCollectionById = (s: RootState, id: string): Collection | undefined => s.collections.byId[id];

export const selectCollections = createSelector([selectCollectionsById, selectCollectionIds], (byId, ids) =>
  ids.map((id) => byId[id]).filter(Boolean)
);

export const selectRecentCollections = createSelector([selectCollections], (collections) =>
  collections
    .filter((c) => !c.archived)
    .sort((a, b) => +new Date(b.lastAccessedAt) - +new Date(a.lastAccessedAt))
    .slice(0, 3)
);

export const selectUploadableCollections = createSelector(
  [selectCollections, (s: RootState) => s.session.userId],
  (collections, userId) => collections.filter((c) => !c.archived && canUploadCollection(c, userId))
);

/** Pending invitations that other people sent to the signed-in user. */
export const selectPendingInvitesCount = createSelector(
  [selectCollections, (s: RootState) => s.session.userId],
  (collections, userId) =>
    collections.reduce(
      (n, c) => n + c.invitations.filter((i) => i.status === "pending" && i.invitedBy !== userId).length,
      0
    )
);
