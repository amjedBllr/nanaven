"use client";

import React from "react";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  Circle,
  Copy,
  Eraser,
  Heart,
  Image as ImageIcon,
  Layers,
  Minus,
  Pencil,
  Square,
  Star,
  Trash2,
  Triangle,
  Type,
  Sparkles,
} from "lucide-react";
import type { CanvasElement, CanvasProject, CanvasShapeElement } from "@/lib/types";
import { stickers } from "@/lib/canvas-stickers";
import { StickerSvg } from "../sticker";
import { ColorField, Segmented, Select, Slider, Switch, Textarea } from "../ui";
import { cn } from "@/lib/utils";

export type Tool = "select" | "pan" | "image" | "text" | "draw" | "shape" | "sticker";

export interface EditorToolState {
  strokeColor: string;
  strokeWidth: number;
  strokeOpacity: number;
  eraser: boolean;
  shapeKind: CanvasShapeElement["shape"];
  shapeFill: string;
  shapeStroke: string;
  stickerColor: string;
}

export interface PanelProps {
  project: CanvasProject;
  elements: CanvasElement[];
  selected: CanvasElement | null;
  tool: Tool;
  toolState: EditorToolState;
  onToolState: (patch: Partial<EditorToolState>) => void;
  onPatch: (id: string, patch: Partial<CanvasElement>, history?: boolean) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onLayer: (id: string, dir: "front" | "forward" | "backward" | "back") => void;
  onSelect: (id: string | null) => void;
  onAddShape: (kind: CanvasShapeElement["shape"]) => void;
  onAddSticker: (id: string) => void;
  onSetTool: (tool: Tool) => void;
}

const shapeOptions: Array<{ kind: CanvasShapeElement["shape"]; label: string; icon: React.ReactNode }> = [
  { kind: "rect", label: "Rectangle", icon: <Square /> },
  { kind: "circle", label: "Circle", icon: <Circle /> },
  { kind: "line", label: "Line", icon: <Minus /> },
  { kind: "triangle", label: "Triangle", icon: <Triangle /> },
  { kind: "star", label: "Star", icon: <Star /> },
  { kind: "heart", label: "Heart", icon: <Heart /> },
];

const fontOptions = [
  { value: "Georgia, serif", label: "Fraunces Serif" },
  { value: "var(--font-serif), Georgia, serif", label: "Display Serif" },
  { value: "system-ui, sans-serif", label: "Clean Sans" },
  { value: "'Caveat', cursive", label: "Handwritten" },
  { value: "'Courier New', monospace", label: "Typewriter" },
];

const elementLabels: Record<CanvasElement["type"], string> = {
  image: "Image",
  text: "Text",
  drawing: "Drawing",
  shape: "Shape",
  sticker: "Sticker",
};

function LayerPanel({ elements, selectedId, onSelect, onLayer }: { elements: CanvasElement[]; selectedId: string | null; onSelect: (id: string) => void; onLayer: PanelProps["onLayer"] }) {
  const topFirst = [...elements].reverse();
  return (
    <div className="space-y-1.5">
      {topFirst.length === 0 ? (
        <p className="rounded-xl border border-dashed border-line px-3 py-4 text-center text-xs text-ink-soft">Elements you add will be listed here, top layer first.</p>
      ) : (
        topFirst.map((el) => {
          const label =
            el.type === "text" ? el.text.split("\n")[0].slice(0, 18) || "Text"
            : el.type === "sticker" ? `${el.sticker} sticker`
            : el.type === "shape" ? `${el.shape}`
            : elementLabels[el.type];
          return (
            <div
              key={el.id}
              className={cn(
                "flex items-center gap-1.5 rounded-xl border px-2 py-1.5 transition-colors",
                selectedId === el.id ? "border-primary bg-primary/10" : "border-line bg-surface hover:bg-hover"
              )}
            >
              <button type="button" onClick={() => onSelect(el.id)} className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs text-ink">
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-bg-soft text-ink-soft [&>svg]:h-3.5 [&>svg]:w-3.5">
                  {el.type === "text" ? <Type /> : el.type === "image" ? <ImageIcon /> : el.type === "drawing" ? <Pencil /> : el.type === "sticker" ? <Sparkles /> : <Square />}
                </span>
                <span className="truncate capitalize">{label}</span>
              </button>
              <button type="button" onClick={() => onLayer(el.id, "forward")} aria-label="Bring forward" className="grid h-7 w-7 place-items-center rounded-lg text-ink-soft hover:bg-surface hover:text-ink"><ChevronUp className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={() => onLayer(el.id, "backward")} aria-label="Send backward" className="grid h-7 w-7 place-items-center rounded-lg text-ink-soft hover:bg-surface hover:text-ink"><ChevronDown className="h-3.5 w-3.5" /></button>
            </div>
          );
        })
      )}
    </div>
  );
}

