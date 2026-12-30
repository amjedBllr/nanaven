import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type {
  ActivityItem,
  CanvasProject,
  Collection,
  CollectionAppearance,
  CollectionInvitation,
  CollectionMember,
  CollectionPermissions,
  FeedbackRequest,
  Picture,
  ProfileAppearance,
  SpaceTheme,
  ThemeMode,
  User,
} from "../types";
import { currentUserId, mockActivity, mockCanvasProjects, mockCollections, mockPictures, mockUsers } from "../mock-data";
import { defaultProfileAppearance } from "../profile-decorations";
import { defaultSpaceTheme, themePresets } from "../theme";

/* ------------------------------- helpers ------------------------------- */

export interface Normalized<T> {
  byId: Record<string, T>;
  allIds: string[];
}

export function normalize<T extends { id: string }>(items: T[]): Normalized<T> {
  const byId: Record<string, T> = {};
  const allIds: string[] = [];
  for (const item of items) {
    if (!(item.id in byId)) allIds.push(item.id);
    byId[item.id] = item;
  }
  return { byId, allIds };
}

export interface Toast {
  id: string;
  message: string;
  kind: "success" | "error" | "info";
}

/* ------------------------------- app ------------------------------- */

interface AppSliceState {
  hydrated: boolean;
  storageError: string | null;
}

const appSlice = createSlice({
  name: "app",
  initialState: { hydrated: false, storageError: null } as AppSliceState,
  reducers: {
    setHydrated(state, action: PayloadAction<boolean>) {
      state.hydrated = action.payload;
    },
    setStorageError(state, action: PayloadAction<string | null>) {
      state.storageError = action.payload;
    },
  },
});

export const appActions = appSlice.actions;

/* ------------------------------- users ------------------------------- */

type UsersSliceState = Normalized<User>;

const usersSlice = createSlice({
  name: "users",
  initialState: normalize(mockUsers) as UsersSliceState,
  reducers: {
    hydrateUsers(state, action: PayloadAction<Partial<User> | null>) {
      const saved = action.payload;
      if (!saved) return;
      const me = state.byId[currentUserId];
      if (me) state.byId[currentUserId] = { ...me, ...saved, id: currentUserId };
    },
    updateUser(state, action: PayloadAction<{ id: string; patch: Partial<User> }>) {
      const u = state.byId[action.payload.id];
      if (u) state.byId[action.payload.id] = { ...u, ...action.payload.patch };
    },
    resetUsers() {
      return normalize(mockUsers);
    },
  },
});

export const usersActions = usersSlice.actions;

