import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store/root-reducer";

export const selectActivity = (s: RootState) => s.activity;

export const selectRecentActivity = createSelector([selectActivity], (activity) =>
  [...activity].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)).slice(0, 6)
);
