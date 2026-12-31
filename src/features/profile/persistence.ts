import type { UnknownAction } from "@reduxjs/toolkit";
import type { PersistenceDescriptor } from "@/store/persistence";
import { demoSessionProvider } from "@/features/session";
import type { ProfileAppearance, User } from "./model";
import { profileAppearanceActions, usersActions } from "./slice";

/** Signed-in profile details, stored as one user object in the v1 key. */
export const profilePersistence: PersistenceDescriptor = {
  keys: { domain: "profile", legacyKey: "nanaven:v1:profile" },
  pick: (state) => state.users.byId[state.session.userId],
  serialize: (state) => state.users.byId[state.session.userId] ?? null,
  hydrate: (value): UnknownAction | null =>
    value != null
      ? usersActions.hydrateUsers({ userId: demoSessionProvider.getCurrentUserId(), saved: value as Partial<User> })
      : null,
};

export const profileAppearancePersistence: PersistenceDescriptor = {
  keys: { domain: "profileAppearance", legacyKey: "nanaven:v1:profile-appearance" },
  pick: (state) => state.profileAppearance,
  serialize: (state) => state.profileAppearance,
  hydrate: (value): UnknownAction | null =>
    value != null ? profileAppearanceActions.hydrateProfileAppearance(value as Partial<ProfileAppearance>) : null,
};
