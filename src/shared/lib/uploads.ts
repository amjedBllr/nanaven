import { apiUpload } from "./api";
import { compressImageToBlob } from "./image-upload";

/**
 * Compress an image in the browser, upload it to Cloudinary through the API,
 * and return its secure URL. Use for covers and backgrounds.
 */
export async function uploadImageFile(
  file: File,
  options: { maxSize?: number; quality?: number } = {}
): Promise<string> {
  const blob = await compressImageToBlob(file, options.maxSize ?? 1600, options.quality ?? 0.82);
  const form = new FormData();
  form.append("file", blob, "image.jpg");
  const data = await apiUpload<{ url: string }>("/uploads", form);
  return data.url;
}
