import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store/root-reducer";
import { canDeletePictureFor, selectCollectionsByIdMap } from "@/features/collections";
import type { Picture } from "./model";

const selectPicturesById = (s: RootState) => s.pictures.byId;
const selectPictureIds = (s: RootState) => s.pictures.allIds;

export const selectPictureById = (s: RootState, id: string): Picture | undefined => s.pictures.byId[id];

export const selectPictures = createSelector([selectPicturesById, selectPictureIds], (byId, ids) =>
  ids.map((id) => byId[id]).filter(Boolean)
);

/** Number of pictures per collection id. Built once per pictures change. */
export const selectPictureCountByCollection = createSelector(
  [selectPicturesById, selectPictureIds],
  (byId, ids) => {
    const counts: Record<string, number> = {};
    for (const id of ids) {
      const p = byId[id];
      if (!p) continue;
      counts[p.collectionId] = (counts[p.collectionId] ?? 0) + 1;
    }
    return counts;
  }
);

export const selectCollectionPictureIds = createSelector([selectPicturesById, selectPictureIds], (byId, ids) => {
  const map: Record<string, string[]> = {};
  for (const id of ids) {
    const p = byId[id];
    if (!p) continue;
    (map[p.collectionId] ??= []).push(id);
  }
  return map;
});

export const selectRecentPictures = createSelector(
  [selectPictures, selectCollectionsByIdMap],
  (pictures, collectionsById) =>
    pictures
      .filter((p) => {
        const c = collectionsById[p.collectionId];
        return c && !c.archived;
      })
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .slice(0, 4)
);

export const selectCanDeletePicture = (s: RootState, pictureId: string): boolean => {
  const p = s.pictures.byId[pictureId];
  if (!p) return false;
  return canDeletePictureFor(p, s.collections.byId, s.session.userId);
};
