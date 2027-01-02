import type { User as UserDTO } from "@/features/profile/model";
import { connectDb } from "@/server/lib/db";
import { cloudFolders } from "@/server/lib/cloudinary";
import { conflict, forbidden, notFound } from "@/server/lib/errors";
import { hashPassword } from "@/server/lib/password";
import type { Doc } from "@/server/lib/serialize";
import { readPassword, readUsername } from "@/server/lib/validate";
import { CanvasModel } from "@/server/models/canvas.model";
import { CollectionModel } from "@/server/models/collection.model";
import { ImageModel, type ImageRecord } from "@/server/models/image.model";
import { ProfileModel, type ProfileRecord } from "@/server/models/profile.model";
import { SpaceModel } from "@/server/models/space.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";
import { deleteAccessEventsForUser } from "./access.service";
import { destroyAssetIfUnused } from "./asset.service";
import { toUserDTO } from "./mappers";
import { deleteNotificationsForUser } from "./notification.service";

/**
 * Exact collaborator search. The input is normalized (trim, optional leading @,
 * lowercase) and must match the full username. Partial or wildcard matches are
 * not returned, so the search stays private and predictable.
 */
export async function listUsers(search?: string): Promise<UserDTO[]> {
  await connectDb();
  if (!search) return [];
  const query = search.trim().replace(/^@/, "").toLowerCase();
  if (!/^[a-z0-9_.]{3,24}$/.test(query)) return [];
  const user = await UserModel.findOne({ username: query }).lean<Doc<UserRecord>>();
  if (!user) return [];
  const profile = await ProfileModel.findOne({ userId: String(user._id) }).lean<ProfileRecord>();
  return [toUserDTO(user, profile)];
}

export async function getUserById(id: string): Promise<UserDTO> {
  await connectDb();
  const user = await UserModel.findById(id).lean<Doc<UserRecord>>();
  if (!user) throw notFound("User not found.");
  const profile = await ProfileModel.findOne({ userId: id }).lean<ProfileRecord>();
  return toUserDTO(user, profile);
}

/** Change username or password. A user may only change their own credentials. */
export async function updateCredentials(
  actorId: string,
  targetId: string,
  body: Record<string, unknown>
): Promise<UserDTO> {
  await connectDb();
  if (actorId !== targetId) throw forbidden("You can only change your own account.");
  const user = await UserModel.findById(targetId).lean<Doc<UserRecord>>();
  if (!user) throw notFound("User not found.");

  const patch: Partial<UserRecord> = { updatedAt: new Date().toISOString() };
  if (body.username !== undefined) {
    const username = readUsername(body.username);
    if (username !== user.username) {
      const taken = await UserModel.exists({ username, _id: { $ne: targetId } });
      if (taken) throw conflict("That username is already taken.");
      patch.username = username;
    }
  }
  if (body.password !== undefined) {
    patch.passwordHash = await hashPassword(readPassword(body.password));
  }

  const updated = await UserModel.findByIdAndUpdate(targetId, { $set: patch }, { returnDocument: "after" }).lean<Doc<UserRecord>>();
  if (!updated) throw notFound("User not found.");
  const profile = await ProfileModel.findOne({ userId: targetId }).lean<ProfileRecord>();
  return toUserDTO(updated, profile);
}

/**
 * Permanently delete the account and all data it owns.
 * - Collections and canvases owned by the user are removed with their pictures.
 * - Pictures the user uploaded into other people's collections are removed.
 * - Primary Cloudinary assets are deleted; backup copies are never touched.
 * - Membership and invitation references in shared spaces are removed.
 * - Profile, space theme, notifications, access records and credentials are removed.
 */
export async function deleteAccount(actorId: string, targetId: string): Promise<void> {
  await connectDb();
  if (actorId !== targetId) throw forbidden("You can only delete your own account.");
  const user = await UserModel.findById(targetId).lean<Doc<UserRecord>>();
  if (!user) throw notFound("User not found.");

  /** Primary asset ids to remove from Cloudinary after the database cleanup. */
  const assetIds = new Set<string>();
  const addAsset = (publicId: string | null | undefined) => {
    if (publicId) assetIds.add(publicId);
  };

  // 1. Owned collections and their pictures.
  const ownedCollections = await CollectionModel.find({ ownerId: targetId }).lean<Doc<Record<string, unknown>>[]>();
  const collectionIds = ownedCollections.map((c) => String(c._id));
  for (const collection of ownedCollections) {
    addAsset(typeof collection.coverPublicId === "string" ? collection.coverPublicId : null);
    const appearance = collection.appearance as { backgroundImagePublicId?: string | null } | undefined;
    addAsset(appearance?.backgroundImagePublicId ?? null);
  }
  if (collectionIds.length) {
    const images = await ImageModel.find({ collectionId: { $in: collectionIds } }).lean<Doc<ImageRecord>[]>();
    for (const image of images) addAsset(image.publicId);
    await ImageModel.deleteMany({ collectionId: { $in: collectionIds } });
    await CollectionModel.deleteMany({ ownerId: targetId });
  }

  // 2. Pictures this user uploaded to collections owned by other people.
  const contributed = await ImageModel.find({ uploaderId: targetId }).lean<Doc<ImageRecord>[]>();
  if (contributed.length) {
    const contributedIds = contributed.map((image) => String(image._id));
    for (const image of contributed) addAsset(image.publicId);
    await ImageModel.deleteMany({ _id: { $in: contributedIds } });
    await CollectionModel.updateMany(
      { pictureIds: { $in: contributedIds } },
      { $pull: { pictureIds: { $in: contributedIds } } }
    );
  }

  // 3. Shared spaces owned by other people: remove references to this user.
  await CollectionModel.updateMany(
    { "members.userId": targetId },
    { $pull: { members: { userId: targetId }, invitations: { userId: targetId } } }
  );
  await CollectionModel.updateMany(
    { "invitations.invitedBy": targetId },
    { $pull: { invitations: { invitedBy: targetId } } }
  );
  await CanvasModel.updateMany(
    { "members.userId": targetId },
    { $pull: { members: { userId: targetId }, invitations: { userId: targetId } } }
  );
  await CanvasModel.updateMany(
    { "invitations.invitedBy": targetId },
    { $pull: { invitations: { invitedBy: targetId } } }
  );

  // 4. Owned canvases.
  const ownedCanvases = await CanvasModel.find({ ownerId: targetId }).lean<Doc<Record<string, unknown>>[]>();
  for (const canvas of ownedCanvases) {
    addAsset(typeof canvas.backgroundImagePublicId === "string" ? canvas.backgroundImagePublicId : null);
  }
  await CanvasModel.deleteMany({ ownerId: targetId });

  // 5. Profile, space, notifications, access history and credentials.
  const profile = await ProfileModel.findOne({ userId: targetId }).lean<ProfileRecord>();
  if (profile) {
    addAsset(profile.avatarPublicId);
    addAsset(profile.coverPublicId);
  }
  await ProfileModel.deleteOne({ userId: targetId });
  await SpaceModel.deleteOne({ userId: targetId });
  await deleteNotificationsForUser(targetId);
  await deleteAccessEventsForUser(targetId);
  await UserModel.deleteOne({ _id: targetId });

  // 6. Remove primary Cloudinary assets. Backup copies are skipped by the helper.
  for (const publicId of assetIds) {
    if (publicId.startsWith(`${cloudFolders.backupImages}/`)) continue;
    await destroyAssetIfUnused(publicId);
  }
}
