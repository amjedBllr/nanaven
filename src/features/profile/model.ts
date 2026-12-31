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
