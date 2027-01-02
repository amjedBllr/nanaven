import { apiUpload } from "./api";
import { compressImageToBlob } from "./image-upload";

export interface UploadedAsset {
  url: string;
  publicId: string;
}

/**
 * Compress an image in the browser, upload it through the API, and return its
 * URL and Cloudinary public id. The public id lets the owner record replace
 * and clean up the previous image later. Backup copies are handled on the server.
 */
export async function uploadImageAsset(
  file: File,
  options: { maxSize?: number; quality?: number } = {}
): Promise<UploadedAsset> {
  const blob = await compressImageToBlob(file, options.maxSize ?? 1600, options.quality ?? 0.82);
  const form = new FormData();
  form.append("file", blob, "image.jpg");
  return apiUpload<UploadedAsset>("/uploads", form);
}

/** Same as uploadImageAsset, but returns only the URL. */
export async function uploadImageFile(
  file: File,
  options: { maxSize?: number; quality?: number } = {}
): Promise<string> {
  return (await uploadImageAsset(file, options)).url;
}
