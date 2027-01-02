/**
 * Image delivery and persistence helpers.
 *
 * - Cloudinary URLs get `f_auto,q_auto` so Cloudinary sends AVIF or WebP when
 *   the browser supports it and a safe fallback otherwise.
 * - Our own Cloudinary URLs go through /api/media, which sets one-year
 *   immutable cache headers. A replaced image has a new public id and URL, so
 *   caches never show a stale picture.
 * - A small module-level set remembers images that are already decoded, so
 *   navigating between routes does not flash a skeleton for those images.
 */

const knownLoaded = new Set<string>();

export function markImageLoaded(src: string | null | undefined): void {
  if (src) knownLoaded.add(src);
}

export function isImageLoaded(src: string | null | undefined): boolean {
  return Boolean(src && knownLoaded.has(src));
}

/** Decode an image in the background and remember it. */
export function preloadImage(src: string | null | undefined): void {
  if (!src || typeof window === "undefined" || knownLoaded.has(src)) return;
  const img = new window.Image();
  img.decoding = "async";
  img.onload = () => markImageLoaded(src);
  img.src = src;
}

function addDeliveryTransform(url: URL): URL {
  const marker = "/image/upload/";
  const index = url.pathname.indexOf(marker);
  if (index < 0) return url;
  const prefix = url.pathname.slice(0, index + marker.length);
  const rest = url.pathname.slice(index + marker.length);
  const slash = rest.indexOf("/");
  const first = slash >= 0 ? rest.slice(0, slash) : rest;
  if (/(^|,)(f_auto|q_auto)(,|$)/.test(first)) return url;
  const looksLikeVersion = /^v\d+$/.test(first);
  const looksLikeFolder = !first.includes("_") && !first.includes(",");
  url.pathname =
    looksLikeVersion || looksLikeFolder
      ? `${prefix}f_auto,q_auto/${rest}`
      : `${prefix}f_auto,q_auto,${rest}`;
  return url;
}

/** Return the browser URL to use for one stored image URL. */
export function optimizedImageUrl(src: string): string {
  if (!src) return src;
  if (src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("/")) return src;
  if (!/^https?:\/\//i.test(src)) return src;
  try {
    const url = new URL(src);
    if (url.hostname !== "res.cloudinary.com") return src;
    const delivered = addDeliveryTransform(url).toString();
    return `/api/media?url=${encodeURIComponent(delivered)}`;
  } catch {
    return src;
  }
}
