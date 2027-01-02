import { isIP } from "node:net";

/** Information about one incoming request that is safe to store for security review. */
export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
  browser: string | null;
  os: string | null;
  device: string | null;
}

/** Clean one IP string: quotes, IPv4 ports, IPv6 brackets and IPv4-mapped IPv6. */
export function normalizeIp(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = raw.trim();
  if (!value) return null;
  if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
  if (value.startsWith("[")) {
    const end = value.indexOf("]");
    if (end > 0) value = value.slice(1, end);
  } else if (value.includes(".") && value.includes(":")) {
    value = value.split(":")[0];
  }
  if (value.startsWith("::ffff:")) value = value.slice(7);
  const zone = value.indexOf("%");
  if (zone > 0) value = value.slice(0, zone);
  if (!isIP(value)) return null;
  return value.toLowerCase();
}

/**
 * Which forwarding headers may be trusted.
 * Set TRUSTED_PROXY_HEADERS to a comma list (for example "x-forwarded-for,x-real-ip")
 * when Nanaven runs behind a proxy that you control. Known hosting platforms set
 * the headers themselves, so they are trusted automatically there.
 * Without a trusted proxy, all forwarded headers are ignored because a client
 * can send them and spoof the address.
 */
function trustedHeaders(): Set<string> {
  const configured = (process.env.TRUSTED_PROXY_HEADERS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  if (configured.length) return new Set(configured);
  if (process.env.VERCEL) return new Set(["x-forwarded-for", "x-real-ip"]);
  if (process.env.CF_PAGES || process.env.CLOUDFLARE_WORKERS) return new Set(["cf-connecting-ip"]);
  return new Set();
}

/** Read the client IP from trusted proxy headers only. Returns null when unknown. */
export function getClientIp(headers: Headers): string | null {
  const trusted = trustedHeaders();
  if (!trusted.size) return null;
  if (trusted.has("cf-connecting-ip")) {
    const cf = normalizeIp(headers.get("cf-connecting-ip"));
    if (cf) return cf;
  }
  if (trusted.has("x-real-ip")) {
    const real = normalizeIp(headers.get("x-real-ip"));
    if (real) return real;
  }
  if (trusted.has("x-forwarded-for")) {
    const forwarded = headers.get("x-forwarded-for");
    if (forwarded) {
      for (const part of forwarded.split(",")) {
        const ip = normalizeIp(part);
        if (ip) return ip;
      }
    }
  }
  return null;
}

/** Read browser, operating system and device category from a user agent string. */
export function parseUserAgent(uaRaw: string | null): {
  browser: string | null;
  os: string | null;
  device: string | null;
} {
  const ua = uaRaw ?? "";
  if (!ua) return { browser: null, os: null, device: null };
  let browser: string | null = null;
  if (/Edg(e|A|iOS)?\//.test(ua)) browser = "Edge";
  else if (/OPR\/|Opera/.test(ua)) browser = "Opera";
  else if (/Firefox\/|FxiOS\//.test(ua)) browser = "Firefox";
  else if (/Chrome\/|CriOS\//.test(ua)) browser = "Chrome";
  else if (/Safari\//.test(ua) && /Version\//.test(ua)) browser = "Safari";
  else if (/bot|crawl|spider|slurp/i.test(ua)) browser = "Bot";

  let os: string | null = null;
  if (/Windows NT/.test(ua)) os = "Windows";
  else if (/Android/.test(ua)) os = "Android";
  else if (/iPhone|iPad|iPod/.test(ua)) os = "iOS";
  else if (/Mac OS X|Macintosh/.test(ua)) os = "macOS";
  else if (/Linux/.test(ua)) os = "Linux";

  let device = "desktop";
  if (/bot|crawl|spider|slurp/i.test(ua)) device = "bot";
  else if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) device = "tablet";
  else if (/Mobi|iPhone|iPod|Android.*Mobile|Windows Phone/i.test(ua)) device = "mobile";

  return { browser, os, device };
}

/** Collect the safe request details from the headers of the current request. */
export function requestMetaFromHeaders(headers: Headers): RequestMeta {
  const userAgent = headers.get("user-agent");
  const parsed = parseUserAgent(userAgent);
  return {
    ip: getClientIp(headers),
    userAgent: userAgent ? userAgent.slice(0, 500) : null,
    browser: parsed.browser,
    os: parsed.os,
    device: parsed.device,
  };
}
