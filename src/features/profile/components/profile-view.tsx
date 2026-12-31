"use client";

import Link from "next/link";
import React, { useMemo } from "react";
import { CalendarDays, Image as ImageIcon, MapPin, Sparkles, Users } from "lucide-react";
import type { Collection } from "@/features/collections";
import type { Picture } from "@/features/pictures";
import type { ProfileAppearance, User } from "../model";
import { displayFonts } from "../decorations";
import { formatDate, timeAgo } from "@/shared/lib/utils";
import { Avatar } from "./avatar";
import { PictureImage } from "@/features/pictures/components/pictures";

function hexA(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  if (full.length !== 6) return `rgba(120,90,60,${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

export function loadFont(id: string) {
  return displayFonts.find((f) => f.id === id)?.css ?? "var(--font-serif)";
}

function Ornament({ id, color }: { id: string; color: string }) {
  if (!id || id === "none") return null;
  const common = { fill: "none", stroke: color, strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 32 32" className="h-6 w-6 shrink-0" aria-hidden>
      {id === "sprig" ? (
        <>
          <path d="M16 28V10" {...common} />
          <path d="M16 20c-5 0-8-3-9-8 5 0 8 3 9 8z" {...common} fill={hexA(color, 0.2)} />
          <path d="M16 15c5 0 8-3 9-8-5 0-8 3-9 8z" {...common} fill={hexA(color, 0.2)} />
        </>
      ) : null}
      {id === "moon" ? <path d="M22 5c-8 2-13 8-13 14 0 4 3 7 7 7 5 0 10-4 11-10-3 3-6 4-9 3-4-1-6-5-4-9 1-2 3-4 8-5z" {...common} fill={hexA(color, 0.18)} /> : null}
      {id === "sun" ? (
        <>
          <circle cx="16" cy="16" r="5" {...common} fill={hexA(color, 0.2)} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="16" y1="4" x2="16" y2="7" {...common} transform={`rotate(${a} 16 16)`} />
          ))}
        </>
      ) : null}
      {id === "flower" ? (
        <>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <ellipse key={a} cx="16" cy="8" rx="3.6" ry="6" {...common} fill={hexA(color, 0.16)} transform={`rotate(${a} 16 16)`} />
          ))}
          <circle cx="16" cy="16" r="3" fill={color} />
        </>
      ) : null}
    </svg>
  );
}

function ProfileDecor({ id, color }: { id: string; color: string }) {
  if (id === "corner-leaf") {
    return (
      <svg viewBox="0 0 120 120" className="pointer-events-none absolute left-0 top-0 h-24 w-24 opacity-70 sm:h-32 sm:w-32" aria-hidden>
        <path d="M10 10C50 14 80 34 96 74" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
        <path d="M34 22c-4-12 2-18 12-20 2 10-2 18-12 20z" fill={hexA(color, 0.35)} />
        <path d="M58 38c-2-12 6-18 16-18 0 10-6 17-16 18z" fill={hexA(color, 0.28)} />
        <path d="M78 62c4-11 12-14 21-11-3 10-11 14-21 11z" fill={hexA(color, 0.28)} />
        <path d="M14 40c12-2 19 4 21 14-10 1-18-4-21-14z" fill={hexA(color, 0.22)} />
      </svg>
    );
  }
  if (id === "corner-star") {
    return (
      <svg viewBox="0 0 100 100" className="pointer-events-none absolute right-0 top-0 h-20 w-20 opacity-70 sm:h-28 sm:w-28" aria-hidden>
        <path d="M50 8l8 26 26 8-26 8-8 26-8-26-26-8 26-8z" fill={hexA(color, 0.3)} />
        <circle cx="80" cy="20" r="3" fill={hexA(color, 0.5)} />
        <circle cx="20" cy="72" r="2" fill={hexA(color, 0.4)} />
      </svg>
    );
  }
  if (id === "dots") {
    return (
      <svg viewBox="0 0 120 80" className="pointer-events-none absolute bottom-2 right-2 h-16 w-24 opacity-60" aria-hidden>
        {Array.from({ length: 5 }).map((_, r) =>
          Array.from({ length: 8 }).map((_, c) => (
            <circle key={`${r}-${c}`} cx={10 + c * 14} cy={10 + r * 14} r="2" fill={hexA(color, 0.4 - r * 0.05)} />
          ))
        )}
      </svg>
    );
  }
  if (id === "ribbon") {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, transparent, ${hexA(color, 0.75)}, transparent)` }} aria-hidden />
    );
  }
  if (id === "arch") {
    return (
      <div className="pointer-events-none absolute left-1/2 top-3 h-16 w-32 -translate-x-1/2 rounded-t-full border-x border-t sm:h-20 sm:w-44" style={{ borderColor: hexA(color, 0.35) }} aria-hidden />
    );
  }
  if (id === "botanical") {
    return (
      <svg viewBox="0 0 200 200" className="pointer-events-none absolute bottom-0 right-0 h-40 w-40 opacity-50" aria-hidden>
        <path d="M190 190C150 160 120 120 108 60" fill="none" stroke={hexA(color, 0.4)} strokeWidth="2" strokeLinecap="round" />
        {[0, 1, 2, 3, 4].map((i) => (
          <ellipse key={i} cx={160 - i * 14} cy={155 - i * 22} rx="16" ry="7" fill={hexA(color, 0.16)} transform={`rotate(${-55 - i * 6} ${160 - i * 14} ${155 - i * 22})`} />
        ))}
      </svg>
    );
  }
  return null;
}

