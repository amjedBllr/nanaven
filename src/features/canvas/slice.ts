import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import { normalize, type Normalized } from "@/store/normalized";
import { mockCanvasProjects } from "./data";
import {
  withCanvasDefaults,
  type CanvasInvitation,
  type CanvasMember,
  type CanvasPermissions,
  type CanvasProject,
} from "./model";

export type CanvasesSliceState = Normalized<CanvasProject>;

const canvasesSlice = createSlice({
  name: "canvases",
  initialState: normalize(mockCanvasProjects) as CanvasesSliceState,
  reducers: {
    setCanvases(state, action: PayloadAction<CanvasProject[]>) {
      const next = normalize(action.payload.map(withCanvasDefaults));
      state.byId = next.byId;
      state.allIds = next.allIds;
    },
    addCanvas(state, action: PayloadAction<CanvasProject>) {
      const project = withCanvasDefaults(action.payload);
      state.byId[project.id] = project;
      state.allIds.unshift(project.id);
    },
    updateCanvasPermissions(state, action: PayloadAction<{ id: string; patch: Partial<CanvasPermissions> }>) {
      const { id, patch } = action.payload;
      const project = state.byId[id];
      if (!project) return;
      state.byId[id] = { ...project, permissions: { ...project.permissions, ...patch } };
    },
    addCanvasInvitation(state, action: PayloadAction<{ canvasId: string; invitation: CanvasInvitation }>) {
      const { canvasId, invitation } = action.payload;
      const project = state.byId[canvasId];
      if (!project) return;
      state.byId[canvasId] = { ...project, invitations: [invitation, ...project.invitations] };
    },
    removeCanvasInvitation(state, action: PayloadAction<{ canvasId: string; invitationId: string }>) {
      const { canvasId, invitationId } = action.payload;
      const project = state.byId[canvasId];
      if (!project) return;
      state.byId[canvasId] = { ...project, invitations: project.invitations.filter((i) => i.id !== invitationId) };
    },
    addCanvasMember(state, action: PayloadAction<{ canvasId: string; member: CanvasMember }>) {
      const { canvasId, member } = action.payload;
      const project = state.byId[canvasId];
      if (!project) return;
      state.byId[canvasId] = { ...project, members: [...project.members, member] };
    },
    removeCanvasCollaborator(state, action: PayloadAction<{ canvasId: string; userId: string }>) {
      const { canvasId, userId } = action.payload;
      const project = state.byId[canvasId];
      if (!project) return;
      state.byId[canvasId] = { ...project, members: project.members.filter((m) => m.userId !== userId) };
    },
    updateCanvasMemberRole(
      state,
      action: PayloadAction<{ canvasId: string; userId: string; role: "editor" | "viewer" }>
    ) {
      const { canvasId, userId, role } = action.payload;
      const project = state.byId[canvasId];
      if (!project) return;
      state.byId[canvasId] = {
        ...project,
        members: project.members.map((m) => (m.userId === userId ? { ...m, role } : m)),
      };
    },
    updateCanvas(
      state,
      action: PayloadAction<{
        id: string;
        patch: Partial<CanvasProject>;
        updatedAt: string;
        options?: { touch?: boolean };
      }>
    ) {
      const { id, patch, updatedAt, options } = action.payload;
      const project = state.byId[id];
      if (!project) return;
      state.byId[id] = {
        ...project,
        ...patch,
        updatedAt: options?.touch === false ? project.updatedAt : updatedAt,
      };
    },
    replaceCanvas(state, action: PayloadAction<CanvasProject>) {
      const project = withCanvasDefaults(action.payload);
      if (!(project.id in state.byId)) state.allIds.unshift(project.id);
      state.byId[project.id] = project;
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
export const canvasesReducer = canvasesSlice.reducer;
