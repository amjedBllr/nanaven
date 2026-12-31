import { created, handle, ok, readJson } from "@/server/lib/http";
import { requireUserId } from "@/server/lib/session";
import {
  cancelCollectionInvitation,
  createCollection,
  deleteCollection,
  getCollectionForUser,
  inviteToCollection,
  listCollections,
  removeCollectionMember,
  respondToCollectionInvitation,
  setCollectionArchived,
  touchCollection,
  updateCollection,
  updateCollectionAppearance,
  updateCollectionMemberRole,
  updateCollectionPermissions,
} from "@/server/services/collection.service";

/** GET /api/collections */
export function listCollectionsController() {
  return handle(async () => ok(await listCollections(await requireUserId())));
}

/** POST /api/collections */
export function createCollectionController(request: Request) {
  return handle(async () => {
    const userId = await requireUserId();
    return created(await createCollection(userId, await readJson(request)));
  });
}

/** GET /api/collections/[id] */
export function getCollectionController(_request: Request, id: string) {
  return handle(async () => ok(await getCollectionForUser(await requireUserId(), id)));
}

/** PATCH /api/collections/[id] */
export function updateCollectionController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateCollection(userId, id, await readJson(request)));
  });
}

/** DELETE /api/collections/[id] */
export function deleteCollectionController(_request: Request, id: string) {
  return handle(async () => {
    await deleteCollection(await requireUserId(), id);
    return ok({ deleted: true });
  });
}

/** PATCH /api/collections/[id]/appearance */
export function updateCollectionAppearanceController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateCollectionAppearance(userId, id, await readJson(request)));
  });
}

/** PATCH /api/collections/[id]/permissions */
export function updateCollectionPermissionsController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateCollectionPermissions(userId, id, await readJson(request)));
  });
}

/** POST /api/collections/[id]/archive */
export function archiveCollectionController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await setCollectionArchived(userId, id, await readJson(request)));
  });
}

/** POST /api/collections/[id]/touch */
export function touchCollectionController(_request: Request, id: string) {
  return handle(async () => ok(await touchCollection(await requireUserId(), id)));
}

/** POST /api/collections/[id]/invitations */
export function inviteCollectionController(request: Request, id: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return created(await inviteToCollection(userId, id, await readJson(request)));
  });
}

/** DELETE /api/collections/[id]/invitations/[invitationId] */
export function cancelCollectionInvitationController(
  _request: Request,
  id: string,
  invitationId: string
) {
  return handle(async () => ok(await cancelCollectionInvitation(await requireUserId(), id, invitationId)));
}

/** PATCH /api/collections/[id]/invitations/[invitationId] */
export function respondCollectionInvitationController(
  request: Request,
  id: string,
  invitationId: string
) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await respondToCollectionInvitation(userId, id, invitationId, await readJson(request)));
  });
}

/** PATCH /api/collections/[id]/members/[userId] */
export function updateCollectionMemberController(request: Request, id: string, memberId: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await updateCollectionMemberRole(userId, id, memberId, await readJson(request)));
  });
}

/** DELETE /api/collections/[id]/members/[userId] */
export function removeCollectionMemberController(_request: Request, id: string, memberId: string) {
  return handle(async () => {
    const userId = await requireUserId();
    return ok(await removeCollectionMember(userId, id, memberId));
  });
}
