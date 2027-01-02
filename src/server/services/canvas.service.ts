import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import {
  defaultCanvasBackground,
  defaultCanvasPermissions,
  defaultCanvasSize,
  type CanvasElement,
  type CanvasInvitation,
  type CanvasMember,
  type CanvasPermissions,
  type CanvasProject,
} from "@/features/canvas/model";
import { canEditCanvasFor, canInviteCanvasFor } from "@/features/canvas/selectors";
import { publishCanvasUpdate } from "@/server/lib/canvas-events";
import { connectDb } from "@/server/lib/db";
import { badRequest, conflict, forbidden, notFound } from "@/server/lib/errors";
import type { Doc } from "@/server/lib/serialize";
import {
  optionalBoolean,
  optionalEnum,
  optionalNumber,
  optionalObject,
  optionalText,
  readUsername,
  requireText,
} from "@/server/lib/validate";
import { CanvasModel, type CanvasRecord } from "@/server/models/canvas.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";
import { destroyAssetIfUnused, isOwnedUpload } from "./asset.service";
import { cloneDefaults, toCanvasDTO } from "./mappers";
import {
  createNotification,
  deleteNotificationsFor,
  displayNameOf,
  resolveInvitationNotification,
} from "./notification.service";

const PRIVACY = ["private", "shared", "public"] as const;
const MEMBER_ROLES = ["editor", "viewer"] as const;
const INVITATION_STATUS = ["accepted", "declined"] as const;

async function findCanvasDTO(id: string): Promise<CanvasProject> {
  if (!Types.ObjectId.isValid(id)) throw notFound("Canvas not found.");
  const doc = await CanvasModel.findById(id).lean<Doc<CanvasRecord>>();
  if (!doc) throw notFound("Canvas not found.");
  return toCanvasDTO(doc);
}

function canViewCanvas(canvas: CanvasProject, userId: string): boolean {
  return canvas.privacy === "public" || canvas.members.some((m) => m.userId === userId);
}

async function requireCanvasAccess(id: string, userId: string): Promise<CanvasProject> {
  const canvas = await findCanvasDTO(id);
  if (!canViewCanvas(canvas, userId)) throw forbidden("You do not have access to this canvas.");
  return canvas;
}

async function requireCanvasEdit(id: string, userId: string): Promise<CanvasProject> {
  const canvas = await findCanvasDTO(id);
  if (!canEditCanvasFor(canvas, userId)) throw forbidden("You cannot edit this canvas.");
  return canvas;
}

async function requireCanvasOwner(id: string, userId: string): Promise<CanvasProject> {
  const canvas = await findCanvasDTO(id);
  if (canvas.ownerId !== userId) throw forbidden("Only the owner can do that.");
  return canvas;
}

function readInviteUsername(value: unknown): string {
  const text = typeof value === "string" ? value.trim().replace(/^@/, "") : value;
  return readUsername(text);
}

/* ---------------------------------- read ---------------------------------- */

export async function listCanvases(userId: string): Promise<CanvasProject[]> {
  await connectDb();
  const docs = await CanvasModel.find({ "members.userId": userId }).sort({ updatedAt: -1 }).lean<
    Doc<CanvasRecord>[]
  >();
  return docs.map(toCanvasDTO);
}

export async function getCanvasForUser(userId: string, id: string): Promise<CanvasProject> {
  await connectDb();
  return requireCanvasAccess(id, userId);
}

/* --------------------------------- create --------------------------------- */

export async function createCanvas(userId: string, body: Record<string, unknown>): Promise<CanvasProject> {
  await connectDb();
  const name = requireText(body.name, "Canvas name", { min: 1, max: 80 });
  const width = optionalNumber(body.width, "Width", 32, 20000) ?? defaultCanvasSize.width;
  const height = optionalNumber(body.height, "Height", 32, 20000) ?? defaultCanvasSize.height;
  const background = optionalText(body.background, "Background", { max: 100 }) || defaultCanvasBackground;
  const backgroundImage =
    body.backgroundImage === null || body.backgroundImage === undefined
      ? null
      : optionalText(body.backgroundImage, "Background image", { max: 2_000_000 }) ?? null;
  const backgroundImagePublicId =
    typeof body.backgroundImagePublicId === "string" && isOwnedUpload(body.backgroundImagePublicId, userId)
      ? body.backgroundImagePublicId
      : null;
  const privacy = optionalEnum(body.privacy, "Privacy", PRIVACY) ?? "private";
  const permissionsInput = optionalObject(body.permissions, "Permissions") ?? {};
  const now = new Date().toISOString();

  const record: CanvasRecord = {
    name,
    width,
    height,
    background,
    backgroundImage,
    backgroundImagePublicId,
    elements: [],
    ownerId: userId,
    createdAt: now,
    updatedAt: now,
    thumbnail: null,
    members: [{ userId, role: "owner", joinedAt: now }],
    invitations: [],
    privacy,
    permissions: { ...defaultCanvasPermissions, ...permissionsInput } as CanvasPermissions,
  };

  const doc = await CanvasModel.create(record);
  return toCanvasDTO(doc.toObject() as Doc<CanvasRecord>);
}