function Separator({ id, color }: { id: string; color: string }) {
  if (!id || id === "none") return null;
  if (id === "line") return <div className="my-6 h-px w-full" style={{ background: hexA(color, 0.25) }} aria-hidden />;
  if (id === "dotted") return <div className="my-6 border-t border-dashed" style={{ borderColor: hexA(color, 0.35) }} aria-hidden />;
  if (id === "wave") {
    return (
      <svg viewBox="0 0 400 12" preserveAspectRatio="none" className="my-6 h-3 w-full" aria-hidden>
        <path d="M0 6c25-8 50 8 75 0s50-8 75 0 50 8 75 0 50-8 75 0 50 8 75 0 25-4 25-4" fill="none" stroke={hexA(color, 0.4)} strokeWidth="1.5" />
      </svg>
    );
  }
  if (id === "leaf") {
    return (
      <div className="my-6 flex items-center gap-3" aria-hidden>
        <span className="h-px flex-1" style={{ background: hexA(color, 0.25) }} />
        <svg viewBox="0 0 32 20" className="h-4 w-7" aria-hidden>
          <path d="M2 10C10 4 22 4 30 10 22 16 10 16 2 10z" fill="none" stroke={hexA(color, 0.55)} strokeWidth="1.4" />
          <path d="M4 10h24" stroke={hexA(color, 0.55)} strokeWidth="1.2" />
        </svg>
        <span className="h-px flex-1" style={{ background: hexA(color, 0.25) }} />
      </div>
    );
  }
  return null;
}

