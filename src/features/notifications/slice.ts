import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { normalize, type Normalized } from "@/store/normalized";
import type { AppNotification } from "./model";

export type NotificationsSliceState = Normalized<AppNotification>;

const emptyState: NotificationsSliceState = { byId: {}, allIds: [] };

const notificationsSlice = createSlice({
  name: "notifications",
  initialState: emptyState,
  reducers: {
    setNotifications(state, action: PayloadAction<AppNotification[]>) {
      const next = normalize(action.payload);
      state.byId = next.byId;
      state.allIds = next.allIds;
    },
    addNotification(state, action: PayloadAction<AppNotification>) {
      const item = action.payload;
      if (!(item.id in state.byId)) state.allIds.unshift(item.id);
      state.byId[item.id] = item;
    },
    updateNotification(state, action: PayloadAction<{ id: string; patch: Partial<AppNotification> }>) {
      const { id, patch } = action.payload;
      const item = state.byId[id];
      if (!item) return;
      state.byId[id] = { ...item, ...patch };
    },
    removeNotification(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (!(id in state.byId)) return;
      delete state.byId[id];
      state.allIds = state.allIds.filter((x) => x !== id);
    },
    markAllRead(state) {
      for (const id of state.allIds) {
        const item = state.byId[id];
        if (item && !item.isRead) state.byId[id] = { ...item, isRead: true };
      }
    },
    resetNotifications() {
      return emptyState;
    },
  },
});

export const notificationsActions = notificationsSlice.actions;
export const notificationsReducer = notificationsSlice.reducer;
