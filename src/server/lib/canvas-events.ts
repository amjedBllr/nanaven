/**
 * Tiny in-process event bus for canvas edits.
 * One Node server process fans out each saved edit to every open canvas editor.
 * Clients also poll as a fallback when the event stream cannot connect.
 */
export interface CanvasUpdateEvent {
  type: "canvas";
  canvasId: string;
  actorId: string;
  updatedAt: string;
  name?: string;
  width?: number;
  height?: number;
  background?: string;
  backgroundImage?: string | null;
  elements?: unknown[];
}

type Listener = (event: CanvasUpdateEvent) => void;

const globalForBus = globalThis as unknown as {
  __nanavenCanvasListeners?: Map<string, Set<Listener>>;
};
const listeners: Map<string, Set<Listener>> =
  (globalForBus.__nanavenCanvasListeners ??= new Map());

export function subscribeCanvas(canvasId: string, listener: Listener): () => void {
  let set = listeners.get(canvasId);
  if (!set) {
    set = new Set();
    listeners.set(canvasId, set);
  }
  set.add(listener);
  return () => {
    const current = listeners.get(canvasId);
    if (!current) return;
    current.delete(listener);
    if (!current.size) listeners.delete(canvasId);
  };
}

export function publishCanvasUpdate(event: CanvasUpdateEvent): void {
  const set = listeners.get(event.canvasId);
  if (!set || !set.size) return;
  for (const listener of set) {
    try {
      listener(event);
    } catch (error) {
      console.error("[canvas-events] Listener failed:", error);
    }
  }
}
