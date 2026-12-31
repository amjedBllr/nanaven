import type { User as UserDTO } from "@/features/profile/model";
import { connectDb } from "@/server/lib/db";
import { destroyImage } from "@/server/lib/cloudinary";
import { conflict, forbidden, notFound } from "@/server/lib/errors";
import { hashPassword } from "@/server/lib/password";
import type { Doc } from "@/server/lib/serialize";
import { escapeRegex, readPassword, readUsername } from "@/server/lib/validate";
import { CanvasModel } from "@/server/models/canvas.model";
import { CollectionModel } from "@/server/models/collection.model";
import { ImageModel, type ImageRecord } from "@/server/models/image.model";
import { ProfileModel, type ProfileRecord } from "@/server/models/profile.model";
import { SpaceModel } from "@/server/models/space.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";
import { toUserDTO } from "./mappers";
import { deleteNotificationsForUser } from "./notification.service";

/** List users for collaborator search. Search matches the username. */
export async function listUsers(search?: string): Promise<UserDTO[]> {
  await connectDb();
  const query = search && search.trim() ? { username: new RegExp(escapeRegex(search.trim().replace(/^@/, "")), "i") } : {};
  const users = await UserModel.find(query).sort({ username: 1 }).limit(50).lean<Doc<UserRecord>[]>();
  if (!users.length) return [];
  const profiles = await ProfileModel.find({ userId: { $in: users.map((u) => String(u._id)) } }).lean<ProfileRecord[]>();
  const byUserId = new Map(profiles.map((p) => [p.userId, p]));
  return users.map((u) => toUserDTO(u, byUserId.get(String(u._id)) ?? null));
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
 * Delete the account and the data it owns. Primary Cloudinary images are
 * deleted; the backup copies are never touched.
 */
export async function deleteAccount(actorId: string, targetId: string): Promise<void> {
  await connectDb();
  if (actorId !== targetId) throw forbidden("You can only delete your own account.");
  const user = await UserModel.findById(targetId).lean<Doc<UserRecord>>();
  if (!user) throw notFound("User not found.");

  const ownedCollections = await CollectionModel.find({ ownerId: targetId }).lean<{ _id: unknown }[]>();
  const collectionIds = ownedCollections.map((c) => String(c._id));
  if (collectionIds.length) {
    const images = await ImageModel.find({ collectionId: { $in: collectionIds } }).lean<Doc<ImageRecord>[]>();
    await Promise.all(images.map((image) => destroyImage(image.publicId)));
    await ImageModel.deleteMany({ collectionId: { $in: collectionIds } });
    await CollectionModel.deleteMany({ ownerId: targetId });
  }

  // Remove the user from collections and canvases owned by other people.
  await CollectionModel.updateMany(
    { "members.userId": targetId },
    { $pull: { members: { userId: targetId }, invitations: { userId: targetId } } }
  );
  await CanvasModel.updateMany(
    { "members.userId": targetId },
    { $pull: { members: { userId: targetId }, invitations: { userId: targetId } } }
  );
  await CanvasModel.deleteMany({ ownerId: targetId });

  const profile = await ProfileModel.findOne({ userId: targetId }).lean<ProfileRecord>();
  if (profile?.avatarPublicId) await destroyImage(profile.avatarPublicId);

  await ProfileModel.deleteOne({ userId: targetId });
  await SpaceModel.deleteOne({ userId: targetId });
  await deleteNotificationsForUser(targetId);
  await UserModel.deleteOne({ _id: targetId });
}
