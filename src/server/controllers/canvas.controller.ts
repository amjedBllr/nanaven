import { created, handle, ok, readJson } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import {
  cancelCanvasInvitation,
  createCanvas,
  deleteCanvas,
  duplicateCanvas,
  getCanvasForUser,
  inviteToCanvas,
  listCanvases,
  removeCanvasMember,
  respondToCanvasInvitation,
  updateCanvas,
  updateCanvasMemberRole,
  updateCanvasPermissions,
} from "@/server/services/canvas.service";

/** GET /api/canvases */
export function listCanvasesController() {
  return handle(async () => ok(await listCanvases(await requireUserId())));
}

/** POST /api/canvases */
export function createCanvasController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    return created(await createCanvas(userId, await readJson(request)));
  });
}

/** GET /api/canvases/[id] */
export function getCanvasController(_request: Request, id: string) {
  return handle(async () => ok(await getCanvasForUser(await requireUserId(), id)));
}

/** PATCH /api/canvases/[id] */
export function updateCanvasController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateCanvas(userId, id, await readJson(request)));
  });
}

/** DELETE /api/canvases/[id] */
export function deleteCanvasController(_request: Request, id: string) {
  return handle(async () => {
    await deleteCanvas(await requireUserId(), id);
    return ok({ deleted: true });
  });
}

/** PATCH /api/canvases/[id]/permissions */
export function updateCanvasPermissionsController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateCanvasPermissions(userId, id, await readJson(request)));
  });
}

/** POST /api/canvases/[id]/duplicate */
export function duplicateCanvasController(_request: Request, id: string) {
  return handle(async () => created(await duplicateCanvas(await requireUserId(), id)));
}

/** POST /api/canvases/[id]/invitations */
export function inviteCanvasController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return created(await inviteToCanvas(userId, id, await readJson(request)));
  });
}

/** DELETE /api/canvases/[id]/invitations/[invitationId] */
export function cancelCanvasInvitationController(_request: Request, id: string, invitationId: string) {
  return handle(async () => ok(await cancelCanvasInvitation(await requireUserId(), id, invitationId)));
}

/** PATCH /api/canvases/[id]/invitations/[invitationId] */
export function respondCanvasInvitationController(request: Request, id: string, invitationId: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await respondToCanvasInvitation(userId, id, invitationId, await readJson(request)));
  });
}

/** PATCH /api/canvases/[id]/members/[userId] */
export function updateCanvasMemberController(request: Request, id: string, memberId: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateCanvasMemberRole(userId, id, memberId, await readJson(request)));
  });
}

/** DELETE /api/canvases/[id]/members/[userId] */
export function removeCanvasMemberController(_request: Request, id: string, memberId: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await removeCanvasMember(userId, id, memberId));
  });
}
