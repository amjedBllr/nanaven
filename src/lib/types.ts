export type ThemeMode = "light" | "dark" | "system";

export interface ThemePalette {
  bg: string;
  bgSoft: string;
  surface: string;
  surface2: string;
  ink: string;
  inkSoft: string;
  primary: string;
  primaryInk: string;
  accent: string;
  line: string;
  nav: string;
  hover: string;
}

export interface SpaceTheme {
  mode: ThemeMode;
  preset: string;
  light: ThemePalette;
  dark: ThemePalette;
}

export type AvatarShape = "circle" | "rounded" | "squircle" | "hexagon";
export type ProfileLayout = "classic" | "editorial" | "compact" | "creative";
export type CoverKind = "color" | "gradient" | "image";

export interface ProfileDecorationState {
  ringId: string;
  ringColor: string;
  ringScale: number;
  ringOffsetX: number;
  ringOffsetY: number;
  ringEnabled: boolean;
  effectId: string;
  effectColor: string;
  effectEnabled: boolean;
  animations: boolean;
  decorIds: string[];
  separatorId: string;
  ornamentId: string;
}

export interface ProfileAppearance {
  layout: ProfileLayout;
  avatarShape: AvatarShape;
  avatarSize: number;
  avatarBorderColor: string;
  avatarBorderWidth: number;
  avatarBorderStyle: "solid" | "dashed" | "double" | "none";
  avatarBackground: string;
  avatarAlign: "left" | "center";
  coverKind: CoverKind;
  coverColor: string;
  coverGradient: string;
  coverImage: string | null;
  coverPositionY: number;
  coverHeight: number;
  coverOverlay: number;
  accent: string;
  background: string;
  surface: string;
  textColor: string;
  mutedColor: string;
  displayFont: string;
  headingFont: string;
  sectionSpacing: "cozy" | "balanced" | "airy";
  sections: {
    stats: boolean;
    collections: boolean;
    contributions: boolean;
    bio: boolean;
  };
  sectionOrder: string[];
  decorations: ProfileDecorationState;
}

export interface User {
  id: string;
  name: string;
  username: string;
  avatar: string | null;
  avatarColor: string;
  bio: string;
  cover: string | null;
  joinedAt: string;
  pronouns?: string;
  location?: string;
}

export interface CollectionAppearance {
  background: string;
  backgroundImage: string | null;
  accent: string;
  text: string;
  cardRadius: number;
  cardShadow: boolean;
  coverPosition: string;
  layout: "grid" | "feed";
  frame: "none" | "polaroid" | "soft";
}

export interface CollectionPermissions {
  upload: "owner" | "collaborators";
  remove: "owner" | "uploader" | "collaborators";
  editDetails: "owner" | "collaborators";
}

export interface CollectionMember {
  userId: string;
  role: "owner" | "editor" | "viewer";
  joinedAt: string;
}

export interface CollectionInvitation {
  id: string;
  userId: string;
  status: "pending" | "accepted" | "declined";
  invitedAt: string;
  invitedBy: string;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  cover: string | null;
  coverColor: string;
  ownerId: string;
  members: CollectionMember[];
  invitations: CollectionInvitation[];
  pictureIds: string[];
  privacy: "private" | "shared" | "public";
  archived: boolean;
  createdAt: string;
  updatedAt: string;
  lastAccessedAt: string;
  appearance: CollectionAppearance;
  permissions: CollectionPermissions;
}

export interface Picture {
  id: string;
  collectionId: string;
  url: string;
  uploaderId: string;
  caption: string;
  description: string;
  createdAt: string;
  width: number;
  height: number;
}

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

export interface CanvasProject {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  backgroundImage: string | null;
  elements: CanvasElement[];
  ownerId: string;
  createdAt: string;
  updatedAt: string;
  thumbnail: string | null;
}

export type FeedbackType = "feature" | "suggestion" | "bug" | "general";

export interface FeedbackRequest {
  id: string;
  type: FeedbackType;
  subject: string;
  description: string;
  attachment: string | null;
  createdAt: string;
}

export interface ActivityItem {
  id: string;
  kind: "picture" | "invite" | "collaborator" | "collection" | "canvas";
  userId: string;
  collectionId?: string;
  canvasId?: string;
  text: string;
  createdAt: string;
}
