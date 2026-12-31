import { v2 as cloudinary, type UploadApiOptions } from "cloudinary";
import { serverEnv } from "./env";

let configured = false;

function ensureConfigured() {
  if (configured) return;
  // CLOUDINARY_URL looks like cloudinary://<api_key>:<api_secret>@<cloud_name>
  const url = new URL(serverEnv.cloudinaryUrl);
  cloudinary.config({
    cloud_name: url.hostname,
    api_key: decodeURIComponent(url.username),
    api_secret: decodeURIComponent(url.password),
    secure: true,
  });
  configured = true;
}

/** Cloudinary folder layout. Every asset has a clear home. */
export const cloudFolders = {
  collectionImages: (collectionId: string) => `nanaven/collections/${collectionId}/images`,
  profileAvatar: (userId: string) => `nanaven/profiles/${userId}/avatar`,
  userUploads: (userId: string) => `nanaven/uploads/${userId}`,
  /** Backup copy of every uploaded image. It is written once and never changed. */
  backupImages: "nanaven/backup/all-images",
};

export interface UploadedImage {
  publicId: string;
  url: string;
  width: number;
  height: number;
}

const COMPRESSION = [{ width: 1800, height: 1800, crop: "limit" as const, quality: "auto:good", fetch_format: "auto" as const }];

/**
 * Upload one image buffer to Cloudinary.
 * `compress: true` applies the incoming transformation, so the stored image is
 * resized and recompressed. `compress: false` keeps the original bytes.
 */
export function uploadImageBuffer(
  buffer: Buffer,
  options: { folder: string; compress?: boolean }
): Promise<UploadedImage> {
  ensureConfigured();
  const uploadOptions: UploadApiOptions = {
    folder: options.folder,
    resource_type: "image",
  };
  if (options.compress) uploadOptions.transformation = COMPRESSION;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
      if (error || !result) {
        reject(error ?? new Error("Cloudinary upload failed."));
        return;
      }
      resolve({
        publicId: result.public_id,
        url: result.secure_url,
        width: result.width,
        height: result.height,
      });
    });
    stream.end(buffer);
  });
}

/** Delete one asset by its public id. Errors are logged, not thrown. */
export async function destroyImage(publicId: string): Promise<void> {
  ensureConfigured();
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
  } catch (error) {
    console.error("[cloudinary] Could not delete", publicId, error);
  }
}
