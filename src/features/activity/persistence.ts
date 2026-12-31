import type { UnknownAction } from "@reduxjs/toolkit";
import type { PersistenceDescriptor } from "@/store/persistence";
import type { ActivityItem } from "./model";
import { activityActions } from "./slice";

export const activityPersistence: PersistenceDescriptor = {
  keys: { domain: "activity", legacyKey: "nanaven:v1:activity" },
  pick: (state) => state.activity,
  serialize: (state) => state.activity,
  hydrate: (value): UnknownAction | null =>
    Array.isArray(value) ? activityActions.setActivity(value as ActivityItem[]) : null,
};
