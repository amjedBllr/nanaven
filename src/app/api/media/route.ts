import { serverEnv } from "@/server/lib/env";

export const runtime = "nodejs";

/**
 * Image delivery route for our own Cloudinary assets.
 * - Browser cache: one year, immutable. New uploads get a new public id, so a
 *   replaced image has a new URL and never shows a stale copy.
 * - `Vary: Accept` plus forwarding Accept lets Cloudinary pick AVIF or WebP
 *   (f_auto) only for browsers that support it.
 */
function cloudName(): string | null {
  try {
    return new URL(serverEnv.cloudinaryUrl).hostname || null;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("url");
  if (!raw) return new Response("Missing image URL.", { status: 400 });

  let target: URL;
  try {
    target = new URL(raw);
  } catch {
    return new Response("Invalid image URL.", { status: 400 });
  }
  const name = cloudName();
  if (target.protocol !== "https:" || target.hostname !== "res.cloudinary.com" || !name) {
    return new Response("Image host is not allowed.", { status: 400 });
  }
  if (!target.pathname.startsWith(`/${name}/`)) {
    return new Response("Image host is not allowed.", { status: 403 });
  }

  try {
    const accept = request.headers.get("accept");
    const upstream = await fetch(target.toString(), {
      cache: "no-store",
      headers: accept ? { Accept: accept } : undefined,
    });
    if (!upstream.ok || !upstream.body) {
      return new Response("Image not found.", { status: upstream.status === 404 ? 404 : 502 });
    }
    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("content-type") ?? "image/jpeg");
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("Vary", "Accept");
    const length = upstream.headers.get("content-length");
    if (length) headers.set("Content-Length", length);
    return new Response(upstream.body, { status: 200, headers });
  } catch (error) {
    console.error("[media] Could not fetch image:", error);
    return new Response("Image could not be loaded.", { status: 502 });
  }
}