/* --------------------------------- update --------------------------------- */

export async function updateCanvas(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<CanvasProject> {
  await connectDb();
  const canvas = await requireCanvasEdit(id, userId);
  const patch: Partial<CanvasRecord> = {};

  if ("name" in body) patch.name = requireText(body.name, "Canvas name", { min: 1, max: 80 });
  if ("width" in body) patch.width = optionalNumber(body.width, "Width", 32, 20000) ?? canvas.width;
  if ("height" in body) patch.height = optionalNumber(body.height, "Height", 32, 20000) ?? canvas.height;
  if ("background" in body) patch.background = optionalText(body.background, "Background", { max: 100 }) || canvas.background;
  const previousBackgroundId = (canvas as CanvasProject & { backgroundImagePublicId?: string | null }).backgroundImagePublicId ?? null;
  let nextBackgroundPublicId: string | null | undefined;
  if ("backgroundImagePublicId" in body) {
    const value = body.backgroundImagePublicId;
    if (value === null) nextBackgroundPublicId = null;
    else if (typeof value === "string" && value) {
      if (!isOwnedUpload(value, userId)) throw badRequest("That background image is not valid.");
      nextBackgroundPublicId = value;
    } else if (value !== undefined) {
      throw badRequest("That background image is not valid.");
    }
  }
  if ("backgroundImage" in body) {
    patch.backgroundImage =
      body.backgroundImage === null
        ? null
        : optionalText(body.backgroundImage, "Background image", { max: 2_000_000 }) ?? null;
    if (!patch.backgroundImage && nextBackgroundPublicId === undefined) nextBackgroundPublicId = null;
  }
  if (nextBackgroundPublicId !== undefined) {
    (patch as Partial<CanvasRecord> & { backgroundImagePublicId?: string | null }).backgroundImagePublicId =
      nextBackgroundPublicId;
  }
  if ("elements" in body) {
    if (!Array.isArray(body.elements)) throw badRequest("Elements must be a list.");
    patch.elements = body.elements as CanvasElement[];
  }
  if ("thumbnail" in body) {
    patch.thumbnail =
      body.thumbnail === null ? null : optionalText(body.thumbnail, "Thumbnail", { max: 2_000_000 }) ?? null;
  }
  if ("privacy" in body) patch.privacy = optionalEnum(body.privacy, "Privacy", PRIVACY) ?? canvas.privacy;

  const touch = optionalBoolean(body.touch, "Touch");
  patch.updatedAt = touch === false ? canvas.updatedAt : new Date().toISOString();

  const updated = await CanvasModel.findByIdAndUpdate(id, { $set: patch }, { returnDocument: "after" }).lean<
    Doc<CanvasRecord>
  >();
  if (!updated) throw notFound("Canvas not found.");

  const dto = toCanvasDTO(updated);
  const resolvedBackgroundId =
    nextBackgroundPublicId !== undefined ? nextBackgroundPublicId : dto.backgroundImagePublicId ?? null;
  if (previousBackgroundId && previousBackgroundId !== resolvedBackgroundId) {
    await destroyAssetIfUnused(previousBackgroundId);
  }

  // Tell every open editor about the saved change right away.
  publishCanvasUpdate({
    type: "canvas",
    canvasId: id,
    actorId: userId,
    updatedAt: dto.updatedAt,
    name: dto.name,
    width: dto.width,
    height: dto.height,
    background: dto.background,
    backgroundImage: dto.backgroundImage,
    elements: dto.elements,
  });
  return dto;
}

export async function updateCanvasPermissions(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<CanvasProject> {
  await connectDb();
  const canvas = await requireCanvasOwner(id, userId);
  const patch = optionalObject(body.permissions ?? body, "Permissions");
  if (!patch) throw badRequest("Permissions are required.");
  const permissions = { ...canvas.permissions, ...patch } as CanvasPermissions;
  const updated = await CanvasModel.findByIdAndUpdate(id, { $set: { permissions } }, { returnDocument: "after" }).lean<
    Doc<CanvasRecord>
  >();
  if (!updated) throw notFound("Canvas not found.");
  return toCanvasDTO(updated);
}

/* ------------------------- duplicate and delete ------------------------- */

/** Copy a canvas into a new private project owned by the current user. */
export async function duplicateCanvas(userId: string, id: string): Promise<CanvasProject> {
  await connectDb();
  const source = await requireCanvasAccess(id, userId);
  const now = new Date().toISOString();
  const copy: CanvasRecord = {
    name: `${source.name} copy`,
    width: source.width,
    height: source.height,
    background: source.background,
    backgroundImage: source.backgroundImage,
    elements: (source.elements ?? []).map((element) => ({ ...element, id: `e_${randomUUID()}` })) as CanvasElement[],
    ownerId: userId,
    createdAt: now,
    updatedAt: now,
    thumbnail: source.thumbnail,
    members: [{ userId, role: "owner", joinedAt: now }],
    invitations: [],
    privacy: "private",
    permissions: cloneDefaults(defaultCanvasPermissions),
  };
  const doc = await CanvasModel.create(copy);
  return toCanvasDTO(doc.toObject() as Doc<CanvasRecord>);
}

export async function deleteCanvas(userId: string, id: string): Promise<void> {
  await connectDb();
  const canvas = await requireCanvasOwner(id, userId);
  const backgroundId = (canvas as CanvasProject & { backgroundImagePublicId?: string | null }).backgroundImagePublicId ?? null;
  await CanvasModel.deleteOne({ _id: id });
  await deleteNotificationsFor("canvasId", id);
  if (backgroundId) await destroyAssetIfUnused(backgroundId);
}

/* ------------------------ invitations and members ------------------------ */

export async function inviteToCanvas(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<CanvasProject> {
  await connectDb();
  const canvas = await findCanvasDTO(id);
  if (!canInviteCanvasFor(canvas, userId)) throw forbidden("You cannot invite people to this canvas.");
  const username = readInviteUsername(body.username);

  const target = await UserModel.findOne({ username }).lean<Doc<UserRecord>>();
  if (!target) throw notFound(`No user found with the username “${username}”.`);
  const targetId = String(target._id);
  if (targetId === userId) throw badRequest("You are already the owner of this canvas.");
  if (canvas.members.some((m) => m.userId === targetId)) {
    throw conflict("That user is already a collaborator.");
  }
  if (canvas.invitations.some((i) => i.userId === targetId && i.status === "pending")) {
    throw conflict("An invitation to that user is already pending.");
  }

  const now = new Date().toISOString();
  const invitation: CanvasInvitation = {
    id: `inv_${randomUUID()}`,
    userId: targetId,
    status: "pending",
    invitedAt: now,
    invitedBy: userId,
  };
  const updated = await CanvasModel.findByIdAndUpdate(
    id,
    { $push: { invitations: invitation }, $set: { updatedAt: now } },
    { returnDocument: "after" }
  ).lean<Doc<CanvasRecord>>();
  if (!updated) throw notFound("Canvas not found.");

  const actorName = await displayNameOf(userId);
  await createNotification({
    recipientId: targetId,
    type: "canvas_invitation",
    title: `${actorName} invited you to a canvas`,
    body: `Join “${updated.name}” as a collaborator. You can accept or decline below.`,
    actorId: userId,
    canvasId: id,
    invitationId: invitation.id,
    invitationStatus: "pending",
    entityName: updated.name,
    link: `/canvas/${id}`,
  });
  return toCanvasDTO(updated);
}

export async function cancelCanvasInvitation(
  userId: string,
  id: string,
  invitationId: string
): Promise<CanvasProject> {
  await connectDb();
  const canvas = await findCanvasDTO(id);
  if (!canInviteCanvasFor(canvas, userId)) throw forbidden("You cannot manage invitations for this canvas.");
  const updated = await CanvasModel.findByIdAndUpdate(
    id,
    { $pull: { invitations: { id: invitationId } } },
    { returnDocument: "after" }
  ).lean<Doc<CanvasRecord>>();
  if (!updated) throw notFound("Canvas not found.");
  await resolveInvitationNotification(invitationId, "withdrawn");
  return toCanvasDTO(updated);
}

/** Accept or decline a canvas invitation. Accepting adds the user as an editor. */
export async function respondToCanvasInvitation(
  userId: string,
  id: string,
  invitationId: string,
  body: Record<string, unknown>
): Promise<CanvasProject> {
  await connectDb();
  const canvas = await findCanvasDTO(id);
  const invitation = canvas.invitations.find((i) => i.id === invitationId);
  if (!invitation || invitation.userId !== userId) throw notFound("Invitation not found.");

  const status = optionalEnum(body.status, "Status", INVITATION_STATUS);
  if (!status) throw badRequest("Status must be accepted or declined.");

  const now = new Date().toISOString();
  const invitations = canvas.invitations.map((i) => (i.id === invitationId ? { ...i, status } : i));
  let members: CanvasMember[] = canvas.members;
  if (status === "accepted" && !canvas.members.some((m) => m.userId === userId)) {
    members = [...members, { userId, role: "editor", joinedAt: now }];
  }

  const updated = await CanvasModel.findByIdAndUpdate(
    id,
    { $set: { invitations, members, updatedAt: now } },
    { returnDocument: "after" }
  ).lean<Doc<CanvasRecord>>();
  if (!updated) throw notFound("Canvas not found.");

  await resolveInvitationNotification(invitationId, status);
  if (invitation.invitedBy) {
    const actorName = await displayNameOf(userId);
    await createNotification({
      recipientId: invitation.invitedBy,
      type: status === "accepted" ? "invitation_accepted" : "invitation_declined",
      title: status === "accepted" ? "Canvas invitation accepted" : "Canvas invitation declined",
      body:
        status === "accepted"
          ? `${actorName} joined “${canvas.name}” as a collaborator.`
          : `${actorName} declined your invitation to “${canvas.name}”.`,
      actorId: userId,
      canvasId: id,
      entityName: canvas.name,
      link: status === "accepted" ? `/canvas/${id}` : null,
    });
  }
  return toCanvasDTO(updated);
}

export async function updateCanvasMemberRole(
  userId: string,
  id: string,
  memberUserId: string,
  body: Record<string, unknown>
): Promise<CanvasProject> {
  await connectDb();
  const canvas = await requireCanvasOwner(id, userId);
  if (memberUserId === canvas.ownerId) throw badRequest("The owner's role cannot be changed.");
  if (!canvas.members.some((m) => m.userId === memberUserId)) {
    throw notFound("That user is not a collaborator.");
  }
  const role = optionalEnum(body.role, "Role", MEMBER_ROLES);
  if (!role) throw badRequest("Role must be editor or viewer.");

  const members = canvas.members.map((m) => (m.userId === memberUserId ? { ...m, role } : m));
  const updated = await CanvasModel.findByIdAndUpdate(id, { $set: { members } }, { returnDocument: "after" }).lean<
    Doc<CanvasRecord>
  >();
  if (!updated) throw notFound("Canvas not found.");
  const actorName = await displayNameOf(userId);
  await createNotification({
    recipientId: memberUserId,
    type: "role_changed",
    title: "Your role changed",
    body: `${actorName} made you ${role === "editor" ? "an editor" : "a viewer"} in “${canvas.name}”.`,
    actorId: userId,
    canvasId: id,
    entityName: canvas.name,
    role,
    link: `/canvas/${id}`,
  });
  return toCanvasDTO(updated);
}

export async function removeCanvasMember(
  userId: string,
  id: string,
  memberUserId: string
): Promise<CanvasProject> {
  await connectDb();
  const canvas = await requireCanvasOwner(id, userId);
  if (memberUserId === canvas.ownerId) throw badRequest("The owner cannot be removed.");
  const updated = await CanvasModel.findByIdAndUpdate(
    id,
    { $pull: { members: { userId: memberUserId } }, $set: { updatedAt: new Date().toISOString() } },
    { returnDocument: "after" }
  ).lean<Doc<CanvasRecord>>();
  if (!updated) throw notFound("Canvas not found.");
  const actorName = await displayNameOf(userId);
  await createNotification({
    recipientId: memberUserId,
    type: "member_removed",
    title: "You were removed from a canvas",
    body: `${actorName} removed you from “${canvas.name}”.`,
    actorId: userId,
    canvasId: id,
    entityName: canvas.name,
  });
  return toCanvasDTO(updated);
}
