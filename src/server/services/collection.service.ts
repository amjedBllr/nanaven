import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import {
  defaultCollectionAppearance,
  defaultCollectionPermissions,
  type Collection,
  type CollectionAppearance,
  type CollectionInvitation,
  type CollectionMember,
  type CollectionPermissions,
} from "@/features/collections/model";
import { canEditCollectionFor } from "@/features/collections/permissions";
import { destroyAssetIfUnused, isOwnedUpload } from "./asset.service";
import { connectDb } from "@/server/lib/db";
import { badRequest, conflict, forbidden, notFound } from "@/server/lib/errors";
import type { Doc } from "@/server/lib/serialize";
import {
  optionalBoolean,
  optionalColor,
  optionalEnum,
  optionalObject,
  optionalText,
  readUsername,
  requireText,
} from "@/server/lib/validate";
import { CollectionModel, type CollectionRecord } from "@/server/models/collection.model";
import { ImageModel, type ImageRecord } from "@/server/models/image.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";
import { cloneDefaults, toCollectionDTO } from "./mappers";
import {
  createNotification,
  deleteNotificationsFor,
  displayNameOf,
  resolveInvitationNotification,
} from "./notification.service";

const PRIVACY = ["private", "shared", "public"] as const;
const MEMBER_ROLES = ["editor", "viewer"] as const;
const INVITATION_STATUS = ["accepted", "declined"] as const;

/** Load one collection as the frontend shape. Throws 404 when absent. */
export async function findCollectionDTO(id: string): Promise<Collection> {
  if (!Types.ObjectId.isValid(id)) throw notFound("Collection not found.");
  const doc = await CollectionModel.findById(id).lean<Doc<CollectionRecord>>();
  if (!doc) throw notFound("Collection not found.");
  return toCollectionDTO(doc);
}

/** A collection is visible to its members and when it is public. */
export function canViewCollection(collection: Collection, userId: string): boolean {
  return collection.privacy === "public" || collection.members.some((m) => m.userId === userId);
}

/** Load a collection the user is allowed to see. */
export async function getCollectionForUser(userId: string, id: string): Promise<Collection> {
  const collection = await findCollectionDTO(id);
  if (!canViewCollection(collection, userId)) throw forbidden("You do not have access to this collection.");
  return collection;
}

async function requireEditable(id: string, userId: string): Promise<Collection> {
  const collection = await findCollectionDTO(id);
  if (!canEditCollectionFor(collection, userId)) throw forbidden("You cannot edit this collection.");
  return collection;
}

async function requireOwner(id: string, userId: string): Promise<Collection> {
  const collection = await findCollectionDTO(id);
  if (collection.ownerId !== userId) throw forbidden("Only the owner can do that.");
  return collection;
}

function readInviteUsername(value: unknown): string {
  const text = typeof value === "string" ? value.trim().replace(/^@/, "") : value;
  return readUsername(text);
}

/** Read an optional uploaded-cover public id. Only the acting user's uploads are accepted. */
function readCoverPublicId(value: unknown, userId: string): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;
  if (typeof value === "string" && value && isOwnedUpload(value, userId)) return value;
  throw badRequest("That cover image is not valid.");
}

/* ---------------------------------- read ---------------------------------- */

/** Collections the user owns or collaborates on. */
export async function listCollections(userId: string): Promise<Collection[]> {
  await connectDb();
  const docs = await CollectionModel.find({ "members.userId": userId })
    .sort({ updatedAt: -1 })
    .lean<Doc<CollectionRecord>[]>();
  return docs.map(toCollectionDTO);
}

/* --------------------------------- create --------------------------------- */

export async function createCollection(userId: string, body: Record<string, unknown>): Promise<Collection> {
  await connectDb();
  const name = requireText(body.name, "Collection name", { min: 1, max: 80 });
  const description = optionalText(body.description, "Description", { max: 500 }) ?? "";
  const privacy = optionalEnum(body.privacy, "Privacy", PRIVACY) ?? "private";
  const coverColor = optionalColor(body.coverColor, "Cover color") ?? "#c9a27e";
  const cover =
    body.cover === null ? null : optionalText(body.cover, "Cover image", { max: 2000 }) ?? null;
  const coverPublicId = readCoverPublicId(body.coverPublicId, userId) ?? null;
  const appearanceInput = optionalObject(body.appearance, "Appearance") ?? {};
  const permissionsInput = optionalObject(body.permissions, "Permissions") ?? {};

  const now = new Date().toISOString();
  const record: CollectionRecord = {
    name,
    description,
    cover,
    coverPublicId,
    coverColor,
    ownerId: userId,
    members: [{ userId, role: "owner", joinedAt: now }],
    invitations: [],
    pictureIds: [],
    privacy,
    archived: false,
    createdAt: now,
    updatedAt: now,
    lastAccessedAt: now,
    appearance: { ...cloneDefaults(defaultCollectionAppearance), ...appearanceInput } as CollectionAppearance,
    permissions: { ...defaultCollectionPermissions, ...permissionsInput } as CollectionPermissions,
  };

  const doc = await CollectionModel.create(record);
  return toCollectionDTO(doc.toObject() as Doc<CollectionRecord>);
}

