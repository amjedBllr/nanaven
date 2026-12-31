import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store/root-reducer";
import { selectCollections } from "@/features/collections";
import { selectPictureCountByCollection, selectPictures } from "@/features/pictures";
import type { User } from "./model";

const selectUsersById = (s: RootState) => s.users.byId;

export const selectUsers = createSelector([selectUsersById], (byId) => Object.values(byId));
export const selectUserById = (s: RootState, id: string): User | undefined => s.users.byId[id];
export const selectCurrentUser = (s: RootState): User =>
  s.users.byId[s.session.userId] ?? s.users.byId[s.users.allIds[0]];
export const selectProfileAppearance = (s: RootState) => s.profileAppearance;

/** Stats for the signed-in user's profile, using indexes instead of nested scans. */
export const selectProfileStats = createSelector(
  [selectCollections, selectPictureCountByCollection, selectPictures, (s: RootState) => s.session.userId],
  (collections, countByCollection, pictures, userId) => {
    const owned = collections.filter((c) => c.ownerId === userId || c.members.some((m) => m.userId === userId));
    const contributions = pictures.filter((p) => p.uploaderId === userId);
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
