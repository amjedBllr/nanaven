import { Schema, model, models, type Model } from "mongoose";
import type { Picture } from "@/features/pictures/model";

/**
 * One uploaded picture. `url` and `publicId` point at the image inside its
 * collection folder. `backupPublicId` points at the untouched backup copy.
 */
export interface ImageRecord extends Omit<Picture, "id"> {
  publicId: string;
  backupPublicId: string;
  updatedAt: string;
}

const imageSchema = new Schema<ImageRecord>(
  {
    collectionId: { type: String, required: true, index: true },
    uploaderId: { type: String, required: true, index: true },
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    backupPublicId: { type: String, required: true },
    caption: { type: String, default: "" },
    description: { type: String, default: "" },
    createdAt: { type: String, required: true },
    updatedAt: { type: String, required: true },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
  },
  { versionKey: false, collection: "images" }
);

imageSchema.index({ collectionId: 1, createdAt: -1 });

export const ImageModel: Model<ImageRecord> =
  (models.Image as Model<ImageRecord> | undefined) ?? model<ImageRecord>("Image", imageSchema);
