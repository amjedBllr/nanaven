import { defaultProfileAppearance } from "@/features/profile/decorations";
import type { ProfileAppearance } from "@/features/profile/model";
import { cloudFolders, destroyImage, uploadImageBuffer } from "@/server/lib/cloudinary";
import { connectDb } from "@/server/lib/db";
import { badRequest, notFound } from "@/server/lib/errors";
import { optionalColor, optionalObject, optionalText, requireText } from "@/server/lib/validate";
import { ProfileModel, type ProfileRecord } from "@/server/models/profile.model";
import { UserModel, type UserRecord } from "@/server/models/user.model";
import type { Doc } from "@/server/lib/serialize";
import { cloneDefaults, toProfileView, type ProfileViewDTO } from "./mappers";
import { CollectionModel, type CollectionRecord } from "@/server/models/collection.model";
import { ImageModel, type ImageRecord } from "@/server/models/image.model";
import { toCollectionDTO, toPictureDTO } from "./mappers";
import type { Collection } from "@/features/collections/model";
import type { Picture } from "@/features/pictures/model";
import { destroyAssetIfUnused, isOwnedUpload } from "./asset.service";

async function loadUserAndProfile(userId: string): Promise<{ user: Doc<UserRecord>; profile: ProfileRecord }> {
  const user = await UserModel.findById(userId).lean<Doc<UserRecord>>();
  if (!user) throw notFound("User not found.");
  let profile = await ProfileModel.findOne({ userId }).lean<ProfileRecord>();
  if (!profile) {
    // Profiles are created at sign-up. This fills a missing one for old accounts.
    const now = new Date().toISOString();
    const created = await ProfileModel.create({
      userId,
      name: user.username,
      bio: "",
      avatar: null,
      avatarPublicId: null,
      avatarColor: "#d9b18f",
      cover: null,
      coverPublicId: null,
      pronouns: "",
      location: "",
      joinedAt: user.createdAt,
      appearance: cloneDefaults(defaultProfileAppearance),
      createdAt: now,
      updatedAt: now,
    });
    profile = created.toObject() as ProfileRecord;
  }
  return { user, profile };
}

export async function getProfileView(userId: string): Promise<ProfileViewDTO> {
  await connectDb();
  const { user, profile } = await loadUserAndProfile(userId);
  return toProfileView(user, profile);
}

/**
 * Public collections (and their pictures) of one user, for profile previews.
 * Only collections marked public are visible to other people.
 */
export async function getPublicProfileCollections(
  userId: string
): Promise<{ collections: Collection[]; pictures: Picture[] }> {
  await connectDb();
  const docs = await CollectionModel.find({ ownerId: userId, privacy: "public", archived: false })
    .sort({ updatedAt: -1 })
    .limit(12)
    .lean<Doc<CollectionRecord>[]>();
  const collections = docs.map(toCollectionDTO);
  if (!collections.length) return { collections, pictures: [] };
  const images = await ImageModel.find({ collectionId: { $in: collections.map((c) => c.id) } })
    .sort({ createdAt: -1 })
    .limit(60)
    .lean<Doc<ImageRecord>[]>();
  return { collections, pictures: images.map(toPictureDTO) };
}

