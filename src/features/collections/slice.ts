import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { normalize, type Normalized } from "@/store/normalized";
import { mockCollections } from "./data";
import type {
  Collection,
  CollectionAppearance,
  CollectionInvitation,
  CollectionMember,
  CollectionPermissions,
} from "./model";

export type CollectionsSliceState = Normalized<Collection>;

const collectionsSlice = createSlice({
  name: "collections",
  initialState: normalize(mockCollections) as CollectionsSliceState,
  reducers: {
    setCollections(state, action: PayloadAction<Collection[]>) {
      const next = normalize(action.payload);
      state.byId = next.byId;
      state.allIds = next.allIds;
    },
    addCollection(state, action: PayloadAction<Collection>) {
      const col = action.payload;
      state.byId[col.id] = col;
      state.allIds.unshift(col.id);
    },
    updateCollection(
      state,
      action: PayloadAction<{ id: string; patch: Partial<Collection>; updatedAt: string; touch?: boolean }>
    ) {
      const { id, patch, updatedAt, touch } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = { ...col, ...patch, updatedAt: touch === false ? col.updatedAt : updatedAt };
    },
    updateCollectionAppearance(
      state,
      action: PayloadAction<{ id: string; patch: Partial<CollectionAppearance>; updatedAt: string }>
    ) {
      const { id, patch, updatedAt } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = {
        ...col,
        appearance: { ...col.appearance, ...patch },
        updatedAt,
      };
    },
    updateCollectionPermissions(state, action: PayloadAction<{ id: string; patch: Partial<CollectionPermissions> }>) {
      const { id, patch } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = { ...col, permissions: { ...col.permissions, ...patch } };
    },
    replaceCollection(state, action: PayloadAction<Collection>) {
      const col = action.payload;
      if (!(col.id in state.byId)) state.allIds.unshift(col.id);
      state.byId[col.id] = col;
    },
    removeCollection(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (!(id in state.byId)) return;
      delete state.byId[id];
      state.allIds = state.allIds.filter((x) => x !== id);
    },
    setArchived(state, action: PayloadAction<{ id: string; archived: boolean; updatedAt: string }>) {
      const { id, archived, updatedAt } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = { ...col, archived, updatedAt };
    },
    touchCollection(state, action: PayloadAction<{ id: string; at: string }>) {
      const { id, at } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = { ...col, lastAccessedAt: at };
    },
    addPictureToCollection(state, action: PayloadAction<{ collectionId: string; pictureId: string; at: string }>) {
      const { collectionId, pictureId, at } = action.payload;
      const col = state.byId[collectionId];
      if (!col) return;
      state.byId[collectionId] = { ...col, pictureIds: [pictureId, ...col.pictureIds], updatedAt: at };
    },
    removePictureFromCollections(state, action: PayloadAction<string>) {
      const pictureId = action.payload;
      for (const id of state.allIds) {
        const col = state.byId[id];
        if (col.pictureIds.includes(pictureId)) {
          state.byId[id] = { ...col, pictureIds: col.pictureIds.filter((pid) => pid !== pictureId) };
        }
      }
    },
    addInvitation(state, action: PayloadAction<{ collectionId: string; invitation: CollectionInvitation }>) {
      const { collectionId, invitation } = action.payload;
      const col = state.byId[collectionId];
      if (!col) return;
      state.byId[collectionId] = { ...col, invitations: [invitation, ...col.invitations] };
    },
    removeInvitation(state, action: PayloadAction<{ collectionId: string; invitationId: string }>) {
      const { collectionId, invitationId } = action.payload;
      const col = state.byId[collectionId];
      if (!col) return;
      state.byId[collectionId] = { ...col, invitations: col.invitations.filter((i) => i.id !== invitationId) };
    },
    addMember(state, action: PayloadAction<{ collectionId: string; member: CollectionMember }>) {
      const { collectionId, member } = action.payload;
      const col = state.byId[collectionId];
      if (!col) return;
      state.byId[collectionId] = { ...col, members: [...col.members, member] };
    },
    removeCollaborator(state, action: PayloadAction<{ collectionId: string; userId: string }>) {
      const { collectionId, userId } = action.payload;
      const col = state.byId[collectionId];
      if (!col) return;
      state.byId[collectionId] = { ...col, members: col.members.filter((m) => m.userId !== userId) };
    },
    updateMemberRole(
      state,
      action: PayloadAction<{ collectionId: string; userId: string; role: "editor" | "viewer" }>
    ) {
      const { collectionId, userId, role } = action.payload;
      const col = state.byId[collectionId];
      if (!col) return;
      state.byId[collectionId] = {
        ...col,
        members: col.members.map((m) => (m.userId === userId ? { ...m, role } : m)),
      };
    },
    resetCollections() {
      return normalize(mockCollections);
    },
  },
});

export const collectionsActions = collectionsSlice.actions;
export const collectionsReducer = collectionsSlice.reducer;
