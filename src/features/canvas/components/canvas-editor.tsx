"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Konva from "konva";
import { Stage, Layer, Rect, Image as KImage, Text as KText, Line, Shape as KShape, Transformer } from "react-konva";
import {
  ArrowLeft,
  Check,
  CloudUpload,
  Download,
  Frame,
  Hand,
  Image as ImageIcon,
  Loader2,
  Minus,
  Palette,
  Pencil,
  Plus,
  Redo2,
  Settings2,
  Shapes,
  Sparkles,
  SquareDashedMousePointer,
  Type,
  Undo2,
  X,
} from "lucide-react";
import type { CanvasDrawingElement, CanvasElement, CanvasProject, CanvasShapeElement } from "../model";
import { stickerMap } from "../stickers";
import { selectCanvasById } from "../selectors";
import { selectCurrentUser } from "@/features/profile";
import { selectHydrated, selectStorageError } from "@/store/app-slice";
import { useAppSelector, useAppStore } from "@/store";
import { cn, compressImage, downloadDataUrl, imageDims, isValidImage, uid } from "@/shared/lib/utils";
import { CanvasBackgroundDialog, CanvasSettingsDialog } from "./canvas-dialogs";
import { Button, ConfirmDialog, EmptyState, Tooltip } from "@/shared/ui";
import { PropertiesPanel, type EditorToolState, type Tool } from "./properties-panel";
import { useCanvasActions } from "../operations";
import { canvasesActions } from "../slice";
import { apiGet } from "@/shared/lib/api";
import { useToast } from "@/store/toasts-slice";

/** One saved change from another editor (or from the polling fallback). */
interface CanvasRemoteUpdate {
  updatedAt: string;
  actorId?: string;
  elements?: CanvasElement[];
  name?: string;
  width?: number;
  height?: number;
  background?: string;
  backgroundImage?: string | null;
}

/* ------------------------------ font helper ------------------------------ */
const fontCache = new Map<string, string>();
function resolveFont(fontFamily: string) {
  if (!fontFamily.includes("var(--font-")) return fontFamily;
  const cached = fontCache.get(fontFamily);
  if (cached) return cached;
  const el = document.createElement("span");
  el.style.position = "absolute";
  el.style.visibility = "hidden";
  el.style.fontFamily = fontFamily;
  document.body.appendChild(el);
  const resolved = getComputedStyle(el).fontFamily || fontFamily;
  el.remove();
  fontCache.set(fontFamily, resolved);
  return resolved;
}

/* ------------------------------ image hook ------------------------------ */
function useHtmlImage(src: string | null | undefined) {
  const [image, setImage] = useState<HTMLImageElement | undefined>(undefined);
  useEffect(() => {
    if (!src) {
      setImage(undefined);
      return;
    }
    let active = true;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (active) setImage(img);
    };
    img.onerror = () => {
      if (active) setImage(undefined);
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src]);
  return image;
}

