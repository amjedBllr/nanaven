"use client";

import React, { useEffect, useId, useState } from "react";
import type { AvatarShape, ProfileDecorationState, User } from "../model";
import { cn } from "@/shared/lib/utils";
import { markImageLoaded, optimizedImageUrl } from "@/shared/lib/image-cache";

const shapeClass: Record<AvatarShape, string> = {
  circle: "rounded-full",
  rounded: "rounded-[28%]",
  squircle: "rounded-[38%]",
  hexagon: "",
};

function hexClip() {
  return "polygon(50% 0%, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)";
}

/* --------------------------- Decorative frames --------------------------- */
function FrameSvg({
  ringId,
  color,
  scale,
  offsetX,
  offsetY,
}: {
  ringId: string;
  color: string;
  scale: number;
  offsetX: number;
  offsetY: number;
}) {
  const gid = useId().replace(/:/g, "");
  const c = color || "#c98f6b";
  const soft = `${c}66`;
  const petals = Array.from({ length: 8 }, (_, i) => (i * 360) / 8);
  const stars = Array.from({ length: 5 }, (_, i) => -90 + i * 72);
  const leaves = Array.from({ length: 18 }, (_, i) => (i * 360) / 18);
  const dots = Array.from({ length: 10 }, (_, i) => (i * 360) / 10);

  let content: React.ReactNode = null;
  switch (ringId) {
    case "silk-ring":
      content = <circle cx="100" cy="100" r="92" fill="none" stroke={c} strokeWidth="3" />;
      break;
    case "twin-line":
      content = (
        <>
          <circle cx="100" cy="100" r="95" fill="none" stroke={c} strokeWidth="2" />
          <circle cx="100" cy="100" r="86" fill="none" stroke={c} strokeWidth="1.2" opacity="0.7" />
        </>
      );
      break;
    case "halo":
      content = (
        <>
          <circle cx="100" cy="100" r="93" fill="none" stroke={c} strokeWidth="9" opacity="0.22" />
          <circle cx="100" cy="100" r="92" fill="none" stroke={c} strokeWidth="2.5" />
          <circle cx="100" cy="100" r="98" fill="none" stroke={c} strokeWidth="1" opacity="0.45" />
        </>
      );
      break;
    case "blossom":
      content = (
        <>
          <circle cx="100" cy="100" r="90" fill="none" stroke={c} strokeWidth="1.5" opacity="0.7" />
          {petals.map((a) => (
            <g key={a} transform={`rotate(${a} 100 100) translate(100 8)`}>
              {[0, 72, 144, 216, 288].map((p) => (
                <ellipse key={p} cx="0" cy="-4" rx="2.4" ry="4" fill={c} opacity="0.85" transform={`rotate(${p})`} />
              ))}
              <circle cx="0" cy="0" r="1.6" fill="#fff8ef" opacity="0.9" />
            </g>
          ))}
        </>
      );
      break;
    case "starlight":
      content = (
        <>
          <circle cx="100" cy="100" r="92" fill="none" stroke={c} strokeWidth="1.2" strokeDasharray="1 5" opacity="0.7" />
          {stars.map((a, i) => (
            <g key={a} transform={`rotate(${a} 100 100) translate(100 ${i % 2 ? 6 : 11})`}>
              <path d="M0-6 L1.7-1.7 L6 0 L1.7 1.7 L0 6 L-1.7 1.7 L-6 0 L-1.7-1.7 Z" fill={c} />
            </g>
          ))}
        </>
      );
      break;
    case "filigree":
      content = (
        <>
          <circle cx="100" cy="100" r="90" fill="none" stroke={c} strokeWidth="1.5" />
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={`rotate(${a} 100 100)`}>
              <path d="M78 20 C 88 10, 112 10, 122 20" fill="none" stroke={c} strokeWidth="2" strokeLinecap="round" />
              <path d="M84 13 C 90 4, 110 4, 116 13" fill="none" stroke={c} strokeWidth="1.3" strokeLinecap="round" opacity="0.75" />
              <circle cx="100" cy="7" r="2" fill={c} />
            </g>
          ))}
          {[45, 135, 225, 315].map((a) => (
            <g key={a} transform={`rotate(${a} 100 100)`}>
              <circle cx="100" cy="10" r="2.2" fill="none" stroke={c} strokeWidth="1.4" />
            </g>
          ))}
        </>
      );
      break;
    case "wreath":
      content = (
        <>
          <circle cx="100" cy="100" r="90" fill="none" stroke={c} strokeWidth="1.4" opacity="0.6" />
          {leaves.map((a, i) => (
            <g key={a} transform={`rotate(${a} 100 100) translate(100 ${i % 2 ? 7 : 12}) rotate(${i % 2 ? 32 : -32})`}>
              <path d="M0 0 C 5 -3, 9 -2, 12 0 C 9 2, 5 3, 0 0 Z" fill={c} opacity={i % 2 ? 0.85 : 0.6} />
            </g>
          ))}
        </>
      );
      break;
    case "facet":
      content = (
        <>
          <polygon points="100,6 181,53 181,147 100,194 19,147 19,53" fill="none" stroke={c} strokeWidth="2.4" strokeLinejoin="round" />
          <polygon points="100,15 173,57 173,143 100,185 27,143 27,57" fill="none" stroke={c} strokeWidth="1" opacity="0.6" strokeLinejoin="round" />
          {[0, 90, 180, 270].map((a) => (
            <g key={a} transform={`rotate(${a} 100 100)`}>
              <circle cx="100" cy="6" r="3.2" fill={c} />
            </g>
          ))}
        </>
      );
      break;
    case "sunrise":
      content = (
        <>
          <defs>
            <linearGradient id={`g-${gid}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={c} />
              <stop offset="50%" stopColor="#f1c27d" />
              <stop offset="100%" stopColor="#d98a8a" />
            </linearGradient>
          </defs>
          <circle cx="100" cy="100" r="92" fill="none" stroke={`url(#g-${gid})`} strokeWidth="6" />
          <circle cx="100" cy="100" r="84" fill="none" stroke={`url(#g-${gid})`} strokeWidth="1.4" opacity="0.6" />
        </>
      );
      break;
    case "constellation":
      content = (
        <>
          <defs>
            <radialGradient id={`g-${gid}`}>
              <stop offset="0%" stopColor={c} stopOpacity="0.5" />
              <stop offset="100%" stopColor={c} stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="100" cy="100" r="96" fill={`url(#g-${gid})`} />
          <circle cx="100" cy="100" r="92" fill="none" stroke={c} strokeWidth="1.2" opacity="0.55" />
          <polyline points="100,8 160,42 170,120 116,176 48,160 22,88 58,26 100,8" fill="none" stroke={c} strokeWidth="0.8" opacity="0.5" />
          {[100, 160, 170, 116, 48, 22, 58].map((v, i) => {
            const pts: Array<[number, number]> = [
              [100, 8], [160, 42], [170, 120], [116, 176], [48, 160], [22, 88], [58, 26],
            ];
            const [x, y] = pts[i];
            return (
              <g key={v}>
                <circle cx={x} cy={y} r="4.6" fill={c} opacity="0.2" />
                <path d={`M${x} ${y - 4} L${x + 1.1} ${y - 1.1} L${x + 4} ${y} L${x + 1.1} ${y + 1.1} L${x} ${y + 4} L${x - 1.1} ${y + 1.1} L${x - 4} ${y} L${x - 1.1} ${y - 1.1} Z`} fill="#fff8ef" opacity="0.95" />
              </g>
            );
          })}
        </>
      );
      break;
    default:
      content = null;
  }
  if (!content) return null;
  const inset = -14 + (100 - scale) * 0.001 * 100; // scale % -> subtle size change via transform instead
  const s = Math.max(0.75, Math.min(1.25, scale / 100));
  return (
    <svg
      viewBox="0 0 200 200"
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-1/2 overflow-visible"
      style={{
        width: `${112}%`,
        height: `${112}%`,
        transform: `translate(calc(-50% + ${offsetX}px), calc(-50% + ${offsetY}px)) scale(${s})`,
        transformOrigin: "center",
      }}
    >
      {content}
      <circle cx="100" cy="100" r="0" fill="none" style={{ display: "none" }} data-inset={inset} />
    </svg>
  );
}

