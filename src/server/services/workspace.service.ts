import { Types } from "mongoose";
import type { SpaceTheme } from "@/features/appearance/model";
import type { CanvasProject } from "@/features/canvas/model";
import type { Collection } from "@/features/collections/model";
import type { AppNotification } from "@/features/notifications/model";
import type { Picture } from "@/features/pictures/model";
import type { User as UserDTO } from "@/features/profile/model";
import type { Doc } from "@/server/lib/serialize";
import { ImageModel, type ImageRecord } from "@/server/models/image.model";
import { ProfileModel, type ProfileRecord } from "@/server/models/profile.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";
import { listCanvases } from "./canvas.service";
import { listCollections } from "./collection.service";
import { toPictureDTO, toUserDTO, type ProfileViewDTO } from "./mappers";
import { listNotifications } from "./notification.service";
import { getProfileView } from "./profile.service";
import { getSpace } from "./space.service";

export interface WorkspacePayload {
  profile: ProfileViewDTO;
  space: SpaceTheme;
  collections: Collection[];
  canvases: CanvasProject[];
  notifications: AppNotification[];
  pictures: Picture[];
  users: UserDTO[];
}

/**
 * Everything the signed-in app needs after sign-in or a reload, collected in
 * one request. Related queries run together, and pictures are fetched with one
 * query instead of one request per collection.
 */
export async function getWorkspace(userId: string): Promise<WorkspacePayload> {
  const [profile, space, collections, canvases, notifications] = await Promise.all([
    getProfileView(userId),
    getSpace(userId),
    listCollections(userId),
    listCanvases(userId),
    listNotifications(userId).catch(() => [] as AppNotification[]),
  ]);

  const collectionIds = collections.map((collection) => collection.id);
  const pictures: Picture[] = collectionIds.length
    ? (
        await ImageModel.find({ collectionId: { $in: collectionIds } })
          .sort({ createdAt: -1 })
          .lean<Doc<ImageRecord>[]>()
      ).map(toPictureDTO)
    : [];

  const ids = new Set<string>([profile.id]);
  for (const collection of collections) {
    ids.add(collection.ownerId);
    for (const member of collection.members) ids.add(member.userId);
    for (const invitation of collection.invitations) ids.add(invitation.userId);
  }
  for (const canvas of canvases) {
    ids.add(canvas.ownerId);
    for (const member of canvas.members) ids.add(member.userId);
    for (const invitation of canvas.invitations) ids.add(invitation.userId);
  }
  for (const notification of notifications) {
    if (notification.actorId) ids.add(notification.actorId);
  }
  for (const picture of pictures) ids.add(picture.uploaderId);

  const allIds = Array.from(ids);
  const objectIds = allIds.filter((id) => Types.ObjectId.isValid(id));
  const [userDocs, profiles] = await Promise.all([
    objectIds.length
      ? UserModel.find({ _id: { $in: objectIds } }).lean<Doc<UserRecord>[]>()
      : Promise.resolve([] as Doc<UserRecord>[]),
    allIds.length
      ? ProfileModel.find({ userId: { $in: allIds } }).lean<ProfileRecord[]>()
      : Promise.resolve([] as ProfileRecord[]),
  ]);
  const profileByUserId = new Map(profiles.map((item) => [item.userId, item]));
  const users = userDocs.map((doc) => toUserDTO(doc, profileByUserId.get(String(doc._id)) ?? null));
  const { appearance: _appearance, ...me } = profile;
  if (!users.some((user) => user.id === me.id)) users.push(me);

  return { profile, space, collections, canvases, notifications, pictures, users };
}

/** Referenced user ids that still exist, used by older clients. */
export async function listReferencedUsers(ids: string[]): Promise<UserDTO[]> {
  const valid = ids.filter((id) => Types.ObjectId.isValid(id)).slice(0, 200);
  if (!valid.length) return [];
  const [users, profiles] = await Promise.all([
    UserModel.find({ _id: { $in: valid } }).lean<Doc<UserRecord>[]>(),
    ProfileModel.find({ userId: { $in: valid } }).lean<ProfileRecord[]>(),
  ]);
  const byId = new Map(profiles.map((profile) => [profile.userId, profile]));
  return users.map((user) => toUserDTO(user, byId.get(String(user._id)) ?? null));
}