/** Update public profile fields. Undefined fields stay unchanged. */
export async function updateProfile(userId: string, body: Record<string, unknown>): Promise<ProfileViewDTO> {
  await connectDb();
  const { profile } = await loadUserAndProfile(userId);
  const now = new Date().toISOString();
  const patch: Partial<ProfileRecord> = { updatedAt: now };
  const assetsToClean: string[] = [];

  if ("name" in body) patch.name = requireText(body.name, "Display name", { min: 1, max: 60 });
  if ("bio" in body) patch.bio = optionalText(body.bio, "Bio", { max: 500 }) ?? "";
  if ("pronouns" in body) patch.pronouns = optionalText(body.pronouns, "Pronouns", { max: 30 }) ?? "";
  if ("location" in body) patch.location = optionalText(body.location, "Location", { max: 80 }) ?? "";
  if ("avatarColor" in body) patch.avatarColor = optionalColor(body.avatarColor, "Avatar color") ?? "#d9b18f";

  if ("avatar" in body) {
    const nextAvatar = body.avatar === null ? null : optionalText(body.avatar, "Avatar URL", { max: 2000 }) ?? null;
    patch.avatar = nextAvatar;
    // A direct link or a removal replaces the uploaded avatar. Remove the old primary asset.
    if (nextAvatar !== profile.avatar && profile.avatarPublicId) {
      patch.avatarPublicId = null;
      assetsToClean.push(profile.avatarPublicId);
    }
  }

  // Cover: the client uploads the image, then sends { cover, coverPublicId }.
  let nextCoverPublicId: string | null | undefined;
  if ("coverPublicId" in body) {
    if (body.coverPublicId === null) nextCoverPublicId = null;
    else if (typeof body.coverPublicId === "string" && body.coverPublicId) {
      if (!isOwnedUpload(body.coverPublicId, userId)) {
        throw badRequest("That cover image is not valid.");
      }
      nextCoverPublicId = body.coverPublicId;
    } else if (body.coverPublicId !== undefined) {
      throw badRequest("That cover image is not valid.");
    }
  }
  if ("cover" in body) {
    const nextCover = body.cover === null ? null : optionalText(body.cover, "Cover URL", { max: 2000 }) ?? null;
    patch.cover = nextCover;
    if (nextCover === null && nextCoverPublicId === undefined) nextCoverPublicId = null;
  }
  if (nextCoverPublicId !== undefined) patch.coverPublicId = nextCoverPublicId;
  const coverChanged = nextCoverPublicId !== undefined || "cover" in body;
  const resolvedCoverPublicId =
    patch.coverPublicId !== undefined ? patch.coverPublicId : profile.coverPublicId ?? null;
  if (coverChanged && profile.coverPublicId && profile.coverPublicId !== resolvedCoverPublicId) {
    assetsToClean.push(profile.coverPublicId);
  }

  const updated = await ProfileModel.findOneAndUpdate(
    { userId },
    { $set: patch },
    { returnDocument: "after", upsert: false }
  ).lean<ProfileRecord>();
  if (!updated) {
    // Create the profile when it is missing, then apply the patch again.
    await loadUserAndProfile(userId);
    return updateProfile(userId, body);
  }

  // Database now points at the new state; the old primary assets can go.
  for (const publicId of assetsToClean) await destroyAssetIfUnused(publicId);

  const { user: latestUser } = await loadUserAndProfile(userId);
  return toProfileView(latestUser, updated);
}

/** Merge a partial profile appearance into the saved one. */
export async function updateProfileAppearance(
  userId: string,
  body: Record<string, unknown>
): Promise<ProfileViewDTO> {
  await connectDb();
  const { user, profile } = await loadUserAndProfile(userId);
  const current = { ...defaultProfileAppearance, ...(profile.appearance ?? {}) };
  const sections = optionalObject(body.sections, "Sections");
  const decorations = optionalObject(body.decorations, "Decorations");
  const { sections: _sections, decorations: _decorations, ...rest } = body;
  const next = {
    ...current,
    ...rest,
    sections: { ...current.sections, ...(sections ?? {}) },
    decorations: { ...current.decorations, ...(decorations ?? {}) },
  } as ProfileAppearance;

  const updated = await ProfileModel.findOneAndUpdate(
    { userId },
    { $set: { appearance: next, updatedAt: new Date().toISOString() } },
    { returnDocument: "after" }
  ).lean<ProfileRecord>();
  if (!updated) throw notFound("Profile not found.");
  return toProfileView(user, updated);
}

/** Put the profile appearance back to the default theme. */
export async function resetProfileAppearance(userId: string): Promise<ProfileViewDTO> {
  await connectDb();
  const { user } = await loadUserAndProfile(userId);
  const updated = await ProfileModel.findOneAndUpdate(
    { userId },
    { $set: { appearance: cloneDefaults(defaultProfileAppearance), updatedAt: new Date().toISOString() } },
    { returnDocument: "after" }
  ).lean<ProfileRecord>();
  if (!updated) throw notFound("Profile not found.");
  return toProfileView(user, updated);
}

/**
 * Upload the avatar. The compressed copy goes to the user's avatar folder.
 * A copy also goes to the backup folder, which is never modified later.
 * The old primary avatar is removed only after the database points at the new one.
 */
export async function uploadAvatar(userId: string, buffer: Buffer): Promise<ProfileViewDTO> {
  await connectDb();
  if (!buffer.length) throw badRequest("The image file is empty.");
  const { user, profile } = await loadUserAndProfile(userId);
  const now = new Date().toISOString();

  const primary = await uploadImageBuffer(buffer, { folder: cloudFolders.profileAvatar(userId), compress: true });
  try {
    await uploadImageBuffer(buffer, { folder: cloudFolders.backupImages, compress: false });
  } catch (error) {
    // Keep the database and Cloudinary consistent when the backup copy fails.
    await destroyImage(primary.publicId);
    throw error;
  }

  let updated;
  try {
    updated = await ProfileModel.findOneAndUpdate(
      { userId },
      { $set: { avatar: primary.url, avatarPublicId: primary.publicId, updatedAt: now } },
      { returnDocument: "after" }
    ).lean<ProfileRecord>();
    if (!updated) throw notFound("Profile not found.");
  } catch (error) {
    // The database still has the old avatar, so remove the new upload.
    await destroyImage(primary.publicId);
    throw error;
  }

  if (profile.avatarPublicId && profile.avatarPublicId !== primary.publicId) {
    await destroyAssetIfUnused(profile.avatarPublicId);
  }

  return toProfileView(user, updated);
}