/* --------------------------------- update --------------------------------- */

export async function updateCollection(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<Collection> {
  await connectDb();
  const collection = await requireEditable(id, userId);
  const patch: Partial<CollectionRecord> = { updatedAt: new Date().toISOString() };

  if ("name" in body) patch.name = requireText(body.name, "Collection name", { min: 1, max: 80 });
  if ("description" in body) patch.description = optionalText(body.description, "Description", { max: 500 }) ?? "";
  let nextCoverPublicId = readCoverPublicId(body.coverPublicId, userId);
  if ("cover" in body) {
    patch.cover = body.cover === null ? null : optionalText(body.cover, "Cover image", { max: 2000 }) ?? null;
    if (patch.cover === null && nextCoverPublicId === undefined) nextCoverPublicId = null;
  }
  if (nextCoverPublicId !== undefined) patch.coverPublicId = nextCoverPublicId;
  if ("coverColor" in body) patch.coverColor = optionalColor(body.coverColor, "Cover color") ?? collection.coverColor;
  if ("privacy" in body) patch.privacy = optionalEnum(body.privacy, "Privacy", PRIVACY) ?? collection.privacy;

  const previousCoverPublicId = (collection as Collection & { coverPublicId?: string | null }).coverPublicId ?? null;
  const resolvedCoverPublicId = patch.coverPublicId !== undefined ? patch.coverPublicId : previousCoverPublicId;

  const updated = await CollectionModel.findByIdAndUpdate(id, { $set: patch }, { returnDocument: "after" }).lean<
    Doc<CollectionRecord>
  >();
  if (!updated) throw notFound("Collection not found.");

  if (previousCoverPublicId && previousCoverPublicId !== resolvedCoverPublicId) {
    await destroyAssetIfUnused(previousCoverPublicId);
  }
  return toCollectionDTO(updated);
}

export async function updateCollectionAppearance(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<Collection> {
  await connectDb();
  const collection = await requireEditable(id, userId);
  const patch = optionalObject(body.appearance ?? body, "Appearance");
  if (!patch) throw badRequest("Appearance is required.");
  const appearance = { ...collection.appearance, ...patch } as CollectionAppearance & {
    backgroundImagePublicId?: string | null;
  };
  const previousBackgroundId = (collection.appearance as CollectionAppearance & {
    backgroundImagePublicId?: string | null;
  }).backgroundImagePublicId ?? null;

  if ("backgroundImagePublicId" in patch) {
    const value = patch.backgroundImagePublicId;
    if (value === null) appearance.backgroundImagePublicId = null;
    else if (typeof value === "string" && value && isOwnedUpload(value, userId)) {
      appearance.backgroundImagePublicId = value;
    } else if (value !== undefined) {
      throw badRequest("That background image is not valid.");
    }
  } else if ("backgroundImage" in patch && (patch.backgroundImage === null || patch.backgroundImage === "")) {
    appearance.backgroundImagePublicId = null;
  }

  const updated = await CollectionModel.findByIdAndUpdate(
    id,
    { $set: { appearance, updatedAt: new Date().toISOString() } },
    { returnDocument: "after" }
  ).lean<Doc<CollectionRecord>>();
  if (!updated) throw notFound("Collection not found.");

  const nextBackgroundId = appearance.backgroundImagePublicId ?? null;
  if (previousBackgroundId && previousBackgroundId !== nextBackgroundId) {
    await destroyAssetIfUnused(previousBackgroundId);
  }
  return toCollectionDTO(updated);
}

export async function updateCollectionPermissions(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<Collection> {
  await connectDb();
  const collection = await requireOwner(id, userId);
  const patch = optionalObject(body.permissions ?? body, "Permissions");
  if (!patch) throw badRequest("Permissions are required.");
  const permissions = { ...collection.permissions, ...patch } as CollectionPermissions;
  const updated = await CollectionModel.findByIdAndUpdate(id, { $set: { permissions } }, { returnDocument: "after" }).lean<
    Doc<CollectionRecord>
  >();
  if (!updated) throw notFound("Collection not found.");
  return toCollectionDTO(updated);
}

export async function setCollectionArchived(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<Collection> {
  await connectDb();
  await requireEditable(id, userId);
  const archived = optionalBoolean(body.archived, "Archived");
  if (archived === undefined) throw badRequest("Archived is required.");
  const updated = await CollectionModel.findByIdAndUpdate(
    id,
    { $set: { archived, updatedAt: new Date().toISOString() } },
    { returnDocument: "after" }
  ).lean<Doc<CollectionRecord>>();
  if (!updated) throw notFound("Collection not found.");
  return toCollectionDTO(updated);
}

/** Record that the user opened the collection. Does not change updatedAt. */
export async function touchCollection(userId: string, id: string): Promise<{ lastAccessedAt: string }> {
  await connectDb();
  const collection = await getCollectionForUser(userId, id);
  if (!collection.members.some((m) => m.userId === userId)) {
    throw forbidden("Only members can open this collection.");
  }
  const lastAccessedAt = new Date().toISOString();
  await CollectionModel.updateOne({ _id: id }, { $set: { lastAccessedAt } });
  return { lastAccessedAt };
}

/* --------------------------------- delete --------------------------------- */

/**
 * Delete a collection, its images, its cover and its background image.
 * Primary Cloudinary assets are deleted after the database cleanup.
 * Backup copies stay untouched.
 */
export async function deleteCollection(userId: string, id: string): Promise<void> {
  await connectDb();
  const collection = await requireOwner(id, userId);
  const images = await ImageModel.find({ collectionId: id }).lean<Doc<ImageRecord>[]>();
  const appearance = collection.appearance as CollectionAppearance & { backgroundImagePublicId?: string | null };
  const assets = new Set<string>();
  for (const image of images) assets.add(image.publicId);
  const coverPublicId = (collection as Collection & { coverPublicId?: string | null }).coverPublicId ?? null;
  if (coverPublicId) assets.add(coverPublicId);
  if (appearance.backgroundImagePublicId) assets.add(appearance.backgroundImagePublicId);

  await ImageModel.deleteMany({ collectionId: id });
  await CollectionModel.deleteOne({ _id: id });
  await deleteNotificationsFor("collectionId", id);

  for (const publicId of assets) await destroyAssetIfUnused(publicId);
}

/* ------------------------ invitations and members ------------------------ */

export async function inviteToCollection(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<Collection> {
  await connectDb();
  const collection = await requireOwner(id, userId);
  const username = readInviteUsername(body.username);

  const target = await UserModel.findOne({ username }).lean<Doc<UserRecord>>();
  if (!target) throw notFound(`No user found with the username “${username}”.`);
  const targetId = String(target._id);
  if (collection.members.some((m) => m.userId === targetId)) {
    throw conflict("That user is already a collaborator.");
  }
  if (collection.invitations.some((i) => i.userId === targetId && i.status === "pending")) {
    throw conflict("An invitation to that user is already pending.");
  }

  const now = new Date().toISOString();
  const invitation: CollectionInvitation = {
    id: `inv_${randomUUID()}`,
    userId: targetId,
    status: "pending",
    invitedAt: now,
    invitedBy: userId,
  };
  const updated = await CollectionModel.findByIdAndUpdate(
    id,
    { $push: { invitations: invitation }, $set: { updatedAt: now } },
    { returnDocument: "after" }
  ).lean<Doc<CollectionRecord>>();
  if (!updated) throw notFound("Collection not found.");

  const actorName = await displayNameOf(userId);
  await createNotification({
    recipientId: targetId,
    type: "collection_invitation",
    title: `${actorName} invited you to a collection`,
    body: `Join “${updated.name}” as a collaborator. You can accept or decline below.`,
    actorId: userId,
    collectionId: id,
    invitationId: invitation.id,
    invitationStatus: "pending",
    entityName: updated.name,
    link: `/collections/${id}`,
  });
  return toCollectionDTO(updated);
}

export async function cancelCollectionInvitation(
  userId: string,
  id: string,
  invitationId: string
): Promise<Collection> {
  await connectDb();
  await requireOwner(id, userId);
  const updated = await CollectionModel.findByIdAndUpdate(
    id,
    { $pull: { invitations: { id: invitationId } } },
    { returnDocument: "after" }
  ).lean<Doc<CollectionRecord>>();
  if (!updated) throw notFound("Collection not found.");
  await resolveInvitationNotification(invitationId, "withdrawn");
  return toCollectionDTO(updated);
}

/** Accept or decline an invitation. Accepting adds the user as an editor. */
export async function respondToCollectionInvitation(
  userId: string,
  id: string,
  invitationId: string,
  body: Record<string, unknown>
): Promise<Collection> {
  await connectDb();
  const collection = await findCollectionDTO(id);
  const invitation = collection.invitations.find((i) => i.id === invitationId);
  if (!invitation || invitation.userId !== userId) throw notFound("Invitation not found.");

  const status = optionalEnum(body.status, "Status", INVITATION_STATUS);
  if (!status) throw badRequest("Status must be accepted or declined.");

  const now = new Date().toISOString();
  const invitations = collection.invitations.map((i) => (i.id === invitationId ? { ...i, status } : i));
  let members: CollectionMember[] = collection.members;
  if (status === "accepted" && !collection.members.some((m) => m.userId === userId)) {
    members = [...members, { userId, role: "editor", joinedAt: now }];
  }

  const updated = await CollectionModel.findByIdAndUpdate(
    id,
    { $set: { invitations, members, updatedAt: now } },
    { returnDocument: "after" }
  ).lean<Doc<CollectionRecord>>();
  if (!updated) throw notFound("Collection not found.");

  await resolveInvitationNotification(invitationId, status);
  if (invitation.invitedBy) {
    const actorName = await displayNameOf(userId);
    await createNotification({
      recipientId: invitation.invitedBy,
      type: status === "accepted" ? "invitation_accepted" : "invitation_declined",
      title: status === "accepted" ? "Invitation accepted" : "Invitation declined",
      body:
        status === "accepted"
          ? `${actorName} joined “${collection.name}” as a collaborator.`
          : `${actorName} declined your invitation to “${collection.name}”.`,
      actorId: userId,
      collectionId: id,
      entityName: collection.name,
      link: status === "accepted" ? `/collections/${id}` : null,
    });
  }
  return toCollectionDTO(updated);
}

export async function updateCollectionMemberRole(
  userId: string,
  id: string,
  memberUserId: string,
  body: Record<string, unknown>
): Promise<Collection> {
  await connectDb();
  const collection = await requireOwner(id, userId);
  if (memberUserId === collection.ownerId) throw badRequest("The owner's role cannot be changed.");
  const member = collection.members.find((m) => m.userId === memberUserId);
  if (!member) throw notFound("That user is not a collaborator.");
  const role = optionalEnum(body.role, "Role", MEMBER_ROLES);
  if (!role) throw badRequest("Role must be editor or viewer.");

  const members = collection.members.map((m) => (m.userId === memberUserId ? { ...m, role } : m));
  const updated = await CollectionModel.findByIdAndUpdate(id, { $set: { members } }, { returnDocument: "after" }).lean<
    Doc<CollectionRecord>
  >();
  if (!updated) throw notFound("Collection not found.");
  const actorName = await displayNameOf(userId);
  await createNotification({
    recipientId: memberUserId,
    type: "role_changed",
    title: "Your role changed",
    body: `${actorName} made you ${role === "editor" ? "an editor" : "a viewer"} in “${collection.name}”.`,
    actorId: userId,
    collectionId: id,
    entityName: collection.name,
    role,
    link: `/collections/${id}`,
  });
  return toCollectionDTO(updated);
}

export async function removeCollectionMember(
  userId: string,
  id: string,
  memberUserId: string
): Promise<Collection> {
  await connectDb();
  const collection = await requireOwner(id, userId);
  if (memberUserId === collection.ownerId) throw badRequest("The owner cannot be removed.");
  const updated = await CollectionModel.findByIdAndUpdate(
    id,
    { $pull: { members: { userId: memberUserId } }, $set: { updatedAt: new Date().toISOString() } },
    { returnDocument: "after" }
  ).lean<Doc<CollectionRecord>>();
  if (!updated) throw notFound("Collection not found.");
  const actorName = await displayNameOf(userId);
  await createNotification({
    recipientId: memberUserId,
    type: "member_removed",
    title: "You were removed from a collection",
    body: `${actorName} removed you from “${collection.name}”.`,
    actorId: userId,
    collectionId: id,
    entityName: collection.name,
  });
  return toCollectionDTO(updated);
}