export function ProfileView({
  user,
  appearance,
  collections,
  pictures,
  users,
  interactive = true,
  preview = false,
  stats,
}: {
  user: User;
  appearance: ProfileAppearance;
  collections: Collection[];
  pictures: Picture[];
  users: User[];
  interactive?: boolean;
  preview?: boolean;
  stats?: { collections: number; pictures: number; contributions: number };
}) {
  const app = appearance;
  const layout = app.layout;
  const centered = layout === "classic" || layout === "creative";
  const compact = layout === "compact";
  const editorial = layout === "editorial";
  const coverH = Math.round(app.coverHeight * (compact ? 0.72 : 1) * (preview ? 0.9 : 1));
  const avatarSize = Math.round(app.avatarSize * (compact ? 0.8 : 1) * (preview ? 0.85 : 1));
  const gapClass = app.sectionSpacing === "cozy" ? "space-y-4" : app.sectionSpacing === "airy" ? "space-y-9" : "space-y-6";
  const displayFamily = loadFont(app.displayFont);
  const headingFamily = loadFont(app.headingFont);
  const { countByCollection, collectionsById } = useMemo(() => {
    const byColl: Record<string, number> = {};
    for (const p of pictures) byColl[p.collectionId] = (byColl[p.collectionId] ?? 0) + 1;
    const byId: Record<string, Collection> = {};
    for (const c of collections) byId[c.id] = c;
    return { countByCollection: byColl, collectionsById: byId };
  }, [pictures, collections]);
  const contributions = useMemo(() => pictures.filter((p) => p.uploaderId === user.id).slice(0, 4), [pictures, user.id]);
  const owned = useMemo(
    () => collections.filter((c) => c.ownerId === user.id || c.members.some((m) => m.userId === user.id)),
    [collections, user.id]
  );
  const statsData = stats ?? {
    collections: owned.length,
    pictures: owned.reduce((n, c) => n + (countByCollection[c.id] ?? 0), 0),
    contributions: pictures.filter((p) => p.uploaderId === user.id).length,
  };

  const sectionTitle = (text: string) => (
    <h3 className="text-lg font-semibold" style={{ fontFamily: headingFamily, color: app.textColor }}>{text}</h3>
  );

  const coverStyle: React.CSSProperties =
    app.coverKind === "gradient"
      ? { background: app.coverGradient }
      : app.coverKind === "color"
      ? { background: app.coverColor }
      : { background: app.coverColor };

  const wrap = (key: string, href: string, node: React.ReactNode, cls = "") =>
    interactive ? <Link key={key} href={href} className={cls}>{node}</Link> : <div key={key} className={cls}>{node}</div>;

  const sectionNodes: Record<string, React.ReactNode> = {
    about: app.sections.bio ? (
      <section key="about">
        {sectionTitle("About")}
        <p className="mt-2 max-w-2xl text-sm leading-relaxed sm:text-[15px]" style={{ color: hexA(app.textColor, 0.82) }}>
          {user.bio || "No bio yet."}
        </p>
      </section>
    ) : null,
    stats: app.sections.stats ? (
      <section key="stats">
        {sectionTitle("Little numbers")}
        <div className={centered && layout === "classic" ? "mt-3 flex flex-wrap justify-center gap-2.5" : "mt-3 flex flex-wrap gap-2.5"}>
          {[
            { label: "Collections", value: statsData.collections, icon: <Users className="h-4 w-4" /> },
            { label: "Pictures", value: statsData.pictures, icon: <ImageIcon className="h-4 w-4" /> },
            { label: "Contributions", value: statsData.contributions, icon: <Sparkles className="h-4 w-4" /> },
            { label: "Joined", value: formatDate(user.joinedAt), icon: <CalendarDays className="h-4 w-4" /> },
          ].map((s) => (
            <div key={s.label} className="flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5" style={{ background: hexA(app.surface, 0.9), border: `1px solid ${hexA(app.accent, 0.22)}` }}>
              <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: hexA(app.accent, 0.16), color: app.accent }}>{s.icon}</span>
              <span>
                <span className="block text-sm font-bold leading-tight" style={{ color: app.textColor }}>{s.value}</span>
                <span className="block text-[11px]" style={{ color: app.mutedColor }}>{s.label}</span>
              </span>
            </div>
          ))}
        </div>
      </section>
    ) : null,
    collections: app.sections.collections ? (
      <section key="collections">
        <div className="flex items-center justify-between">
          {sectionTitle("Collections")}
          {interactive ? <Link href="/collections" className="text-xs font-semibold hover:underline" style={{ color: app.accent }}>See all</Link> : null}
        </div>
        {owned.length ? (
          <div className={`mt-3 grid gap-3 ${compact ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"}`}>
            {owned.slice(0, 6).map((c) => (
              <div key={c.id} className="overflow-hidden rounded-2xl" style={{ background: hexA(app.surface, 0.92), border: `1px solid ${hexA(app.accent, 0.2)}` }}>
                {wrap(
                  c.id,
                  `/collections/${c.id}`,
                  <>
                    <PictureImage src={c.cover} alt={c.name} className={compact ? "aspect-[16/9] w-full" : "aspect-[16/10] w-full"} />
                    <div className="p-3">
                      <p className="truncate text-sm font-semibold" style={{ color: app.textColor }}>{c.name}</p>
                      <p className="mt-0.5 text-[11px]" style={{ color: app.mutedColor }}>
                        {countByCollection[c.id] ?? 0} pictures · {timeAgo(c.updatedAt)}
                      </p>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm" style={{ color: app.mutedColor }}>No collections to show yet.</p>
        )}
      </section>
    ) : null,
    contributions: app.sections.contributions ? (
      <section key="contributions">
        {sectionTitle("Recent contributions")}
        {contributions.length ? (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {contributions.map((p) => {
              const coll = collectionsById[p.collectionId];
              return wrap(
                p.id,
                `/collections/${p.collectionId}?picture=${p.id}`,
                <div className="overflow-hidden rounded-2xl" style={{ background: hexA(app.surface, 0.92), border: `1px solid ${hexA(app.accent, 0.2)}` }}>
                  <PictureImage src={p.url} alt={p.caption || "Picture"} className="aspect-square w-full" />
                  <div className="p-2.5">
                    <p className="truncate text-xs font-semibold" style={{ color: app.textColor }}>{p.caption || "Untitled"}</p>
                    <p className="truncate text-[11px]" style={{ color: app.mutedColor }}>{coll?.name} · {timeAgo(p.createdAt)}</p>
                  </div>
                </div>,
                "block"
              );
            })}
          </div>
        ) : (
          <p className="mt-2 text-sm" style={{ color: app.mutedColor }}>No contributions yet. Pictures you upload will show here.</p>
        )}
      </section>
    ) : null,
  };

  return (
    <div
      className="nv-grain relative -mx-4 overflow-hidden rounded-[28px] sm:mx-0"
      style={{
        background: app.background,
        color: app.textColor,
        border: `1px solid ${hexA(app.accent, 0.25)}`,
        boxShadow: preview ? "none" : "0 20px 50px -30px rgba(60,40,20,0.45)",
      }}
    >
      {app.decorations.decorIds.includes("botanical") ? <ProfileDecor id="botanical" color={app.accent} /> : null}

      {/* Cover */}
      <div className="relative w-full overflow-hidden" style={{ height: coverH, ...coverStyle }}>
        {app.coverKind === "image" && app.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={app.coverImage} alt="" className="h-full w-full object-cover" style={{ objectPosition: `50% ${app.coverPositionY}%` }} />
        ) : null}
        <div className="absolute inset-0" style={{ background: `rgba(20,12,6,${app.coverOverlay})` }} aria-hidden />
        {app.decorations.decorIds.filter((d) => d !== "botanical").map((d) => (
          <ProfileDecor key={d} id={d} color={app.accent} />
        ))}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16" style={{ background: `linear-gradient(to top, ${hexA(app.background, 0.55)}, transparent)` }} aria-hidden />
      </div>

      {/* Header */}
      <div className={`relative px-5 pb-2 sm:px-8 ${centered ? "text-center" : ""} ${compact ? "-mt-8" : "-mt-12 sm:-mt-14"}`}>
        <div className={`flex ${centered ? "flex-col items-center" : "flex-col items-start gap-3 sm:flex-row sm:items-end sm:gap-5"}`}>
          <div className="relative z-10">
            <Avatar
              user={user}
              size={avatarSize}
              shape={app.avatarShape}
              bg={app.avatarBackground}
              borderColor={app.avatarBorderColor}
              borderWidth={app.avatarBorderWidth}
              borderStyle={app.avatarBorderStyle}
              decorations={app.decorations}
              showEffects
            />
          </div>
          <div className={`min-w-0 ${centered ? "mt-3" : "mt-1 sm:mb-2 sm:mt-0"}`}>
            <div className={`flex items-center gap-2 ${centered ? "justify-center" : ""}`}>
              <h2 className="break-words text-3xl font-semibold leading-tight sm:text-[40px]" style={{ fontFamily: displayFamily, color: app.textColor }}>
                {user.name}
              </h2>
              <Ornament id={app.decorations.ornamentId} color={app.accent} />
            </div>
            <p className="mt-1 text-sm font-medium" style={{ color: app.mutedColor }}>
              @{user.username}
              {user.pronouns ? ` · ${user.pronouns}` : ""}
            </p>
            {user.location && !compact ? (
              <p className="mt-1 inline-flex items-center gap-1 text-xs" style={{ color: app.mutedColor }}>
                <MapPin className="h-3.5 w-3.5" /> {user.location}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Editorial blurb line */}
      {editorial ? (
        <div className="px-5 pt-3 text-sm italic sm:px-8" style={{ fontFamily: displayFamily, color: hexA(app.textColor, 0.8) }}>
          {user.bio ? `“${user.bio.split(".")[0]}.”` : ""}
        </div>
      ) : null}

      <div className={`px-5 pb-7 pt-3 sm:px-8 ${compact ? "!pt-2" : ""}`}>
        <Separator id={app.decorations.separatorId} color={app.accent} />
        <div className={`${gapClass} ${editorial ? "sm:columns-1" : ""}`}>
          {(app.sectionOrder.length ? app.sectionOrder : ["about", "stats", "collections", "contributions"]).map((key) => (
            <React.Fragment key={key}>{sectionNodes[key] ?? null}</React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
