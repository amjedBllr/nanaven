import { createSelector } from "@reduxjs/toolkit";
import type { RootState } from "@/store/root-reducer";
import type { CanvasProject } from "./model";

const selectCanvasesById = (s: RootState) => s.canvases.byId;
const selectCanvasIds = (s: RootState) => s.canvases.allIds;

export const selectCanvasById = (s: RootState, id: string): CanvasProject | undefined => s.canvases.byId[id];

export const selectCanvases = createSelector([selectCanvasesById, selectCanvasIds], (byId, ids) =>
  ids.map((id) => byId[id]).filter(Boolean)
);

export const selectRecentCanvases = createSelector([selectCanvases], (canvases) =>
  [...canvases].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt)).slice(0, 2)
);

/** Canvas sharing permissions. */
export function canvasMembershipOf(p: CanvasProject, userId: string) {
  return p.members?.find((m) => m.userId === userId);
}

export function canEditCanvasFor(p: CanvasProject, userId: string): boolean {
  if (p.ownerId === userId) return true;
  const m = canvasMembershipOf(p, userId);
  if (!m || m.role !== "editor") return false;
  return (p.permissions?.edit ?? "owner") === "collaborators";
}

export function canInviteCanvasFor(p: CanvasProject, userId: string): boolean {
  if (p.ownerId === userId) return true;
  const m = canvasMembershipOf(p, userId);
  if (!m || m.role !== "editor") return false;
  return (p.permissions?.invite ?? "owner") === "collaborators";
}
