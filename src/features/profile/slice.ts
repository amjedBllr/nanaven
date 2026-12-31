import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { normalize, type Normalized } from "@/store/normalized";
import { mockUsers } from "./data";
import { defaultProfileAppearance } from "./decorations";
import type { ProfileAppearance, User } from "./model";

/* ------------------------------- users ------------------------------- */

export type UsersSliceState = Normalized<User>;

const usersSlice = createSlice({
  name: "users",
  initialState: normalize(mockUsers) as UsersSliceState,
  reducers: {
    hydrateUsers(state, action: PayloadAction<{ userId: string; saved: Partial<User> | null }>) {
      const { userId, saved } = action.payload;
      if (!saved) return;
      const me = state.byId[userId];
      if (me) state.byId[userId] = { ...me, ...saved, id: userId };
    },
    updateUser(state, action: PayloadAction<{ id: string; patch: Partial<User> }>) {
      const u = state.byId[action.payload.id];
      if (u) state.byId[action.payload.id] = { ...u, ...action.payload.patch };
    },
    setUsers(state, action: PayloadAction<User[]>) {
      const next = normalize(action.payload);
      state.byId = next.byId;
      state.allIds = next.allIds;
    },
    mergeUsers(state, action: PayloadAction<User[]>) {
      for (const user of action.payload) {
        if (!(user.id in state.byId)) state.allIds.push(user.id);
        state.byId[user.id] = { ...(state.byId[user.id] ?? user), ...user };
      }
    },
    resetUsers() {
      return normalize(mockUsers);
    },
  },
});

export const usersActions = usersSlice.actions;
export const usersReducer = usersSlice.reducer;

/* ------------------------------- profile appearance ------------------------------- */

const profileAppearanceSlice = createSlice({
  name: "profileAppearance",
  initialState: defaultProfileAppearance as ProfileAppearance,
  reducers: {
    hydrateProfileAppearance(_state, action: PayloadAction<Partial<ProfileAppearance> | null>) {
      const saved = action.payload;
      if (!saved) return { ...defaultProfileAppearance, decorations: { ...defaultProfileAppearance.decorations } };
      return {
        ...defaultProfileAppearance,
        ...saved,
        sections: { ...defaultProfileAppearance.sections, ...(saved.sections ?? {}) },
        decorations: { ...defaultProfileAppearance.decorations, ...(saved.decorations ?? {}) },
      };
    },
    updateProfileAppearance(state, action: PayloadAction<Partial<ProfileAppearance>>) {
      const patch = action.payload;
      return {
        ...state,
        ...patch,
        sections: patch.sections ? { ...state.sections, ...patch.sections } : state.sections,
        decorations: patch.decorations ? { ...state.decorations, ...patch.decorations } : state.decorations,
      };
    },
    resetProfileAppearance() {
      return { ...defaultProfileAppearance, decorations: { ...defaultProfileAppearance.decorations } };
    },
  },
});

export const profileAppearanceActions = profileAppearanceSlice.actions;
export const profileAppearanceReducer = profileAppearanceSlice.reducer;
