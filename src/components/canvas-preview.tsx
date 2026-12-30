"use client";

import React from "react";
import type { CanvasElement, CanvasProject } from "@/lib/types";
import { stickerMap } from "@/lib/canvas-stickers";

function rot(el: CanvasElement) {
  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  return el.rotation ? `rotate(${el.rotation} ${cx} ${cy})` : undefined;
}

function starPoints(cx: number, cy: number, rx: number, ry: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? 1 : 0.42;
    pts.push(`${(cx + Math.cos(angle) * rx * r).toFixed(2)},${(cy + Math.sin(angle) * ry * r).toFixed(2)}`);
  }
  return pts.join(" ");
}

export function ElementSvg({ el }: { el: CanvasElement }) {
  const { x, y, width: w, height: h } = el;
  const common = { opacity: el.opacity, transform: rot(el) };

  if (el.type === "image") {
    return (
      <image
        href={el.src}
        x={x}
        y={y}
        width={w}
        height={h}
        preserveAspectRatio="xMidYMid slice"
        {...common}
      />
    );
  }
  if (el.type === "text") {
    const anchor = el.align === "center" ? "middle" : el.align === "right" ? "end" : "start";
    const tx = el.align === "center" ? x + w / 2 : el.align === "right" ? x + w : x;
    const lines = el.text.split("\n");
    const lh = el.fontSize * 1.2;
    return (
      <text
        x={tx}
        y={y}
        fill={el.fill}
        fontSize={el.fontSize}
        fontFamily={el.fontFamily}
        fontWeight={el.fontStyle.includes("bold") ? 700 : 400}
        fontStyle={el.fontStyle.includes("italic") ? "italic" : "normal"}
        textAnchor={anchor}
        dominantBaseline="hanging"
        {...common}
      >
        {lines.map((line, i) => (
          <tspan key={i} x={tx} dy={i === 0 ? 0 : lh}>
            {line || " "}
          </tspan>
        ))}
      </text>
    );
  }
  if (el.type === "drawing") {
    const pts: string[] = [];
    for (let i = 0; i < el.points.length - 1; i += 2) {
      pts.push(`${el.points[i]},${el.points[i + 1]}`);
    }
    return (
      <polyline
        points={pts.join(" ")}
        fill="none"
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...common}
      />
    );
  }
  if (el.type === "shape") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    const fill = el.fill === "transparent" ? "none" : el.fill;
    const stroke = el.stroke === "transparent" || !el.strokeWidth ? "none" : el.stroke;
    const sp = { fill, stroke, strokeWidth: el.strokeWidth, ...common };
    if (el.shape === "rect") {
      return <rect x={x} y={y} width={w} height={h} rx={el.cornerRadius} ry={el.cornerRadius} {...sp} />;
    }
    if (el.shape === "circle") {
      return <ellipse cx={cx} cy={cy} rx={w / 2} ry={h / 2} {...sp} />;
    }
    if (el.shape === "line") {
      return <line x1={x} y1={cy} x2={x + w} y2={cy} stroke={el.stroke} strokeWidth={Math.max(1, el.strokeWidth)} strokeLinecap="round" opacity={el.opacity} transform={rot(el)} />;
    }
    if (el.shape === "triangle") {
      return <polygon points={`${cx},${y} ${x + w},${y + h} ${x},${y + h}`} {...sp} />;
    }
    if (el.shape === "star") {
      return <polygon points={starPoints(cx, cy, w / 2, h / 2)} {...sp} />;
    }
    if (el.shape === "heart") {
      return (
        <path
          d={`M${cx} ${y + h} C ${x - w * 0.05} ${y + h * 0.62} ${x} ${y + h * 0.34} ${x + w * 0.25} ${y + h * 0.24} C ${x + w * 0.4} ${y + h * 0.18} ${cx - w * 0.04} ${y + h * 0.06} ${cx} ${y + h * 0.2} C ${cx + w * 0.04} ${y + h * 0.06} ${x + w * 0.6} ${y + h * 0.18} ${x + w * 0.75} ${y + h * 0.24} C ${x + w} ${y + h * 0.34} ${x + w * 1.05} ${y + h * 0.62} ${cx} ${y + h} Z`}
          {...sp}
        />
      );
    }
    return null;
  }
  if (el.type === "sticker") {
    const cx = x + w / 2;
    const cy = y + h / 2;
    return (
      <g opacity={el.opacity} transform={el.rotation ? `rotate(${el.rotation} ${cx} ${cy})` : undefined}>
        <svg x={x} y={y} width={w} height={h} viewBox="0 0 100 100" overflow="visible">
          <StickerContent id={el.sticker} color={el.color} />
        </svg>
      </g>
    );
  }
  return null;
}

/** Renders any canvas project as scalable SVG. Stickers are handled separately below. */
export function CanvasPreview({ project, className }: { project: Pick<CanvasProject, "width" | "height" | "background" | "backgroundImage" | "elements">; className?: string }) {
  return (
    <svg
      viewBox={`0 0 ${project.width} ${project.height}`}
      className={className}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="Canvas preview"
    >
      <rect x="0" y="0" width={project.width} height={project.height} fill={project.background} />
      {project.backgroundImage ? (
        <image href={project.backgroundImage} x="0" y="0" width={project.width} height={project.height} preserveAspectRatio="xMidYMid slice" />
      ) : null}
      {project.elements.map((el) => {
        if (el.type === "sticker") {
          const cx = el.x + el.width / 2;
          const cy = el.y + el.height / 2;
          return (
            <g key={el.id} opacity={el.opacity} transform={el.rotation ? `rotate(${el.rotation} ${cx} ${cy})` : undefined}>
              <svg x={el.x} y={el.y} width={el.width} height={el.height} viewBox="0 0 100 100" overflow="visible">
                <StickerContent id={el.sticker} color={el.color} />
              </svg>
            </g>
          );
        }
        return <ElementSvg key={el.id} el={el} />;
      })}
    </svg>
  );
}

function StickerContent({ id, color }: { id: string; color: string }) {
  const def = stickerMap[id] ?? stickerMap.star;
  const liney = def.id === "sprig";
  return (
    <>
      {def.paths.map((d: string, i: number) => (
        <path
          key={i}
          d={d}
          fill={liney ? "none" : color}
          stroke={liney ? color : undefined}
          strokeWidth={liney ? 6 : undefined}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </>
  );
}
