import type { Picture } from "@/features/pictures/model";
import type { Collection } from "./model";

export function membershipOf(c: Collection, userId: string) {
  return c.members.find((m) => m.userId === userId);
}

export function canUploadCollection(c: Collection, userId: string): boolean {
  const m = membershipOf(c, userId);
  if (!m) return false;
  if (m.role === "owner") return true;
  if (m.role === "viewer") return false;
  return c.permissions.upload === "collaborators";
}

export function canEditCollectionFor(c: Collection, userId: string): boolean {
  const m = membershipOf(c, userId);
  if (!m) return false;
  if (m.role === "owner") return true;
  return c.permissions.editDetails === "collaborators" && m.role === "editor";
}

export function canDeletePictureFor(
  p: Picture,
  collectionsById: Record<string, Collection>,
  userId: string
): boolean {
  const c = collectionsById[p.collectionId];
  if (!c) return p.uploaderId === userId;
  const m = membershipOf(c, userId);
  if (!m) return false;
  if (m.role === "owner") return true;
  if (c.permissions.remove === "collaborators" && m.role === "editor") return true;
  if (c.permissions.remove === "uploader") return p.uploaderId === userId;
  return false;
}