/* ----------------------------- Profile effects ----------------------------- */
function EffectsLayer({
  effectId,
  color,
  animated,
}: {
  effectId: string;
  color: string;
  animated: boolean;
}) {
  const c = color || "#e0b08d";
  if (!effectId || effectId === "none") return null;
  const cls = animated ? "" : "[&_*]:!animate-none";

  if (effectId === "aura") {
    return (
      <div aria-hidden className={cn("pointer-events-none absolute -inset-[18%]", cls)}>
        <div
          className="absolute inset-0 rounded-full blur-xl nv-pulse-soft"
          style={{ background: `radial-gradient(circle, ${c}88 0%, ${c}22 45%, transparent 70%)` }}
        />
      </div>
    );
  }
  if (effectId === "sparkles") {
    const spots = [
      { top: "-6%", left: "10%", d: "0s" },
      { top: "6%", right: "-8%", d: "0.7s" },
      { bottom: "4%", left: "-6%", d: "1.4s" },
      { bottom: "-4%", right: "16%", d: "2s" },
      { top: "38%", right: "-12%", d: "1.1s" },
    ];
    return (
      <div aria-hidden className={cn("pointer-events-none absolute inset-0", cls)}>
        {spots.map((s, i) => (
          <svg key={i} viewBox="0 0 24 24" className="absolute h-4 w-4 nv-twinkle" style={{ ...s, animationDelay: s.d, color: c }}>
            <path fill="currentColor" d="M12 0l2.2 8.2L22 12l-7.8 3.8L12 24l-2.2-8.2L2 12l7.8-3.8z" />
          </svg>
        ))}
      </div>
    );
  }
  if (effectId === "petals") {
    const spots = [
      { top: "2%", left: "-6%", r: 20, d: "0s" },
      { top: "14%", right: "-10%", r: -30, d: "0.5s" },
      { bottom: "8%", left: "2%", r: 40, d: "1s" },
      { bottom: "0%", right: "4%", r: -15, d: "1.6s" },
    ];
    return (
      <div aria-hidden className={cn("pointer-events-none absolute inset-0", cls)}>
        {spots.map((s, i) => (
          <span
            key={i}
            className="absolute block nv-float"
            style={{
              width: 12, height: 8, borderRadius: "70% 30% 70% 30%", background: c, opacity: 0.8,
              top: s.top, left: s.left, right: s.right, bottom: s.bottom,
              transform: `rotate(${s.r}deg)`, animationDelay: s.d,
            }}
          />
        ))}
      </div>
    );
  }
  if (effectId === "orbit") {
    return (
      <div aria-hidden className={cn("pointer-events-none absolute -inset-[10%]", cls)}>
        <div className={cn("absolute inset-0", animated && "nv-orbit")}>
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <span
              key={a}
              className="absolute left-1/2 top-1/2 h-2 w-2 rounded-full"
              style={{ background: c, transform: `rotate(${a}deg) translateY(-50%) translateY(-88px)` }}
            />
          ))}
        </div>
      </div>
    );
  }
  if (effectId === "leaves") {
    const spots = [
      { top: "-4%", left: "18%", r: 25, d: "0s" },
      { top: "22%", right: "-8%", r: -40, d: "0.8s" },
      { bottom: "4%", left: "-4%", r: 60, d: "1.5s" },
    ];
    return (
      <div aria-hidden className={cn("pointer-events-none absolute inset-0", cls)}>
        {spots.map((s, i) => (
          <svg key={i} viewBox="0 0 24 24" className="absolute h-4 w-4 nv-float" style={{ ...s, animationDelay: s.d, color: c }}>
            <path fill="currentColor" d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16zm2-2c5 0 9-4 11-10C11 10 8 13 6 18z" />
          </svg>
        ))}
      </div>
    );
  }
  return null;
}

