"use client";

import { stickerMap } from "@/lib/canvas-stickers";

export function StickerSvg({
  id,
  color,
  className,
  stroke,
}: {
  id: string;
  color: string;
  className?: string;
  stroke?: boolean;
}) {
  const def = stickerMap[id] ?? stickerMap.star;
  const liney = def.id === "sprig";
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      {def.paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={liney ? "none" : color}
          stroke={liney || stroke ? color : undefined}
          strokeWidth={liney ? 6 : stroke ? 3 : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