export function PropertiesPanel(props: PanelProps) {
  const { project, elements, selected, tool, toolState, onToolState, onPatch, onDelete, onDuplicate, onLayer, onSelect, onAddShape, onAddSticker } = props;

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {selected ? (
          <ElementControls {...props} el={selected} />
        ) : tool === "shape" ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-ink">Add a shape</p>
            <div className="grid grid-cols-3 gap-2">
              {shapeOptions.map((s) => (
                <button
                  key={s.kind}
                  type="button"
                  onClick={() => onAddShape(s.kind)}
                  className="flex flex-col items-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-3 text-[11px] font-medium text-ink-soft transition-colors hover:border-primary/50 hover:text-ink [&>svg]:h-5 [&>svg]:w-5"
                >
                  {s.icon}
                  {s.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-ink-soft">Click a shape to place it in the middle of the view. You can move and style it right after.</p>
          </div>
        ) : tool === "sticker" ? (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-ink">Stickers</p>
            <div className="grid grid-cols-4 gap-2">
              {stickers.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onAddSticker(s.id)}
                  title={s.name}
                  aria-label={`Add ${s.name} sticker`}
                  className="grid aspect-square place-items-center rounded-xl border border-line bg-surface p-2 text-ink transition-all hover:-translate-y-0.5 hover:border-primary/50"
                >
                  <StickerSvg id={s.id} color={toolState.stickerColor} className="h-full w-full" />
                </button>
              ))}
            </div>
            <ColorField label="Sticker color" value={toolState.stickerColor} onChange={(v) => onToolState({ stickerColor: v })} />
          </div>
        ) : tool === "draw" ? (
          <div className="space-y-4">
            <p className="text-sm font-semibold text-ink">Brush</p>
            <Segmented
              value={toolState.eraser ? "eraser" : "brush"}
              onChange={(v) => onToolState({ eraser: v === "eraser" })}
              options={[
                { value: "brush", label: <span className="inline-flex items-center gap-1.5"><Pencil className="h-3.5 w-3.5" /> Brush</span> },
                { value: "eraser", label: <span className="inline-flex items-center gap-1.5"><Eraser className="h-3.5 w-3.5" /> Eraser</span> },
              ]}
            />
            {toolState.eraser ? (
              <p className="rounded-xl bg-bg-soft px-3 py-2.5 text-xs text-ink-soft">Tap or drag over a drawing to erase it.</p>
            ) : (
              <>
                <ColorField label="Brush color" value={toolState.strokeColor} onChange={(v) => onToolState({ strokeColor: v })} />
                <Slider label="Brush size" value={toolState.strokeWidth} min={1} max={48} onChange={(v) => onToolState({ strokeWidth: v })} suffix="px" />
                <Slider label="Opacity" value={Math.round(toolState.strokeOpacity * 100)} min={10} max={100} onChange={(v) => onToolState({ strokeOpacity: v / 100 })} suffix="%" />
              </>
            )}
            <p className="text-xs text-ink-soft">Draw directly on the canvas. Select the drawing later to change its color or size.</p>
          </div>
        ) : tool === "text" ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">Add text</p>
            <p className="text-xs text-ink-soft">Tap anywhere on the canvas to place a new text box. You can then edit the words, font, size and color here.</p>
          </div>
        ) : tool === "image" ? (
          <div className="space-y-2">
            <p className="text-sm font-semibold text-ink">Add an image</p>
            <p className="text-xs text-ink-soft">Choose a picture from your device. It is placed in the center of the view and stored on this device.</p>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm font-semibold text-ink">Nothing selected</p>
            <p className="text-xs leading-relaxed text-ink-soft">Tap an element to edit it. Drag to move it. Use the handles to resize or rotate. Scroll to zoom, or pick the hand tool to pan.</p>
            <div className="rounded-xl bg-bg-soft p-3 text-xs text-ink-soft">
              <p className="font-semibold text-ink">{project.name}</p>
              <p className="mt-0.5">{project.width} × {project.height} px · {elements.length} element{elements.length === 1 ? "" : "s"}</p>
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-line p-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink-soft"><Layers className="h-3.5 w-3.5" /> Layers</p>
        <div className="max-h-44 overflow-y-auto pr-1">
          <LayerPanel elements={elements} selectedId={selected?.id ?? null} onSelect={onSelect} onLayer={onLayer} />
        </div>
      </div>
    </div>
  );
}