/* --------------------------------- Avatar --------------------------------- */
export function Avatar({
  user,
  size = 40,
  className,
  shape = "circle",
  decorations,
  showEffects = false,
  ringColor,
  ringId,
  bg,
  borderColor,
  borderWidth,
  borderStyle = "solid",
}: {
  user: Pick<User, "name" | "avatar" | "avatarColor"> | null | undefined;
  size?: number;
  className?: string;
  shape?: AvatarShape;
  decorations?: Partial<ProfileDecorationState>;
  showEffects?: boolean;
  ringColor?: string;
  ringId?: string;
  bg?: string;
  borderColor?: string;
  borderWidth?: number;
  borderStyle?: "solid" | "dashed" | "double" | "none";
}) {
  const avatarSrc = user?.avatar ? optimizedImageUrl(user.avatar) : null;
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [avatarSrc]);
  const name = user?.name ?? "?";
  const initials = name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();
  const dec = decorations ?? {};
  const activeRing = ringId ?? dec.ringId ?? "none";
  const showRing = Boolean(dec.ringEnabled ?? true) && activeRing !== "none";
  const showFx = showEffects && Boolean(dec.effectEnabled ?? true) && Boolean(dec.effectId) && dec.effectId !== "none";
  const clip = shape === "hexagon";

  const inner = (
    <div
      className={cn(
        "relative grid h-full w-full place-items-center overflow-hidden bg-bg-soft",
        !clip && shapeClass[shape]
      )}
      style={{
        clipPath: clip ? hexClip() : undefined,
        background: bg || user?.avatarColor || "rgb(var(--bg-soft))",
        border: borderWidth && borderStyle !== "none" && borderColor
          ? `${borderWidth}px ${borderStyle === "double" ? "double" : borderStyle} ${borderColor}`
          : undefined,
        borderRadius: clip ? 0 : shape === "circle" ? "999px" : undefined,
      }}
    >
      {avatarSrc && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={avatarSrc}
          alt=""
          className="h-full w-full object-cover"
          loading="lazy"
          decoding="async"
          onLoad={() => markImageLoaded(avatarSrc)}
          onError={() => setFailed(true)}
          draggable={false}
        />
      ) : (
        <span
          className="font-serif font-semibold leading-none"
          style={{ fontSize: Math.max(10, size * 0.36), color: "#fffaf2" }}
        >
          {initials || "N"}
        </span>
      )}
    </div>
  );

  return (
    <span
      className={cn("relative inline-flex shrink-0", className)}
      style={{ width: size, height: size }}
    >
      {showFx ? (
        <EffectsLayer
          effectId={dec.effectId ?? "none"}
          color={dec.effectColor ?? "#e0b08d"}
          animated={dec.animations ?? true}
        />
      ) : null}
      {showRing ? (
        <FrameSvg
          ringId={activeRing}
          color={ringColor ?? dec.ringColor ?? "#c98f6b"}
          scale={dec.ringScale ?? 100}
          offsetX={dec.ringOffsetX ?? 0}
          offsetY={dec.ringOffsetY ?? 0}
        />
      ) : null}
      <span className="relative block h-full w-full" style={{ clipPath: clip ? hexClip() : undefined }}>
        {inner}
      </span>
    </span>
  );
}
