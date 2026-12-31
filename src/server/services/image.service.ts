import { Types } from "mongoose";
import type { Picture } from "@/features/pictures/model";
import { canDeletePictureFor, canUploadCollection } from "@/features/collections/permissions";
import { cloudFolders, destroyImage, uploadImageBuffer } from "@/server/lib/cloudinary";
import { connectDb } from "@/server/lib/db";
import { badRequest, forbidden, notFound } from "@/server/lib/errors";
import type { Doc } from "@/server/lib/serialize";
import { optionalText } from "@/server/lib/validate";
import { CollectionModel } from "@/server/models/collection.model";
import { ImageModel, type ImageRecord } from "@/server/models/image.model";
import { canViewCollection, findCollectionDTO } from "./collection.service";
import { toPictureDTO } from "./mappers";
import { createNotification, displayNameOf } from "./notification.service";

async function loadImage(id: string): Promise<{ doc: Doc<ImageRecord>; dto: Picture }> {
  if (!Types.ObjectId.isValid(id)) throw notFound("Picture not found.");
  const doc = await ImageModel.findById(id).lean<Doc<ImageRecord>>();
  if (!doc) throw notFound("Picture not found.");
  return { doc, dto: toPictureDTO(doc) };
}

/**
 * Upload one picture into a collection.
 *
 * The client already shrinks the file before sending it. The server applies a
 * second Cloudinary compression pass for the collection copy, and saves an
 * untouched copy in the backup folder. The backup copy is never deleted.
 */
export async function uploadCollectionImage(
  userId: string,
  input: { collectionId: unknown; buffer: Buffer; caption?: unknown; description?: unknown }
): Promise<Picture> {
  await connectDb();
  if (typeof input.collectionId !== "string" || !input.collectionId) {
    throw badRequest("Choose a collection first.");
  }
  if (!input.buffer.length) throw badRequest("The image file is empty.");
  const caption = optionalText(input.caption, "Caption", { max: 300 }) ?? "";
  const description = optionalText(input.description, "Description", { max: 1000 }) ?? "";

  const collection = await findCollectionDTO(input.collectionId);
  if (!canUploadCollection(collection, userId)) {
    throw forbidden("You cannot add pictures to this collection.");
  }

  const primary = await uploadImageBuffer(input.buffer, {
    folder: cloudFolders.collectionImages(collection.id),
    compress: true,
  });

  let backupPublicId: string;
  try {
    const backup = await uploadImageBuffer(input.buffer, {
      folder: cloudFolders.backupImages,
      compress: false,
    });
    backupPublicId = backup.publicId;
  } catch (error) {
    // Do not leave a primary asset without its backup copy.
    await destroyImage(primary.publicId);
    throw error;
  }

  const now = new Date().toISOString();
  const doc = await ImageModel.create({
    collectionId: collection.id,
    uploaderId: userId,
    url: primary.url,
    publicId: primary.publicId,
    backupPublicId,
    caption,
    description,
    createdAt: now,
    updatedAt: now,
    width: primary.width || 0,
    height: primary.height || 0,
  });

  const imageId = String(doc._id);
  await CollectionModel.updateOne(
    { _id: collection.id },
    { $push: { pictureIds: { $each: [imageId], $position: 0 } }, $set: { updatedAt: now } }
  );

  // Tell the other members of the collection about the new picture.
  const others = collection.members.filter((m) => m.userId !== userId);
  if (others.length) {
    const actorName = await displayNameOf(userId);
    await Promise.all(
      others.map((member) =>
        createNotification({
          recipientId: member.userId,
          type: "picture_added",
          title: `${actorName} added a picture`,
          body: `A new picture is now in “${collection.name}”.`,
          actorId: userId,
          collectionId: collection.id,
          entityName: collection.name,
          link: `/collections/${collection.id}?picture=${imageId}`,
        })
      )
    );
  }

  return toPictureDTO(doc.toObject() as Doc<ImageRecord>);
}

/** List pictures in one collection, or all pictures uploaded by the user. */
export async function listImages(userId: string, collectionId?: string | null): Promise<Picture[]> {
  await connectDb();
  if (collectionId) {
    const collection = await findCollectionDTO(collectionId);
    if (!canViewCollection(collection, userId)) throw forbidden("You do not have access to this collection.");
    const docs = await ImageModel.find({ collectionId: collection.id })
      .sort({ createdAt: -1 })
      .lean<Doc<ImageRecord>[]>();
    return docs.map(toPictureDTO);
  }
  const docs = await ImageModel.find({ uploaderId: userId }).sort({ createdAt: -1 }).lean<Doc<ImageRecord>[]>();
  return docs.map(toPictureDTO);
}

export async function getImageForUser(userId: string, id: string): Promise<Picture> {
  await connectDb();
  const { doc, dto } = await loadImage(id);
  if (doc.uploaderId === userId) return dto;
  try {
    const collection = await findCollectionDTO(doc.collectionId);
    if (canViewCollection(collection, userId)) return dto;
  } catch {
    // Collection is gone; only the uploader can see an orphan picture.
  }
  throw forbidden("You do not have access to this picture.");
}

/** Change a caption or description. The uploader or the collection owner may edit. */
export async function updateImage(
  userId: string,
  id: string,
  body: Record<string, unknown>
): Promise<Picture> {
  await connectDb();
  const { doc } = await loadImage(id);
  let allowed = doc.uploaderId === userId;
  if (!allowed) {
    try {
      const collection = await findCollectionDTO(doc.collectionId);
      allowed = collection.ownerId === userId;
    } catch {
      allowed = false;
    }
  }
  if (!allowed) throw forbidden("You cannot edit this picture.");

  const patch: Partial<ImageRecord> = { updatedAt: new Date().toISOString() };
  if ("caption" in body) patch.caption = optionalText(body.caption, "Caption", { max: 300 }) ?? "";
  if ("description" in body) patch.description = optionalText(body.description, "Description", { max: 1000 }) ?? "";

  const updated = await ImageModel.findByIdAndUpdate(id, { $set: patch }, { returnDocument: "after" }).lean<Doc<ImageRecord>>();
  if (!updated) throw notFound("Picture not found.");
  return toPictureDTO(updated);
}

/**
 * Delete one picture using the collection's remove rule.
 * Only the primary Cloudinary asset is deleted. The backup copy stays.
 */
export async function deleteImage(userId: string, id: string): Promise<void> {
  await connectDb();
  const { doc, dto } = await loadImage(id);

  let allowed = false;
  try {
    const collection = await findCollectionDTO(doc.collectionId);
    allowed = canDeletePictureFor(dto, { [collection.id]: collection }, userId);
  } catch {
    allowed = doc.uploaderId === userId;
  }
  if (!allowed) throw forbidden("You cannot remove this picture.");

  await destroyImage(doc.publicId);
  await ImageModel.deleteOne({ _id: id });
  await CollectionModel.updateOne({ _id: doc.collectionId }, { $pull: { pictureIds: id } });
}
