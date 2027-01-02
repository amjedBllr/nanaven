import { useMemo } from "react";
import type { UnknownAction } from "@reduxjs/toolkit";
import { useAppDispatch, type AppThunk } from "@/store";
import { apiDelete, apiErrorMessage, apiGet, apiPatch, apiPost } from "@/shared/lib/api";
import { toastError } from "@/store/notify";
import { uid } from "@/shared/lib/utils";
import { activityActions } from "@/features/activity";
import { usersActions } from "@/features/profile/slice";
import type { User } from "@/features/profile/model";
import {
  defaultCanvasPermissions,
  type CanvasPermissions,
  type CanvasProject,
} from "./model";
import { canvasesActions } from "./slice";

/** Canvas save requests run in order for each canvas, so autosave never overwrites newer edits. */
const saveQueues = new Map<string, Promise<unknown>>();

type PlainDispatch = (action: UnknownAction) => unknown;

function patchCanvas(
  dispatch: PlainDispatch,
  id: string,
  patch: Partial<CanvasProject>,
  touch = true
): Promise<boolean> {
  const previous = saveQueues.get(id) ?? Promise.resolve();
  const next = previous.then(async () => {
    try {
      const saved = await apiPatch<CanvasProject>(`/canvases/${id}`, { ...patch, touch });
      dispatch(
        canvasesActions.updateCanvas({
          id,
          patch,
          updatedAt: saved.updatedAt,
          options: { touch },
        })
      );
      return true;
    } catch (error) {
      toastError(dispatch, error, "Could not save the canvas.");
      return false;
    }
  });
  saveQueues.set(id, next);
  return next;
}

async function mergeUserByUsername(dispatch: PlainDispatch, username: string): Promise<void> {
  try {
    const users = await apiGet<User[]>(`/users?search=${encodeURIComponent(username)}`);
    if (users.length) dispatch(usersActions.mergeUsers(users));
  } catch {
    // Only used for display names.
  }
}

export const createCanvasThunk =
  (input: Partial<CanvasProject> & { name: string }): AppThunk<Promise<CanvasProject | null>> =>
  async (dispatch, getState) => {
    const userId = getState().session.userId;
    try {
      const project = await apiPost<CanvasProject>("/canvases", {
        name: input.name,
        width: input.width,
        height: input.height,
        background: input.background,
        backgroundImage: input.backgroundImage ?? null,
        backgroundImagePublicId: input.backgroundImagePublicId ?? null,
        privacy: input.privacy ?? "private",
        permissions: { ...defaultCanvasPermissions, ...(input.permissions ?? {}) },
      });
      dispatch(canvasesActions.addCanvas(project));
      dispatch(
        activityActions.addActivity({
          id: uid("a"),
          kind: "canvas",
          userId,
          canvasId: project.id,
          text: `created the canvas ${project.name}`,
          createdAt: project.createdAt,
        })
      );
      return project;
    } catch (error) {
      toastError(dispatch, error, "Could not create the canvas.");
      return null;
    }
  };

export const duplicateCanvasThunk =
  (id: string): AppThunk<Promise<CanvasProject | null>> =>
  async (dispatch) => {
    try {
      const copy = await apiPost<CanvasProject>(`/canvases/${id}/duplicate`);
      dispatch(canvasesActions.addCanvas(copy));
      return copy;
    } catch (error) {
      toastError(dispatch, error, "Could not duplicate the canvas.");
      return null;
    }
  };

export const inviteCanvasCollaboratorThunk =
  (canvasId: string, username: string): AppThunk<Promise<{ ok: boolean; message: string }>> =>
  async (dispatch) => {
    const clean = username.trim().replace(/^@/, "");
    if (!clean) return { ok: false, message: "Enter a username to invite." };
    try {
      const project = await apiPost<CanvasProject>(`/canvases/${canvasId}/invitations`, { username: clean });
      dispatch(canvasesActions.replaceCanvas(project));
      await mergeUserByUsername(dispatch, clean);
      return { ok: true, message: `Invitation sent to @${clean}.` };
    } catch (error) {
      return { ok: false, message: apiErrorMessage(error, "Could not send the invitation.") };
    }
  };

async function saveCanvas(
  dispatch: PlainDispatch,
  request: () => Promise<CanvasProject>,
  fallback: string
): Promise<boolean> {
  try {
    const project = await request();
    dispatch(canvasesActions.replaceCanvas(project));
    return true;
  } catch (error) {
    toastError(dispatch, error, fallback);
    return false;
  }
}

export function useCanvasActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      createCanvas: (input: Partial<CanvasProject> & { name: string }) => dispatch(createCanvasThunk(input)),
      updateCanvas: (id: string, patch: Partial<CanvasProject>, options?: { touch?: boolean }) =>
        patchCanvas(dispatch, id, patch, options?.touch !== false),
      deleteCanvas: (id: string) =>
        (async () => {
          try {
            await apiDelete(`/canvases/${id}`);
            dispatch(canvasesActions.removeCanvas(id));
            return true;
          } catch (error) {
            toastError(dispatch, error, "Could not delete the canvas.");
            return false;
          }
        })(),
      duplicateCanvas: (id: string) => dispatch(duplicateCanvasThunk(id)),
      updateCanvasPermissions: (id: string, patch: Partial<CanvasPermissions>) =>
        saveCanvas(
          dispatch,
          () => apiPatch<CanvasProject>(`/canvases/${id}/permissions`, { permissions: patch }),
          "Could not save the permissions."
        ),
      inviteCanvasCollaborator: (canvasId: string, username: string) =>
        dispatch(inviteCanvasCollaboratorThunk(canvasId, username)),
      cancelCanvasInvitation: (canvasId: string, invitationId: string) =>
        saveCanvas(
          dispatch,
          () => apiDelete<CanvasProject>(`/canvases/${canvasId}/invitations/${invitationId}`),
          "Could not cancel the invitation."
        ),
      removeCanvasCollaborator: (canvasId: string, userId: string) =>
        saveCanvas(
          dispatch,
          () => apiDelete<CanvasProject>(`/canvases/${canvasId}/members/${userId}`),
          "Could not remove the collaborator."
        ),
      updateCanvasMemberRole: (canvasId: string, userId: string, role: "editor" | "viewer") =>
        saveCanvas(
          dispatch,
          () => apiPatch<CanvasProject>(`/canvases/${canvasId}/members/${userId}`, { role }),
          "Could not update the role."
        ),
    }),
    [dispatch]
  );
}