/* ------------------------------- collections ------------------------------- */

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
    updateCollection(state, action: PayloadAction<{ id: string; patch: Partial<Collection>; touch?: boolean }>) {
      const { id, patch, touch } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = { ...col, ...patch, updatedAt: touch === false ? col.updatedAt : new Date().toISOString() };
    },
    updateCollectionAppearance(state, action: PayloadAction<{ id: string; patch: Partial<CollectionAppearance> }>) {
      const { id, patch } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = {
        ...col,
        appearance: { ...col.appearance, ...patch },
        updatedAt: new Date().toISOString(),
      };
    },
    updateCollectionPermissions(state, action: PayloadAction<{ id: string; patch: Partial<CollectionPermissions> }>) {
      const { id, patch } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = { ...col, permissions: { ...col.permissions, ...patch } };
    },
    removeCollection(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (!(id in state.byId)) return;
      delete state.byId[id];
      state.allIds = state.allIds.filter((x) => x !== id);
    },
    setArchived(state, action: PayloadAction<{ id: string; archived: boolean }>) {
      const { id, archived } = action.payload;
      const col = state.byId[id];
      if (!col) return;
      state.byId[id] = { ...col, archived, updatedAt: new Date().toISOString() };
    },
    touchCollection(state, action: PayloadAction<string>) {
      const col = state.byId[action.payload];
      if (!col) return;
      state.byId[action.payload] = { ...col, lastAccessedAt: new Date().toISOString() };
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
    updateMemberRole(state, action: PayloadAction<{ collectionId: string; userId: string; role: "editor" | "viewer" }>) {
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

/* ------------------------------- pictures ------------------------------- */

export type PicturesSliceState = Normalized<Picture>;

const picturesSlice = createSlice({
  name: "pictures",
  initialState: normalize(mockPictures) as PicturesSliceState,
  reducers: {
    setPictures(state, action: PayloadAction<Picture[]>) {
      const next = normalize(action.payload);
      state.byId = next.byId;
      state.allIds = next.allIds;
    },
    addPicture(state, action: PayloadAction<Picture>) {
      const pic = action.payload;
      state.byId[pic.id] = pic;
      state.allIds.unshift(pic.id);
    },
    updatePicture(state, action: PayloadAction<{ id: string; patch: Partial<Picture> }>) {
      const { id, patch } = action.payload;
      const pic = state.byId[id];
      if (pic) state.byId[id] = { ...pic, ...patch };
    },
    removePicture(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (!(id in state.byId)) return;
      delete state.byId[id];
      state.allIds = state.allIds.filter((x) => x !== id);
    },
    removePicturesOfCollection(state, action: PayloadAction<string>) {
      const collectionId = action.payload;
      const ids = state.allIds.filter((id) => state.byId[id]?.collectionId !== collectionId);
      const byId: Record<string, Picture> = {};
      for (const id of ids) byId[id] = state.byId[id];
      state.byId = byId;
      state.allIds = ids;
    },
    resetPictures() {
      return normalize(mockPictures);
    },
  },
});

export const picturesActions = picturesSlice.actions;

/* ------------------------------- canvases ------------------------------- */

export type CanvasesSliceState = Normalized<CanvasProject>;

const canvasesSlice = createSlice({
  name: "canvases",
  initialState: normalize(mockCanvasProjects) as CanvasesSliceState,
  reducers: {
    setCanvases(state, action: PayloadAction<CanvasProject[]>) {
      const next = normalize(action.payload);
      state.byId = next.byId;
      state.allIds = next.allIds;
    },
    addCanvas(state, action: PayloadAction<CanvasProject>) {
      const project = action.payload;
      state.byId[project.id] = project;
      state.allIds.unshift(project.id);
    },
    updateCanvas(
      state,
      action: PayloadAction<{ id: string; patch: Partial<CanvasProject>; options?: { touch?: boolean } }>
    ) {
      const { id, patch, options } = action.payload;
      const project = state.byId[id];
      if (!project) return;
      state.byId[id] = {
        ...project,
        ...patch,
        updatedAt: options?.touch === false ? project.updatedAt : new Date().toISOString(),
      };
    },
    removeCanvas(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (!(id in state.byId)) return;
      delete state.byId[id];
      state.allIds = state.allIds.filter((x) => x !== id);
    },
    resetCanvases() {
      return normalize(mockCanvasProjects);
    },
  },
});

export const canvasesActions = canvasesSlice.actions;

/* ------------------------------- activity / feedback ------------------------------- */

const activitySlice = createSlice({
  name: "activity",
  initialState: mockActivity as ActivityItem[],
  reducers: {
    setActivity(_state, action: PayloadAction<ActivityItem[]>) {
      return action.payload;
    },
    addActivity(state, action: PayloadAction<ActivityItem>) {
      state.unshift(action.payload);
    },
    resetActivity() {
      return mockActivity;
    },
  },
});

export const activityActions = activitySlice.actions;

const feedbackSlice = createSlice({
  name: "feedback",
  initialState: [] as FeedbackRequest[],
  reducers: {
    setFeedback(_state, action: PayloadAction<FeedbackRequest[]>) {
      return action.payload;
    },
    addFeedback(state, action: PayloadAction<FeedbackRequest>) {
      state.unshift(action.payload);
    },
    resetFeedback() {
      return [];
    },
  },
});

export const feedbackActions = feedbackSlice.actions;

/* ------------------------------- appearance ------------------------------- */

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

function baseTheme(): SpaceTheme {
  return { ...defaultSpaceTheme, light: { ...defaultSpaceTheme.light }, dark: { ...defaultSpaceTheme.dark } };
}

const spaceThemeSlice = createSlice({
  name: "spaceTheme",
  initialState: baseTheme(),
  reducers: {
    hydrateSpaceTheme(state, action: PayloadAction<Partial<SpaceTheme> | null>) {
      const saved = action.payload;
      if (!saved) return baseTheme();
      return {
        mode: saved.mode ?? "light",
        preset: saved.preset ?? "parchment",
        light: { ...defaultSpaceTheme.light, ...(saved.light ?? {}) },
        dark: { ...defaultSpaceTheme.dark, ...(saved.dark ?? {}) },
      };
    },
    updateSpaceTheme(state, action: PayloadAction<Partial<SpaceTheme>>) {
      return { ...state, ...action.payload };
    },
    setThemeMode(state, action: PayloadAction<ThemeMode>) {
      return { ...state, mode: action.payload };
    },
    applyThemePreset(state, action: PayloadAction<string>) {
      const preset = themePresets.find((p) => p.id === action.payload);
      if (!preset) return state;
      return { ...state, preset: preset.id, light: { ...preset.light }, dark: { ...preset.dark } };
    },
    resetSpaceTheme() {
      return baseTheme();
    },
  },
});

export const spaceThemeActions = spaceThemeSlice.actions;

/* ------------------------------- toasts ------------------------------- */

const toastsSlice = createSlice({
  name: "toasts",
  initialState: [] as Toast[],
  reducers: {
    pushToast(state, action: PayloadAction<Toast>) {
      state.push(action.payload);
      if (state.length > 4) state.splice(0, state.length - 4);
    },
    dismissToast(state, action: PayloadAction<string>) {
      return state.filter((t) => t.id !== action.payload);
    },
  },
});

export const toastsActions = toastsSlice.actions;

/* ------------------------------- reducer ------------------------------- */

export const rootReducer = {
  app: appSlice.reducer,
  users: usersSlice.reducer,
  collections: collectionsSlice.reducer,
  pictures: picturesSlice.reducer,
  canvases: canvasesSlice.reducer,
  activity: activitySlice.reducer,
  feedback: feedbackSlice.reducer,
  profileAppearance: profileAppearanceSlice.reducer,
  spaceTheme: spaceThemeSlice.reducer,
  toasts: toastsSlice.reducer,
};