function ElementControls({ el, onPatch, onDelete, onDuplicate, onLayer, toolState, onToolState, onSetTool }: PanelProps & { el: CanvasElement }) {
  const patch = (p: Partial<CanvasElement>, history = true) => onPatch(el.id, p, history);
  const num = (v: number) => Math.round(v);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink">{elementLabels[el.type]}</p>
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => onDuplicate(el.id)} aria-label="Duplicate element" title="Duplicate" className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-hover hover:text-ink"><Copy className="h-4 w-4" /></button>
          <button type="button" onClick={() => onDelete(el.id)} aria-label="Delete element" title="Delete" className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-danger/10 hover:text-danger"><Trash2 className="h-4 w-4" /></button>
        </div>
      </div>

      {el.type === "text" ? (
        <>
          <div>
            <label htmlFor="el-text" className="mb-1.5 block text-sm text-ink">Text</label>
            <Textarea id="el-text" value={el.text} rows={3} onChange={(e) => patch({ text: e.target.value })} className="!min-h-[72px]" />
          </div>
          <label className="block space-y-1.5">
            <span className="text-sm text-ink">Font</span>
            <Select value={el.fontFamily} onChange={(e) => patch({ fontFamily: e.target.value })}>
              {fontOptions.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
            </Select>
          </label>
          <Slider label="Font size" value={el.fontSize} min={12} max={240} onChange={(v) => patch({ fontSize: v })} suffix="px" />
          <ColorField label="Text color" value={el.fill} onChange={(v) => patch({ fill: v }, false)} />
          <div className="space-y-1.5">
            <span className="text-sm text-ink">Alignment</span>
            <Segmented
              size="sm"
              value={el.align}
              onChange={(v) => patch({ align: v })}
              options={[
                { value: "left", label: "Left" },
                { value: "center", label: "Center" },
                { value: "right", label: "Right" },
              ]}
            />
          </div>
          <Switch checked={el.fontStyle.includes("italic")} onChange={(v) => patch({ fontStyle: v ? "italic" : "normal" })} label="Italic" />
        </>
      ) : null}

      {el.type === "image" ? (
        <div className="flex items-center gap-3 rounded-xl border border-line bg-surface p-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={el.src} alt="" className="h-14 w-14 rounded-lg object-cover" />
          <p className="text-xs text-ink-soft">Use the handles on the canvas to resize and rotate. Fine-tune below.</p>
        </div>
      ) : null}

      {el.type === "shape" ? (
        <>
          <div className="space-y-1.5">
            <span className="text-sm text-ink">Shape</span>
            <div className="grid grid-cols-6 gap-1.5">
              {shapeOptions.map((s) => (
                <button
                  key={s.kind}
                  type="button"
                  onClick={() => patch({ shape: s.kind } as Partial<CanvasShapeElement>)}
                  aria-label={`Change to ${s.label}`}
                  title={s.label}
                  className={cn(
                    "grid aspect-square place-items-center rounded-lg border transition-colors [&>svg]:h-4 [&>svg]:w-4",
                    el.shape === s.kind ? "border-primary bg-primary/10 text-primary" : "border-line bg-surface text-ink-soft hover:bg-hover"
                  )}
                >
                  {s.icon}
                </button>
              ))}
            </div>
          </div>
          <ColorField label="Fill color" value={el.fill} onChange={(v) => patch({ fill: v }, false)} />
          <ColorField label="Border color" value={el.stroke} onChange={(v) => patch({ stroke: v }, false)} />
          <Slider label="Border width" value={el.strokeWidth} min={0} max={24} onChange={(v) => patch({ strokeWidth: v }, false)} suffix="px" />
          {el.shape === "rect" ? <Slider label="Corner roundness" value={el.cornerRadius} min={0} max={Math.round(Math.min(el.width, el.height) / 2)} onChange={(v) => patch({ cornerRadius: v }, false)} suffix="px" /> : null}
        </>
      ) : null}

      {el.type === "sticker" ? (
        <>
          <ColorField label="Sticker color" value={el.color} onChange={(v) => patch({ color: v }, false)} />
          <div className="grid grid-cols-6 gap-1.5">
            {stickers.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => patch({ sticker: s.id })}
                aria-label={`Use ${s.name}`}
                title={s.name}
                className={cn("grid aspect-square place-items-center rounded-lg border p-1 transition-colors", el.sticker === s.id ? "border-primary bg-primary/10" : "border-line bg-surface hover:bg-hover")}
              >
                <StickerSvg id={s.id} color={el.color} className="h-full w-full" />
              </button>
            ))}
          </div>
        </>
      ) : null}

      {el.type === "drawing" ? (
        <>
          <ColorField label="Brush color" value={el.stroke} onChange={(v) => patch({ stroke: v }, false)} />
          <Slider label="Brush size" value={el.strokeWidth} min={1} max={48} onChange={(v) => patch({ strokeWidth: v }, false)} suffix="px" />
          <button
            type="button"
            onClick={() => { onToolState({ eraser: true }); onSetTool("draw"); }}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-hover"
          >
            <Eraser className="h-4 w-4" /> Switch to eraser
          </button>
        </>
      ) : null}

      {el.type !== "drawing" ? (
        <>
          <Slider label="Opacity" value={Math.round(el.opacity * 100)} min={5} max={100} onChange={(v) => patch({ opacity: v / 100 }, false)} suffix="%" />
          <Slider label="Rotation" value={num(el.rotation)} min={-180} max={180} onChange={(v) => patch({ rotation: v }, false)} suffix="°" />
          <div className="grid grid-cols-2 gap-3">
            <FieldNum label="Width" value={num(el.width)} onChange={(v) => patch({ width: Math.max(10, v) })} />
            <FieldNum label="Height" value={num(el.height)} onChange={(v) => patch({ height: Math.max(10, v) })} />
            <FieldNum label="Position X" value={num(el.x)} onChange={(v) => patch({ x: v })} />
            <FieldNum label="Position Y" value={num(el.y)} onChange={(v) => patch({ y: v })} />
          </div>
        </>
      ) : (
        <Slider label="Opacity" value={Math.round(el.opacity * 100)} min={5} max={100} onChange={(v) => patch({ opacity: v / 100 }, false)} suffix="%" />
      )}

      <div>
        <p className="mb-1.5 text-sm text-ink">Layer order</p>
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={() => onLayer(el.id, "front")} className="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-2 text-xs font-semibold text-ink hover:bg-hover"><ArrowUpToLine className="h-3.5 w-3.5" /> To front</button>
          <button type="button" onClick={() => onLayer(el.id, "forward")} className="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-2 text-xs font-semibold text-ink hover:bg-hover"><ChevronUp className="h-3.5 w-3.5" /> Forward</button>
          <button type="button" onClick={() => onLayer(el.id, "backward")} className="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-2 text-xs font-semibold text-ink hover:bg-hover"><ChevronDown className="h-3.5 w-3.5" /> Backward</button>
          <button type="button" onClick={() => onLayer(el.id, "back")} className="flex items-center justify-center gap-1.5 rounded-xl border border-line bg-surface px-2 py-2 text-xs font-semibold text-ink hover:bg-hover"><ArrowDownToLine className="h-3.5 w-3.5" /> To back</button>
        </div>
      </div>

      {el.type === "drawing" && toolState.eraser ? null : null}
    </div>
  );
}

function FieldNum({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <label className="block space-y-1">
      <span className="text-xs text-ink-soft">{label}</span>
      <input
        type="number"
        value={Number.isFinite(value) ? value : 0}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full rounded-xl border border-line bg-surface px-2.5 py-2 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/25"
      />
    </label>
  );
}
