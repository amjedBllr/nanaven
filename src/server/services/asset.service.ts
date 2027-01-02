import { cloudFolders, destroyImage } from "@/server/lib/cloudinary";
import { connectDb } from "@/server/lib/db";
import { CanvasModel } from "@/server/models/canvas.model";
import { CollectionModel } from "@/server/models/collection.model";
import { ImageModel } from "@/server/models/image.model";
import { ProfileModel } from "@/server/models/profile.model";

/** Backup copies in the Couldiary backup folder are never deleted. */
export function isBackupAsset(publicId: string | null | undefined): boolean {
  if (!publicId) return false;
  return publicId.startsWith(`${cloudFolders.backupImages}/`) || publicId.includes("/backup/");
}

/** New cover and background uploads must live in the acting user's upload folder. */
export function isOwnedUpload(publicId: unknown, userId: string): publicId is string {
  if (typeof publicId !== "string" || !publicId) return false;
  if (isBackupAsset(publicId)) return false;
  return publicId.startsWith(`${cloudFolders.userUploads(userId)}/`);
}

/** True when any live record still points at this Cloudinary asset. */
export async function isAssetReferenced(publicId: string): Promise<boolean> {
  const [image, backup, avatar, profileCover, collectionCover, collectionBg, canvasBg] = await Promise.all([
    ImageModel.exists({ publicId }),
    ImageModel.exists({ backupPublicId: publicId }),
    ProfileModel.exists({ avatarPublicId: publicId }),
    ProfileModel.exists({ coverPublicId: publicId }),
    CollectionModel.exists({ coverPublicId: publicId }),
    CollectionModel.exists({ "appearance.backgroundImagePublicId": publicId }),
    CanvasModel.exists({ backgroundImagePublicId: publicId }),
  ]);
  return Boolean(image || backup || avatar || profileCover || collectionCover || collectionBg || canvasBg);
}

/**
 * Delete an old primary asset from Cloudinary after its database references
 * were replaced. Backup copies and assets that are still referenced elsewhere
 * are kept. Failures are logged and never break the user action.
 */
export async function destroyAssetIfUnused(publicId: string | null | undefined): Promise<void> {
  if (!publicId) return;
  if (isBackupAsset(publicId)) return;
  try {
    await connectDb();
    if (await isAssetReferenced(publicId)) return;
    await destroyImage(publicId);
  } catch (error) {
    console.error("[assets] Could not clean up asset", publicId, error);
  }
}
