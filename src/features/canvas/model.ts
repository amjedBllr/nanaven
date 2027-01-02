export type CanvasElementType = "image" | "text" | "drawing" | "shape" | "sticker";

export interface CanvasElementBase {
  id: string;
  type: CanvasElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  name?: string;
}

export interface CanvasImageElement extends CanvasElementBase {
  type: "image";
  src: string;
}
export interface CanvasTextElement extends CanvasElementBase {
  type: "text";
  text: string;
  fontSize: number;
  fontFamily: string;
  fill: string;
  align: "left" | "center" | "right";
  fontStyle: string;
}
export type BrushPoint = { x: number; y: number };
export interface CanvasDrawingElement extends CanvasElementBase {
  type: "drawing";
  points: number[];
  stroke: string;
  strokeWidth: number;
}
export interface CanvasShapeElement extends CanvasElementBase {
  type: "shape";
  shape: "rect" | "circle" | "line" | "triangle" | "star" | "heart";
  fill: string;
  stroke: string;
  strokeWidth: number;
  cornerRadius: number;
}
export interface CanvasStickerElement extends CanvasElementBase {
  type: "sticker";
  sticker: string;
  color: string;
}
export type CanvasElement =
  | CanvasImageElement
  | CanvasTextElement
  | CanvasDrawingElement
  | CanvasShapeElement
  | CanvasStickerElement;

export interface CanvasMember {
  userId: string;
  role: "owner" | "editor" | "viewer";
  joinedAt: string;
}

export interface CanvasInvitation {
  id: string;
  userId: string;
  status: "pending" | "accepted" | "declined";
  invitedAt: string;
  invitedBy: string;
}

export interface CanvasPermissions {
  edit: "owner" | "collaborators";
  invite: "owner" | "collaborators";
}

export interface CanvasProject {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  backgroundImage: string | null;
  backgroundImagePublicId?: string | null;
  elements: CanvasElement[];
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  thumbnail: string | null;
  members: CanvasMember[];
  invitations: CanvasInvitation[];
  privacy: "private" | "shared" | "public";
  permissions: CanvasPermissions;
}

/** Defaults for a new canvas project. */
export const defaultCanvasSize = { width: 1080, height: 1080 };
export const defaultCanvasBackground = "#f6efe4";
export const defaultCanvasPermissions: CanvasPermissions = { edit: "owner", invite: "owner" };

/** Fill sharing fields for canvases saved before canvas sharing existed. */
export function withCanvasDefaults(p: CanvasProject): CanvasProject {
  const members = p.members?.length ? p.members : [{ userId: p.ownerId, role: "owner" as const, joinedAt: p.createdAt }];
  const hasOwner = members.some((m) => m.userId === p.ownerId);
  return {
    ...p,
    members: hasOwner ? members : [{ userId: p.ownerId, role: "owner", joinedAt: p.createdAt }, ...members],
    invitations: p.invitations ?? [],
    privacy: p.privacy ?? "private",
    permissions: { edit: p.permissions?.edit ?? "owner", invite: p.permissions?.invite ?? "owner" },
  };
}
