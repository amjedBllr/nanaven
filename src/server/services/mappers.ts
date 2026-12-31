import type { ProfileAppearance, User as UserDTO } from "@/features/profile/model";
import type { SpaceTheme } from "@/features/appearance/model";
import type { Doc } from "@/server/lib/serialize";
import type { UserRecord } from "@/server/models/user.model";
import type { ProfileRecord } from "@/server/models/profile.model";
import type { CollectionRecord } from "@/server/models/collection.model";
import type { ImageRecord } from "@/server/models/image.model";
import type { CanvasRecord } from "@/server/models/canvas.model";
import type { Collection } from "@/features/collections/model";
import type { Picture } from "@/features/pictures/model";
import type { CanvasProject } from "@/features/canvas/model";
import { toDTO } from "@/server/lib/serialize";

/** Public profile payload: the frontend User shape plus the profile page theme. */
export type ProfileViewDTO = UserDTO & { appearance: ProfileAppearance };

/** Deep copy of plain default data so records never share nested objects. */
export function cloneDefaults<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** Build the frontend User shape from credentials + profile documents. */
export function toUserDTO(user: Doc<UserRecord>, profile: ProfileRecord | null): UserDTO {
  const dto: UserDTO = {
    id: String(user._id),
    name: profile?.name || user.username,
    username: user.username,
    avatar: profile?.avatar ?? null,
    avatarColor: profile?.avatarColor || "#d9b18f",
    bio: profile?.bio ?? "",
    cover: profile?.cover ?? null,
    joinedAt: profile?.joinedAt || user.createdAt,
  };
  if (profile?.pronouns) dto.pronouns = profile.pronouns;
  if (profile?.location) dto.location = profile.location;
  return dto;
}

export function toProfileView(user: Doc<UserRecord>, profile: ProfileRecord): ProfileViewDTO {
  return { ...toUserDTO(user, profile), appearance: profile.appearance };
}

export function toCollectionDTO(doc: Doc<CollectionRecord>): Collection {
  return toDTO(doc) as Collection;
}

export function toPictureDTO(doc: Doc<ImageRecord>): Picture {
  return {
    id: String(doc._id),
    collectionId: doc.collectionId,
    url: doc.url,
    uploaderId: doc.uploaderId,
    caption: doc.caption,
    description: doc.description,
    createdAt: doc.createdAt,
    width: doc.width,
    height: doc.height,
  };
}

export function toCanvasDTO(doc: Doc<CanvasRecord>): CanvasProject {
  return toDTO(doc) as CanvasProject;
}

export function toSpaceDTO(record: SpaceTheme): SpaceTheme {
  return { mode: record.mode, preset: record.preset, light: record.light, dark: record.dark };
}