/* ------------------------------ shape paths ------------------------------ */
function traceShape(ctx: CanvasRenderingContext2D, shape: CanvasShapeElement["shape"], w: number, h: number, radius: number) {
  const hw = w / 2;
  const hh = h / 2;
  ctx.beginPath();
  switch (shape) {
    case "rect": {
      const r = Math.max(0, Math.min(radius, hw, hh));
      ctx.moveTo(-hw + r, -hh);
      ctx.lineTo(hw - r, -hh);
      ctx.quadraticCurveTo(hw, -hh, hw, -hh + r);
      ctx.lineTo(hw, hh - r);
      ctx.quadraticCurveTo(hw, hh, hw - r, hh);
      ctx.lineTo(-hw + r, hh);
      ctx.quadraticCurveTo(-hw, hh, -hw, hh - r);
      ctx.lineTo(-hw, -hh + r);
      ctx.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
      ctx.closePath();
      break;
    }
    case "circle":
      ctx.ellipse(0, 0, hw, hh, 0, 0, Math.PI * 2);
      break;
    case "line":
      ctx.moveTo(-hw, 0);
      ctx.lineTo(hw, 0);
      break;
    case "triangle":
      ctx.moveTo(0, -hh);
      ctx.lineTo(hw, hh);
      ctx.lineTo(-hw, hh);
      ctx.closePath();
      break;
    case "star":
      for (let i = 0; i < 10; i++) {
        const a = (Math.PI / 5) * i - Math.PI / 2;
        const k = i % 2 === 0 ? 1 : 0.42;
        const px = Math.cos(a) * hw * k;
        const py = Math.sin(a) * hh * k;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      break;
    case "heart":
      ctx.moveTo(0, hh);
      ctx.bezierCurveTo(-hw * 1.15, hh * 0.35, -hw * 0.95, -hh * 0.75, -hw * 0.42, -hh * 0.55);
      ctx.bezierCurveTo(-hw * 0.18, -hh * 0.45, 0, -hh * 0.25, 0, -hh * 0.05);
      ctx.bezierCurveTo(0, -hh * 0.25, hw * 0.18, -hh * 0.45, hw * 0.42, -hh * 0.55);
      ctx.bezierCurveTo(hw * 0.95, -hh * 0.75, hw * 1.15, hh * 0.35, 0, hh);
      ctx.closePath();
      break;
  }
}

type AnyEvent = Konva.KonvaEventObject<Event>;

interface NodeProps {
  el: CanvasElement;
  draggable: boolean;
  listening: boolean;
  onSelect: (id: string) => void;
  onDragEnd: (e: AnyEvent, el: CanvasElement) => void;
  onTransformEnd: (e: AnyEvent, el: CanvasElement) => void;
  onErase?: (id: string) => void;
}

const SHARED = (el: CanvasElement) => ({
  name: el.id,
  x: el.x + el.width / 2,
  y: el.y + el.height / 2,
  rotation: el.rotation,
  opacity: el.opacity,
});

const ImageNode = memo(function ImageNode({ el, draggable, listening, onSelect, onDragEnd, onTransformEnd }: NodeProps) {
  const img = useHtmlImage(el.type === "image" ? el.src : null);
  if (el.type !== "image") return null;
  const s = SHARED(el);
  return (
    <KImage
      {...s}
      image={img}
      width={el.width}
      height={el.height}
      offsetX={el.width / 2}
      offsetY={el.height / 2}
      draggable={draggable}
      listening={listening}
      onClick={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onTap={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onDragEnd={(e) => onDragEnd(e, el)}
      onTransformEnd={(e) => onTransformEnd(e, el)}
    />
  );
});

const TextNode = memo(function TextNode({ el, draggable, listening, onSelect, onDragEnd, onTransformEnd }: NodeProps) {
  if (el.type !== "text") return null;
  const s = SHARED(el);
  return (
    <KText
      {...s}
      text={el.text}
      width={el.width}
      height={el.height}
      fontSize={el.fontSize}
      fontFamily={resolveFont(el.fontFamily)}
      fontStyle={el.fontStyle}
      fill={el.fill}
      align={el.align}
      wrap="word"
      offsetX={el.width / 2}
      offsetY={el.height / 2}
      draggable={draggable}
      listening={listening}
      onClick={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onTap={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onDragEnd={(e) => onDragEnd(e, el)}
      onTransformEnd={(e) => onTransformEnd(e, el)}
    />
  );
});

const DrawingNode = memo(function DrawingNode({ el, draggable, listening, onSelect, onDragEnd, onTransformEnd, onErase }: NodeProps) {
  if (el.type !== "drawing") return null;
  const s = SHARED(el);
  return (
    <Line
      {...s}
      points={el.points}
      stroke={el.stroke}
      strokeWidth={el.strokeWidth}
      lineCap="round"
      lineJoin="round"
      hitStrokeWidth={Math.max(24, el.strokeWidth)}
      draggable={draggable}
      listening={listening}
      onClick={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onTap={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onMouseDown={(e) => { if (onErase) { e.cancelBubble = true; onErase(el.id); } }}
      onTouchStart={(e) => { if (onErase) { e.cancelBubble = true; onErase(el.id); } }}
      onDragEnd={(e) => onDragEnd(e, el)}
      onTransformEnd={(e) => onTransformEnd(e, el)}
    />
  );
});

const ShapeNode = memo(function ShapeNode({ el, draggable, listening, onSelect, onDragEnd, onTransformEnd }: NodeProps) {
  if (el.type !== "shape") return null;
  const s = SHARED(el);
  return (
    <KShape
      {...s}
      width={el.width}
      height={el.height}
      draggable={draggable}
      listening={listening}
      onClick={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onTap={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onDragEnd={(e) => onDragEnd(e, el)}
      onTransformEnd={(e) => onTransformEnd(e, el)}
      sceneFunc={(context, shape) => {
        const ctx = (context as unknown as { _context: CanvasRenderingContext2D })._context;
        const w = shape.width();
        const h = shape.height();
        ctx.save();
        traceShape(ctx, el.shape, w, h, el.cornerRadius);
        if (el.shape !== "line" && el.fill && el.fill !== "transparent") {
          ctx.fillStyle = el.fill;
          ctx.fill();
        }
        if (el.strokeWidth > 0 && el.stroke && el.stroke !== "transparent") {
          ctx.strokeStyle = el.stroke;
          ctx.lineWidth = el.strokeWidth;
          ctx.lineCap = "round";
          ctx.lineJoin = "round";
          ctx.stroke();
        }
        ctx.restore();
      }}
      hitFunc={(context, shape) => {
        const w = shape.width();
        const h = shape.height();
        context.beginPath();
        context.rect(-w / 2, -h / 2, w, h);
        context.closePath();
        context.fillStrokeShape(shape);
      }}
    />
  );
});

const StickerNode = memo(function StickerNode({ el, draggable, listening, onSelect, onDragEnd, onTransformEnd }: NodeProps) {
  if (el.type !== "sticker") return null;
  const s = SHARED(el);
  const def = stickerMap[el.sticker] ?? stickerMap.star;
  const liney = el.sticker === "sprig";
  return (
    <KShape
      {...s}
      width={el.width}
      height={el.height}
      draggable={draggable}
      listening={listening}
      onClick={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onTap={(e) => { e.cancelBubble = true; onSelect(el.id); }}
      onDragEnd={(e) => onDragEnd(e, el)}
      onTransformEnd={(e) => onTransformEnd(e, el)}
      sceneFunc={(context, shape) => {
        const ctx = (context as unknown as { _context: CanvasRenderingContext2D })._context;
        const w = shape.width();
        const h = shape.height();
        ctx.save();
        ctx.scale(w / 100, h / 100);
        ctx.translate(-50, -50);
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        for (const d of def.paths) {
          const path = new Path2D(d);
          if (liney) {
            ctx.strokeStyle = el.color;
            ctx.lineWidth = 6;
            ctx.stroke(path);
          } else {
            ctx.fillStyle = el.color;
            ctx.fill(path);
          }
        }
        ctx.restore();
      }}
      hitFunc={(context, shape) => {
        const w = shape.width();
        const h = shape.height();
        context.beginPath();
        context.rect(-w / 2, -h / 2, w, h);
        context.closePath();
        context.fillStrokeShape(shape);
      }}
    />
  );
});

/* -------------------------------- Editor -------------------------------- */
export default function CanvasEditor({ projectId }: { projectId: string }) {
  const router = useRouter();
  const hydrated = useAppSelector(selectHydrated);
  const project = useAppSelector((s) => selectCanvasById(s, projectId));
  const currentUser = useAppSelector(selectCurrentUser);
  const storageError = useAppSelector(selectStorageError);
  const { updateCanvas } = useCanvasActions();
  const { toast } = useToast();
  const store = useAppStore();

  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const titleInputRef = useRef<HTMLInputElement>(null);

  const [size, setSize] = useState({ w: 0, h: 0 });
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.5);
  const [tool, setTool] = useState<Tool>("select");
  const [elements, setElements] = useState<CanvasElement[]>(project?.elements ?? []);
  const elementsRef = useRef<CanvasElement[]>(elements);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = useMemo(() => elements.find((e) => e.id === selectedId) ?? null, [elements, selectedId]);
  const [title, setTitle] = useState(project?.name ?? "");
  const [saveState, setSaveState] = useState<"saved" | "saving" | "unsaved">("saved");
  const saveStateRef = useRef(saveState);
  saveStateRef.current = saveState;
  const [bgDialogOpen, setBgDialogOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [spaceDown, setSpaceDown] = useState(false);
  const [sheetDismissed, setSheetDismissed] = useState(false);
  const [toolState, setToolState] = useState<EditorToolState>({
    strokeColor: "#b0764f",
    strokeWidth: 6,
    strokeOpacity: 0.95,
    eraser: false,
    shapeKind: "rect",
    shapeFill: "#e6cba8",
    shapeStroke: "#b0764f",
    stickerColor: "#c98f6b",
  });

  // history
  const pastRef = useRef<CanvasElement[][]>([]);
  const futureRef = useRef<CanvasElement[][]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);
  const dirtyRef = useRef(false);
  const initedRef = useRef(false);
  const saveTimer = useRef<number | null>(null);
  const updateCanvasRef = useRef(updateCanvas);
  updateCanvasRef.current = updateCanvas;
  /** Newest remote update that arrived while local edits were not saved yet. */
  const pendingRemoteRef = useRef<CanvasRemoteUpdate | null>(null);

  // load the saved canvas once hydration is done (or when the project id changes)
  useEffect(() => {
    if (!hydrated) return;
    const p = selectCanvasById(store.getState(), projectId);
    if (!p) return;
    setElements(p.elements);
    elementsRef.current = p.elements;
    setSelectedId(null);
    setTitle(p.name);
    setSaveState("saved");
    dirtyRef.current = false;
    pastRef.current = [];
    futureRef.current = [];
    setCanUndo(false);
    setCanRedo(false);
    pendingRemoteRef.current = null;
    initedRef.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, projectId]);

  const bgImage = useHtmlImage(project?.backgroundImage ?? null);

  /* ------------------------------ history ops ------------------------------ */
  const apply = useCallback((updater: CanvasElement[] | ((prev: CanvasElement[]) => CanvasElement[]), history = true) => {
    const prev = elementsRef.current;
    const next = typeof updater === "function" ? updater(prev) : updater;
    if (next === prev) return;
    if (history) {
      pastRef.current.push(prev);
      if (pastRef.current.length > 60) pastRef.current.shift();
      futureRef.current = [];
    }
    elementsRef.current = next;
    setElements(next);
    setCanUndo(pastRef.current.length > 0);
    setCanRedo(futureRef.current.length > 0);
    dirtyRef.current = true;
    setSaveState("unsaved");
  }, []);

  const undo = useCallback(() => {
    const past = pastRef.current;
    if (!past.length) return;
    const prev = past.pop() as CanvasElement[];
    futureRef.current.push(elementsRef.current);
    elementsRef.current = prev;
    setElements(prev);
    setCanUndo(past.length > 0);
    setCanRedo(true);
    dirtyRef.current = true;
    setSaveState("unsaved");
  }, []);

  const redo = useCallback(() => {
    const future = futureRef.current;
    if (!future.length) return;
    const next = future.pop() as CanvasElement[];
    pastRef.current.push(elementsRef.current);
    elementsRef.current = next;
    setElements(next);
    setCanRedo(future.length > 0);
    setCanUndo(true);
    dirtyRef.current = true;
    setSaveState("unsaved");
  }, []);

  /* -------------------------------- real time -------------------------------- */
  /** Apply an edit from another collaborator. Never overwrites unsaved local work. */
  const applyRemoteUpdate = useCallback(
    (update: CanvasRemoteUpdate) => {
      if (!update.updatedAt) return;
      const current = selectCanvasById(store.getState(), projectId);
      if (!current) return;
      if (+new Date(update.updatedAt) <= +new Date(current.updatedAt)) return;
      if (dirtyRef.current || saveStateRef.current === "saving") {
        pendingRemoteRef.current = update;
        return;
      }
      const nextElements = Array.isArray(update.elements) ? update.elements : current.elements;
      elementsRef.current = nextElements;
      setElements(nextElements);
      setSelectedId((cur) => (cur && nextElements.some((el) => el.id === cur) ? cur : null));
      if (typeof update.name === "string" && document.activeElement !== titleInputRef.current) {
        setTitle(update.name);
      }
      pastRef.current = [];
      futureRef.current = [];
      setCanUndo(false);
      setCanRedo(false);
      store.dispatch(
        canvasesActions.replaceCanvas({
          ...current,
          name: typeof update.name === "string" ? update.name : current.name,
          width: typeof update.width === "number" ? update.width : current.width,
          height: typeof update.height === "number" ? update.height : current.height,
          background: typeof update.background === "string" ? update.background : current.background,
          backgroundImage:
            update.backgroundImage !== undefined ? update.backgroundImage : current.backgroundImage,
          elements: nextElements,
          updatedAt: update.updatedAt,
        })
      );
    },
    [projectId, store]
  );

  /* ------------------------------ persistence ------------------------------ */
  const flushSave = useCallback(() => {
    if (!dirtyRef.current) return;
    dirtyRef.current = false;
    updateCanvasRef.current(projectId, { elements: elementsRef.current });
  }, [projectId]);

  // debounce autosave
  useEffect(() => {
    if (!dirtyRef.current) return;
    if (saveTimer.current) window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      dirtyRef.current = false;
      saveStateRef.current = "saving";
      setSaveState("saving");
      void updateCanvasRef.current(projectId, { elements: elementsRef.current }).then((ok) => {
        saveStateRef.current = "saved";
        setSaveState("saved");
        if (!ok) return;
        // Apply a newer remote edit that arrived while this save was in flight.
        const pending = pendingRemoteRef.current;
        pendingRemoteRef.current = null;
        if (pending) applyRemoteUpdate(pending);
      });
    }, 700);
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
    };
  }, [elements, projectId, applyRemoteUpdate]);

  // Real-time sync: Server-Sent Events for instant edits, light polling as a fallback.
  useEffect(() => {
    if (!hydrated || !project) return;
    let disposed = false;
    let pollTimer: number | null = null;
    let es: EventSource | null = null;

    const handle = (update: CanvasRemoteUpdate) => {
      if (disposed) return;
      if (update.actorId && update.actorId === currentUser.id) return;
      applyRemoteUpdate(update);
    };

    const stopPolling = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const startPolling = () => {
      if (pollTimer !== null) return;
      pollTimer = window.setInterval(() => {
        void (async () => {
          try {
            const fresh = await apiGet<CanvasProject>(`/canvases/${projectId}`);
            if (disposed) return;
            handle({
              updatedAt: fresh.updatedAt,
              actorId: "",
              elements: fresh.elements,
              name: fresh.name,
              width: fresh.width,
              height: fresh.height,
              background: fresh.background,
              backgroundImage: fresh.backgroundImage,
            });
          } catch {
            // Keep the editor usable when the network is away.
          }
        })();
      }, 5000);
    };

    try {
      es = new EventSource(`/api/canvases/${projectId}/stream`);
      es.onopen = () => stopPolling();
      es.addEventListener("canvas", (event) => {
        try {
          handle(JSON.parse((event as MessageEvent).data) as CanvasRemoteUpdate);
        } catch {
          // Ignore a malformed event and wait for the next one.
        }
      });
      es.onerror = () => {
        // EventSource reconnects on its own; polling covers blocked streams.
        startPolling();
      };
    } catch {
      startPolling();
    }

    return () => {
      disposed = true;
      es?.close();
      stopPolling();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, project?.id, projectId, currentUser.id, applyRemoteUpdate]);

  // flush on unmount
  useEffect(() => {
    return () => {
      if (saveTimer.current) window.clearTimeout(saveTimer.current);
      if (dirtyRef.current) {
        dirtyRef.current = false;
        updateCanvasRef.current(projectId, { elements: elementsRef.current });
      }
    };
  }, [projectId]);

  // beforeunload warning
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, []);

  /* ------------------------------ sizing & view ------------------------------ */
  useEffect(() => {
    const box = containerRef.current;
    if (!box) return;
    const update = () => setSize({ w: Math.max(1, box.clientWidth), h: Math.max(1, box.clientHeight) });
    update();
    const ro = new ResizeObserver(update);
    ro.observe(box);
    return () => ro.disconnect();
  }, [hydrated, project?.id]);

  const projectW = project?.width ?? 1080;
  const projectH = project?.height ?? 1080;

  const fitView = useCallback(() => {
    const box = containerRef.current;
    if (!box) return;
    const cw = box.clientWidth;
    const ch = box.clientHeight;
    const pad = cw < 500 ? 24 : 48;
    const z = Math.max(0.05, Math.min((cw - pad * 2) / projectW, (ch - pad * 2) / projectH, 1.4));
    setZoom(z);
    setPan({ x: (cw - projectW * z) / 2, y: (ch - projectH * z) / 2 });
  }, [projectW, projectH]);

  useEffect(() => {
    if (!hydrated || !project || initedRef.current || size.w < 10 || size.h < 10) return;
    initedRef.current = true;
    fitView();
  }, [hydrated, project, size.w, size.h, fitView]);

  const zoomAt = useCallback((nextZoom: number, anchorX: number, anchorY: number) => {
    const z = Math.max(0.08, Math.min(4, nextZoom));
    setPan((p) => {
      const cx = (anchorX - p.x) / zoom;
      const cy = (anchorY - p.y) / zoom;
      return { x: anchorX - cx * z, y: anchorY - cy * z };
    });
    setZoom(z);
  }, [zoom]);

  const zoomBy = (factor: number) => zoomAt(zoom * factor, size.w / 2, size.h / 2);

  const contentPointer = useCallback((): { x: number; y: number } => {
    const stage = stageRef.current;
    if (!stage) return { x: 0, y: 0 };
    const p = stage.getPointerPosition() ?? { x: 0, y: 0 };
    return { x: (p.x - stage.x()) / stage.scaleX(), y: (p.y - stage.y()) / stage.scaleY() };
  }, []);

  const viewCenter = useCallback((): { x: number; y: number } => {
    const box = containerRef.current;
    const cw = box?.clientWidth ?? 800;
    const ch = box?.clientHeight ?? 600;
    return { x: (cw / 2 - pan.x) / zoom, y: (ch / 2 - pan.y) / zoom };
  }, [pan, zoom]);

  /* ------------------------------ element ops ------------------------------ */
  const patchElement = useCallback(
    (id: string, patch: Partial<CanvasElement>, history = true) => {
      apply(
        (prev) =>
          prev.map((el) => {
            if (el.id !== id) return el;
            const p = patch as { text?: string; fontSize?: number; width?: number; shape?: CanvasShapeElement["shape"] };
            const merged = { ...el, ...patch } as CanvasElement;
            if (merged.type === "text" && (p.text !== undefined || p.fontSize !== undefined || p.width !== undefined)) {
              const lines = merged.text.split("\n").length;
              merged.height = Math.max(28, lines * merged.fontSize * 1.2 + 10);
            }
            if (merged.type === "shape" && p.shape === "line") {
              merged.height = Math.max(8, merged.height);
            }
            return merged;
          }),
        history
      );
    },
    [apply]
  );

  const deleteElement = useCallback(
    (id: string) => {
      apply((prev) => prev.filter((el) => el.id !== id));
      setSelectedId((cur) => (cur === id ? null : cur));
    },
    [apply]
  );

  const duplicateElement = useCallback(
    (id: string) => {
      const src = elementsRef.current.find((el) => el.id === id);
      if (!src) return;
      const copy: CanvasElement = { ...src, id: uid("el"), x: src.x + 26, y: src.y + 26 };
      if (copy.type === "drawing") copy.points = [...copy.points];
      apply((prev) => [...prev, copy]);
      setSelectedId(copy.id);
    },
    [apply]
  );

  const layerOp = useCallback(
    (id: string, dir: "front" | "forward" | "backward" | "back") => {
      apply((prev) => {
        const idx = prev.findIndex((el) => el.id === id);
        if (idx < 0) return prev;
        const next = [...prev];
        const [item] = next.splice(idx, 1);
        let target = idx;
        if (dir === "front") target = next.length;
        else if (dir === "back") target = 0;
        else if (dir === "forward") target = Math.min(next.length, idx + 1);
        else target = Math.max(0, idx - 1);
        if (target === idx) return prev;
        next.splice(target, 0, item);
        return next;
      });
    },
    [apply]
  );

  const addElement = useCallback(
    (el: CanvasElement, select = true) => {
      apply((prev) => [...prev, el]);
      if (select) setSelectedId(el.id);
    },
    [apply]
  );

  /* ------------------------------ node events ------------------------------ */
  const handleSelect = useCallback(
    (id: string) => {
      if (tool === "select") setSelectedId(id);
    },
    [tool]
  );

  const handleDragEnd = useCallback(
    (e: AnyEvent, el: CanvasElement) => {
      const node = e.target;
      const nx = node.x() - el.width / 2;
      const ny = node.y() - el.height / 2;
      apply((prev) => prev.map((x) => (x.id === el.id ? { ...x, x: nx, y: ny } : x)));
    },
    [apply]
  );

  const handleTransformEnd = useCallback(
    (e: AnyEvent, el: CanvasElement) => {
      const node = e.target;
      const sx = node.scaleX();
      const sy = node.scaleY();
      const newW = Math.max(12, el.width * sx);
      const newH = Math.max(12, el.height * sy);
      const cx = node.x();
      const cy = node.y();
      const rotation = Math.round(node.rotation());
      node.scaleX(1);
      node.scaleY(1);
      const patch: Partial<CanvasElement> = {
        x: cx - newW / 2,
        y: cy - newH / 2,
        width: newW,
        height: newH,
        rotation,
      };
      if (el.type === "drawing") {
        const pts: number[] = [];
        for (let i = 0; i < el.points.length - 1; i += 2) {
          pts.push(el.points[i] * sx, el.points[i + 1] * sy);
        }
        (patch as Partial<CanvasDrawingElement>).points = pts;
      }
      apply((prev) => prev.map((x) => (x.id === el.id ? ({ ...x, ...patch } as CanvasElement) : x)));
    },
    [apply]
  );

  // attach transformer
  useEffect(() => {
    const tr = trRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;
    if (!selectedId) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }
    const node = stage.findOne((n: Konva.Node) => n.name() === selectedId);
    if (node) {
      tr.nodes([node]);
      tr.forceUpdate();
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedId, elements, tool]);

  /* ------------------------------ tools ------------------------------ */
  const handleToolSelect = (next: Tool) => {
    if (next === "image") {
      setTool("image");
      fileRef.current?.click();
      return;
    }
    setTool(next);
    if (next !== "select" && next !== "pan") setSelectedId(null);
    if (next === "draw") setToolState((s) => ({ ...s, eraser: false }));
    setSheetDismissed(false);
  };

  const onPickImage = async (file: File | undefined) => {
    if (!file) return;
    if (!isValidImage(file)) {
      toast("Choose an image under 8 MB.", "error");
      setTool("select");
      return;
    }
    try {
      const data = await compressImage(file, 1200, 0.82);
      const dims = await imageDims(data);
      const maxSide = 460;
      const scale = Math.min(1, maxSide / Math.max(dims.width, dims.height));
      const w = Math.round(dims.width * scale);
      const h = Math.round(dims.height * scale);
      const c = viewCenter();
      addElement({
        id: uid("el"),
        type: "image",
        src: data,
        x: c.x - w / 2,
        y: c.y - h / 2,
        width: w,
        height: h,
        rotation: 0,
        opacity: 1,
      });
      setTool("select");
    } catch {
      toast("Could not read that image.", "error");
      setTool("select");
    }
  };

  const addShape = (kind: CanvasShapeElement["shape"]) => {
    const c = viewCenter();
    const w = kind === "line" ? 320 : kind === "rect" ? 280 : 230;
    const h = kind === "line" ? 8 : kind === "rect" ? 190 : kind === "heart" ? 210 : 230;
    const isLine = kind === "line";
    addElement({
      id: uid("el"),
      type: "shape",
      shape: kind,
      x: c.x - w / 2,
      y: c.y - h / 2,
      width: w,
      height: h,
      rotation: 0,
      opacity: 1,
      fill: isLine ? "transparent" : toolState.shapeFill,
      stroke: toolState.shapeStroke,
      strokeWidth: 3,
      cornerRadius: 18,
    });
    setTool("select");
  };

  const addSticker = (id: string) => {
    const c = viewCenter();
    const s = 170;
    addElement({
      id: uid("el"),
      type: "sticker",
      sticker: id,
      color: toolState.stickerColor,
      x: c.x - s / 2,
      y: c.y - s / 2,
      width: s,
      height: s,
      rotation: 0,
      opacity: 1,
    });
    setTool("select");
  };

  /* ------------------------------ stage pointer ------------------------------ */
  // The live stroke preview is drawn on its own Konva layer, outside the React
  // tree. Pointer moves only touch that Konva node (batched with
  // requestAnimationFrame), so the editor and all canvas nodes do not re-render
  // while the user draws.
  const draftRef = useRef<number[]>([]);
  const drawingRef = useRef(false);
  const draftRafRef = useRef<number | null>(null);
  const previewLayerRef = useRef<Konva.Layer | null>(null);
  const previewLineRef = useRef<Konva.Line | null>(null);

  const stageMounted = hydrated && Boolean(project) && size.w > 0 && size.h > 0;
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !stageMounted) return;
    const layer = new Konva.Layer({ listening: false });
    const line = new Konva.Line({
      points: [],
      stroke: toolState.strokeColor,
      strokeWidth: toolState.strokeWidth,
      opacity: toolState.strokeOpacity,
      lineCap: "round",
      lineJoin: "round",
      listening: false,
    });
    layer.add(line);
    stage.add(layer);
    previewLayerRef.current = layer;
    previewLineRef.current = line;
    return () => {
      if (draftRafRef.current !== null) cancelAnimationFrame(draftRafRef.current);
      draftRafRef.current = null;
      previewLineRef.current = null;
      previewLayerRef.current = null;
      layer.destroy();
    };
    // Recreate the preview layer only when the stage itself is (re)mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageMounted, projectId]);

  // Keep the preview line style in sync with the brush settings between strokes.
  useEffect(() => {
    const line = previewLineRef.current;
    if (!line || drawingRef.current) return;
    line.stroke(toolState.strokeColor);
    line.strokeWidth(toolState.strokeWidth);
    line.opacity(toolState.strokeOpacity);
    previewLayerRef.current?.batchDraw();
  }, [toolState.strokeColor, toolState.strokeWidth, toolState.strokeOpacity]);

  const onBackgroundDown = (e: AnyEvent) => {
    if (tool === "select" && !spaceDown) {
      setSelectedId(null);
      return;
    }
    if (tool === "text") {
      e.cancelBubble = true;
      const p = contentPointer();
      const w = 420;
      const h = 66;
      addElement({
        id: uid("el"),
        type: "text",
        text: "Write something",
        x: p.x - w / 2 + 30,
        y: p.y - h / 2,
        width: w,
        height: h,
        rotation: 0,
        opacity: 1,
        fontSize: 44,
        fontFamily: "Georgia, serif",
        fill: "#43372c",
        align: "left",
        fontStyle: "normal",
      });
      setTool("select");
      return;
    }
    if (tool === "draw" && !toolState.eraser) {
      e.cancelBubble = true;
      const p = contentPointer();
      drawingRef.current = true;
      draftRef.current = [p.x, p.y];
      const line = previewLineRef.current;
      if (line) {
        line.stroke(toolState.strokeColor);
        line.strokeWidth(toolState.strokeWidth);
        line.opacity(toolState.strokeOpacity);
        line.points(draftRef.current);
        previewLayerRef.current?.batchDraw();
      }
    }
  };

  const schedulePreviewDraw = () => {
    if (draftRafRef.current !== null) return;
    draftRafRef.current = requestAnimationFrame(() => {
      draftRafRef.current = null;
      const line = previewLineRef.current;
      if (!line) return;
      line.points(draftRef.current);
      previewLayerRef.current?.batchDraw();
    });
  };

  const onStageMove = () => {
    if (!drawingRef.current) return;
    const p = contentPointer();
    const pts = draftRef.current;
    const lx = pts[pts.length - 2];
    const ly = pts[pts.length - 1];
    if (Math.hypot(p.x - lx, p.y - ly) < 1.5) return;
    pts.push(p.x, p.y);
    schedulePreviewDraw();
  };

  const clearPreview = () => {
    if (draftRafRef.current !== null) {
      cancelAnimationFrame(draftRafRef.current);
      draftRafRef.current = null;
    }
    const line = previewLineRef.current;
    if (line) line.points([]);
    previewLayerRef.current?.batchDraw();
  };

  const finishStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const pts = draftRef.current;
    draftRef.current = [];
    clearPreview();
    if (pts.length < 2) return;
    if (pts.length === 2) pts.push(pts[0] + 0.5, pts[1] + 0.5);
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (let i = 0; i < pts.length; i += 2) {
      minX = Math.min(minX, pts[i]);
      maxX = Math.max(maxX, pts[i]);
      minY = Math.min(minY, pts[i + 1]);
      maxY = Math.max(maxY, pts[i + 1]);
    }
    const w = Math.max(4, maxX - minX);
    const h = Math.max(4, maxY - minY);
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;
    const local: number[] = [];
    for (let i = 0; i < pts.length; i += 2) local.push(pts[i] - cx, pts[i + 1] - cy);
    addElement(
      {
        id: uid("el"),
        type: "drawing",
        points: local,
        stroke: toolState.strokeColor,
        strokeWidth: toolState.strokeWidth,
        x: minX,
        y: minY,
        width: w,
        height: h,
        rotation: 0,
        opacity: toolState.strokeOpacity,
      },
      false
    );
  };

  /* ------------------------------ keyboard ------------------------------ */
  useEffect(() => {
    const isTyping = (t: EventTarget | null) => {
      const el = t as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" && !isTyping(e.target)) {
        e.preventDefault();
        setSpaceDown(true);
        return;
      }
      if (isTyping(e.target)) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        if (selectedId) duplicateElement(selectedId);
        return;
      }
      if (mod && e.key.toLowerCase() === "s") {
        e.preventDefault();
        flushSave();
        toast("Canvas saved.");
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId) {
          e.preventDefault();
          deleteElement(selectedId);
        }
        return;
      }
      if (e.key === "Escape") {
        setSelectedId(null);
        setTool("select");
        return;
      }
      if (selectedId && e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        const el = elementsRef.current.find((x) => x.id === selectedId);
        if (el) patchElement(selectedId, { x: el.x + dx, y: el.y + dy }, false);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpaceDown(false);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [selectedId, undo, redo, duplicateElement, deleteElement, flushSave, patchElement, toast]);

  /* ------------------------------ export ------------------------------ */
  const exportPng = () => {
    const stage = stageRef.current;
    if (!stage || !project) return;
    const tr = trRef.current;
    const prev = {
      w: stage.width(),
      h: stage.height(),
      x: stage.x(),
      y: stage.y(),
      sx: stage.scaleX(),
      sy: stage.scaleY(),
    };
    try {
      if (tr) {
        tr.visible(false);
        tr.nodes([]);
      }
      stage.size({ width: project.width, height: project.height });
      stage.position({ x: 0, y: 0 });
      stage.scale({ x: 1, y: 1 });
      stage.batchDraw();
      const uri = stage.toDataURL({ pixelRatio: 1, mimeType: "image/png" });
      const slug = (title || "canvas").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "canvas";
      downloadDataUrl(uri, `${slug}.png`);
      toast("Canvas exported as PNG.");
    } catch {
      toast("Export failed. A web image may be blocking it. Try local images.", "error");
    } finally {
      stage.size({ width: prev.w, height: prev.h });
      stage.position({ x: prev.x, y: prev.y });
      stage.scale({ x: prev.sx, y: prev.sy });
      if (tr) tr.visible(true);
      stage.batchDraw();
      if (selectedId && stageRef.current) {
        const node = stage.findOne((n: Konva.Node) => n.name() === selectedId);
        if (node) {
          tr?.nodes([node]);
          tr?.forceUpdate();
        }
      }
      stage.batchDraw();
    }
  };

  /* ------------------------------ render ------------------------------ */
  if (!hydrated) {
    return (
      <div className="grid h-dvh place-items-center bg-bg-soft">
        <Loader2 className="h-6 w-6 nv-spin text-primary" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="grid min-h-dvh place-items-center bg-bg p-6">
        <EmptyState
          icon={<Frame />}
          title="This canvas is not here"
          description="It may have been deleted, or the link may be wrong."
          action={<Button onClick={() => router.push("/canvas")}><ArrowLeft className="h-4 w-4" /> Back to Canvas</Button>}
        />
      </div>
    );
  }

  const ownCanvas = project.ownerId === currentUser.id;

  const commitTitle = () => {
    const next = title.trim();
    if (next.length < 2) {
      setTitle(project.name);
      toast("Canvas names need at least 2 characters.", "error");
      return;
    }
    if (next !== project.name) {
      updateCanvas(project.id, { name: next });
      toast("Canvas renamed.");
    }
  };

  const nodeProps = (el: CanvasElement): NodeProps => {
    const eraserMode = tool === "draw" && toolState.eraser;
    const isDrawing = el.type === "drawing";
    return {
      el,
      draggable: tool === "select" && !spaceDown,
      listening: eraserMode ? isDrawing : tool !== "draw",
      onSelect: handleSelect,
      onDragEnd: handleDragEnd,
      onTransformEnd: handleTransformEnd,
      onErase: eraserMode ? deleteElement : undefined,
    };
  };

  const panelProps = {
    project,
    elements,
    selected,
    tool,
    toolState,
    onToolState: (patch: Partial<EditorToolState>) => setToolState((s) => ({ ...s, ...patch })),
    onPatch: patchElement,
    onDelete: deleteElement,
    onDuplicate: duplicateElement,
    onLayer: layerOp,
    onSelect: (id: string | null) => setSelectedId(id),
    onAddShape: addShape,
    onAddSticker: addSticker,
    onSetTool: (t: Tool) => setTool(t),
  };

  const showMobileSheet = !sheetDismissed && (selected !== null || (tool !== "select" && tool !== "pan"));
  const saveLabel = storageError
    ? "Not saved"
    : saveState === "saved"
    ? "Saved"
    : saveState === "saving"
    ? "Saving…"
    : "Unsaved changes";

  const tools: Array<{ id: Tool; label: string; icon: React.ReactNode }> = [
    { id: "select", label: "Select & move", icon: <SquareDashedMousePointer /> },
    { id: "image", label: "Add image", icon: <ImageIcon /> },
    { id: "text", label: "Add text", icon: <Type /> },
    { id: "draw", label: "Draw / brush", icon: <Pencil /> },
    { id: "shape", label: "Shapes", icon: <Shapes /> },
    { id: "sticker", label: "Stickers", icon: <Sparkles /> },
    { id: "pan", label: "Pan the view", icon: <Hand /> },
  ];

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg-soft">
      {/* Top toolbar */}
      <header className="flex h-14 shrink-0 items-center gap-1 border-b border-line bg-surface px-1.5 sm:gap-2 sm:px-3">
        <button
          type="button"
          onClick={() => {
            if (saveState === "saved" && !dirtyRef.current) router.push("/canvas");
            else setLeaveOpen(true);
          }}
          aria-label="Back to Canvas gallery"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-ink"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex min-w-0 flex-1 items-center gap-2">
          <input
            ref={titleInputRef}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              if (e.key === "Escape") { setTitle(project.name); (e.target as HTMLInputElement).blur(); }
            }}
            aria-label="Canvas title"
            maxLength={60}
            className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-1.5 py-1 font-serif text-base font-semibold text-ink outline-none transition-colors hover:border-line focus:border-line focus:bg-bg-soft/60 sm:text-lg"
          />
          <span className={cn("hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium sm:inline-flex", storageError ? "bg-danger/10 text-danger" : saveState === "saved" ? "text-ink-soft" : "bg-primary/10 text-primary")} role="status" aria-live="polite">
            {storageError ? <CloudUpload className="h-3.5 w-3.5" /> : saveState === "saved" ? <Check className="h-3.5 w-3.5" /> : saveState === "saving" ? <Loader2 className="h-3.5 w-3.5 nv-spin" /> : <CloudUpload className="h-3.5 w-3.5" />}
            {saveLabel}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Tooltip label="Undo (Ctrl+Z)">
            <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" className="grid h-10 w-10 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent">
              <Undo2 className="h-4 w-4" />
            </button>
          </Tooltip>
          <Tooltip label="Redo (Ctrl+Shift+Z)">
            <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" className="grid h-10 w-10 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent">
              <Redo2 className="h-4 w-4" />
            </button>
          </Tooltip>

          <div className="mx-1 hidden items-center gap-0.5 rounded-full border border-line bg-bg-soft/60 px-1 md:flex">
            <button type="button" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out" className="grid h-8 w-8 place-items-center rounded-full text-ink-soft hover:bg-hover hover:text-ink"><Minus className="h-4 w-4" /></button>
            <button type="button" onClick={fitView} title="Fit to screen" className="min-w-[48px] rounded-full px-1 py-1 text-xs font-semibold text-ink-soft hover:text-ink">{Math.round(zoom * 100)}%</button>
            <button type="button" onClick={() => zoomBy(1.2)} aria-label="Zoom in" className="grid h-8 w-8 place-items-center rounded-full text-ink-soft hover:bg-hover hover:text-ink"><Plus className="h-4 w-4" /></button>
          </div>

          <Tooltip label="Export as PNG">
            <button type="button" onClick={exportPng} aria-label="Export canvas as PNG" className="grid h-10 w-10 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-ink sm:w-auto sm:gap-1.5 sm:px-3">
              <Download className="h-4 w-4" />
              <span className="hidden text-sm font-semibold sm:inline">Export</span>
            </button>
          </Tooltip>
          <Tooltip label="Canvas background">
            <button type="button" onClick={() => setBgDialogOpen(true)} aria-label="Canvas background settings" className="grid h-10 w-10 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-ink">
              <Palette className="h-4 w-4" />
            </button>
          </Tooltip>
          <Tooltip label="Share and settings">
            <button type="button" onClick={() => setSettingsOpen(true)} aria-label="Canvas sharing and settings" className="grid h-10 w-10 place-items-center rounded-full text-ink-soft transition-colors hover:bg-hover hover:text-ink">
              <Settings2 className="h-4 w-4" />
            </button>
          </Tooltip>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Stage */}
        <div ref={containerRef} className="relative min-h-0 min-w-0 flex-1 touch-none overflow-hidden nv-paper select-none">
          {size.w > 0 && size.h > 0 ? (
            <Stage
              ref={stageRef}
              width={size.w}
              height={size.h}
              x={pan.x}
              y={pan.y}
              scaleX={zoom}
              scaleY={zoom}
              draggable={tool === "pan" || spaceDown}
              onDragEnd={(e) => {
                const s = e.target;
                if (s === stageRef.current) {
                  setPan({ x: s.x(), y: s.y() });
                }
              }}
              onWheel={(e) => {
                e.evt.preventDefault();
                const stage = stageRef.current;
                const ptr = stage?.getPointerPosition();
                if (!ptr) return;
                const factor = e.evt.deltaY > 0 ? 1 / 1.08 : 1.08;
                zoomAt(zoom * factor, ptr.x, ptr.y);
              }}
              onMouseMove={onStageMove}
              onTouchMove={onStageMove}
              onMouseUp={finishStroke}
              onTouchEnd={finishStroke}
              onMouseLeave={finishStroke}
            >
              <Layer>
                <Rect
                  name="bg"
                  x={0}
                  y={0}
                  width={project.width}
                  height={project.height}
                  fill={project.background}
                  onMouseDown={onBackgroundDown}
                  onTouchStart={onBackgroundDown}
                />
                {bgImage ? (
                  <KImage image={bgImage} x={0} y={0} width={project.width} height={project.height} listening={false} />
                ) : null}

                {elements.map((el) => {
                  const props = nodeProps(el);
                  if (el.type === "image") return <ImageNode key={el.id} {...props} />;
                  if (el.type === "text") return <TextNode key={el.id} {...props} />;
                  if (el.type === "drawing") return <DrawingNode key={el.id} {...props} />;
                  if (el.type === "shape") return <ShapeNode key={el.id} {...props} />;
                  return <StickerNode key={el.id} {...props} />;
                })}

                <Rect
                  name="frame-outline"
                  x={0}
                  y={0}
                  width={project.width}
                  height={project.height}
                  stroke="rgba(120,90,60,0.28)"
                  strokeWidth={1 / zoom}
                  listening={false}
                />

                <Transformer
                  ref={trRef}
                  rotateEnabled
                  keepRatio={false}
                  rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
                  rotationSnapTolerance={6}
                  anchorSize={size.w < 700 ? 15 : 11}
                  anchorCornerRadius={20}
                  anchorStroke="#b0764f"
                  anchorFill="#fbf6ee"
                  borderStroke="#b0764f"
                  borderDash={[4, 4]}
                  boundBoxFunc={(oldBox, newBox) => {
                    if (Math.abs(newBox.width) < 14 || Math.abs(newBox.height) < 14) return oldBox;
                    return newBox;
                  }}
                />
              </Layer>
            </Stage>
          ) : null}

          {/* Desktop: vertical tool rail */}
          <div className="absolute left-3 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-1 rounded-2xl border border-line bg-surface/95 p-1.5 shadow-lift backdrop-blur lg:flex" role="toolbar" aria-label="Canvas tools">
            {tools.map((t) => {
              const active = tool === t.id || (t.id === "image" && tool === "image");
              return (
                <Tooltip key={t.id} label={t.label}>
                  <button
                    type="button"
                    onClick={() => handleToolSelect(t.id)}
                    aria-label={t.label}
                    aria-pressed={active}
                    className={cn(
                      "grid h-11 w-11 place-items-center rounded-xl transition-colors [&>svg]:h-5 [&>svg]:w-5",
                      active ? "bg-primary text-primary-ink shadow-soft" : "text-ink-soft hover:bg-hover hover:text-ink"
                    )}
                  >
                    {t.icon}
                  </button>
                </Tooltip>
              );
            })}
          </div>

          {/* Mobile: floating zoom + save indicator */}
          <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 lg:hidden">
            <span className={cn("inline-flex items-center gap-1 rounded-full border border-line bg-surface/95 px-2.5 py-1 text-[11px] font-medium shadow-soft backdrop-blur", storageError ? "text-danger" : saveState === "saved" ? "text-ink-soft" : "text-primary")}>
              {storageError ? <CloudUpload className="h-3 w-3" /> : saveState === "saved" ? <Check className="h-3 w-3" /> : saveState === "saving" ? <Loader2 className="h-3 w-3 nv-spin" /> : <CloudUpload className="h-3 w-3" />}
              {storageError ? "Not saved" : saveState === "saved" ? "Saved" : saveState === "saving" ? "Saving…" : "Unsaved"}
            </span>
          </div>
          <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full border border-line bg-surface/95 p-1 shadow-soft backdrop-blur lg:hidden">
            <button type="button" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out" className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-hover"><Minus className="h-4 w-4" /></button>
            <button type="button" onClick={fitView} className="px-1 text-xs font-semibold text-ink-soft">{Math.round(zoom * 100)}%</button>
            <button type="button" onClick={() => zoomBy(1.2)} aria-label="Zoom in" className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-hover"><Plus className="h-4 w-4" /></button>
          </div>

          {/* Mobile contextual bottom sheet */}
          {showMobileSheet ? (
            <div className="nv-anim-sheet absolute inset-x-2 bottom-2 z-20 flex max-h-[48%] flex-col overflow-hidden rounded-3xl border border-line bg-surface shadow-lift lg:hidden">
              <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
                <p className="text-sm font-semibold text-ink">
                  {selected ? (selected.type === "image" ? "Image" : selected.type === "text" ? "Text" : selected.type === "drawing" ? "Drawing" : selected.type === "shape" ? "Shape" : "Sticker") : tool === "draw" ? "Brush" : tool === "shape" ? "Shapes" : tool === "sticker" ? "Stickers" : tool === "text" ? "Add text" : "Add image"}
                </p>
                <button
                  type="button"
                  onClick={() => { setSheetDismissed(true); setSelectedId(null); if (tool !== "draw") setTool("select"); }}
                  aria-label="Close editing panel"
                  className="grid h-9 w-9 place-items-center rounded-full text-ink-soft hover:bg-hover hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto">
                <PropertiesPanel {...panelProps} />
              </div>
            </div>
          ) : null}
        </div>

        {/* Desktop properties panel */}
        <aside className="hidden w-[304px] shrink-0 flex-col border-l border-line bg-surface lg:flex">
          <PropertiesPanel {...panelProps} />
        </aside>
      </div>

      {/* Mobile tool dock */}
      <div className="shrink-0 border-t border-line bg-surface px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-1.5 lg:hidden">
        <div className="flex items-center gap-1 overflow-x-auto">
          {tools.map((t) => {
            const active = tool === t.id || (t.id === "image" && tool === "image");
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => handleToolSelect(t.id)}
                aria-label={t.label}
                aria-pressed={active}
                title={t.label}
                className={cn(
                  "flex min-h-[52px] min-w-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 text-[10px] font-semibold transition-colors [&>svg]:h-5 [&>svg]:w-5",
                  active ? "bg-primary/15 text-primary" : "text-ink-soft hover:bg-hover"
                )}
              >
                {t.icon}
                <span className="capitalize">{t.id === "select" ? "Select" : t.id === "pan" ? "Pan" : t.id}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Desktop: hint bar / mobile hidden */}
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={(e) => {
          void onPickImage(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <CanvasBackgroundDialog project={project} open={bgDialogOpen} onClose={() => setBgDialogOpen(false)} />
      <CanvasSettingsDialog project={project} open={settingsOpen} onClose={() => setSettingsOpen(false)} />

      <ConfirmDialog
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Leave this canvas?"
        message="Your latest changes are still being saved. You can save and leave now, or stay to keep working."
        confirmLabel="Save & leave"
        destructive={false}
        onConfirm={() => {
          flushSave();
          setSaveState("saved");
          setLeaveOpen(false);
          router.push("/canvas");
        }}
      />

      {!ownCanvas ? (
        <div className="pointer-events-none fixed bottom-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-ink px-3 py-1 text-xs text-bg shadow-soft lg:bottom-6">
          Viewing a canvas owned by another user
        </div>
      ) : null}

    </div>
  );
}
