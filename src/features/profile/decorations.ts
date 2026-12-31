import type { ProfileAppearance } from "./model";

export interface AvatarFrameDef {
  id: string;
  name: string;
  style: "ring" | "double" | "glow" | "floral" | "star" | "ornament" | "seasonal" | "geo" | "gradient" | "special";
  description: string;
}

export const avatarFrames: AvatarFrameDef[] = [
  { id: "none", name: "None", style: "ring", description: "A clean, simple avatar." },
  { id: "silk-ring", name: "Silk Ring", style: "ring", description: "A single elegant ring." },
  { id: "twin-line", name: "Twin Line", style: "double", description: "Two fine concentric lines." },
  { id: "halo", name: "Halo", style: "glow", description: "A soft glowing ring." },
  { id: "blossom", name: "Blossom", style: "floral", description: "Delicate blossoms around the edge." },
  { id: "starlight", name: "Starlight", style: "star", description: "Small stars circling the avatar." },
  { id: "filigree", name: "Filigree", style: "ornament", description: "Fine ornamental curls." },
  { id: "wreath", name: "Wreath", style: "seasonal", description: "A leafy seasonal wreath." },
  { id: "facet", name: "Facet", style: "geo", description: "A minimal geometric frame." },
  { id: "sunrise", name: "Sunrise", style: "gradient", description: "A warm gradient ring." },
  { id: "constellation", name: "Constellation", style: "special", description: "A special starry frame." },
];

export const profileEffects = [
  { id: "none", name: "None", description: "No effect." },
  { id: "sparkles", name: "Sparkles", description: "Tiny sparks twinkling nearby." },
  { id: "petals", name: "Petals", description: "Small petals drifting around." },
  { id: "aura", name: "Soft Aura", description: "A gentle ambient glow." },
  { id: "orbit", name: "Orbit", description: "Fine dots slowly circling." },
  { id: "leaves", name: "Leaves", description: "Quiet leaves floating past." },
];

export const profileDecorations = [
  { id: "corner-leaf", name: "Corner Leaf", description: "A small leafy corner accent." },
  { id: "corner-star", name: "Corner Star", description: "A subtle star in the corner." },
  { id: "arch", name: "Arch", description: "A soft arch above the cover." },
  { id: "dots", name: "Dot Pattern", description: "A delicate dot ornament." },
  { id: "botanical", name: "Botanical", description: "A faint botanical motif." },
  { id: "ribbon", name: "Ribbon", description: "A slim ribbon accent." },
];

export const profileSeparators = [
  { id: "none", name: "None" },
  { id: "line", name: "Fine Line" },
  { id: "wave", name: "Wave" },
  { id: "dotted", name: "Dotted" },
  { id: "leaf", name: "Leaf" },
];

export const profileOrnaments = [
  { id: "none", name: "None" },
  { id: "sprig", name: "Sprig" },
  { id: "moon", name: "Crescent" },
  { id: "sun", name: "Sun" },
  { id: "flower", name: "Flower" },
];

export const coverGradients = [
  { id: "amber", name: "Amber", css: "linear-gradient(135deg,#e9c8a8,#c48a63 55%,#8f5b3d)" },
  { id: "rose", name: "Rose", css: "linear-gradient(135deg,#f3d5d4,#cf8d98 60%,#9c5c6b)" },
  { id: "sage", name: "Sage", css: "linear-gradient(135deg,#dfe6d0,#a3b18a 60%,#6e7c5a)" },
  { id: "dusk", name: "Dusk", css: "linear-gradient(135deg,#d8d3ea,#9a8fc4 60%,#5f5889)" },
  { id: "gold", name: "Golden Hour", css: "linear-gradient(135deg,#f6e0b5,#d9a45e 55%,#9c6a33)" },
  { id: "sea", name: "Seabreeze", css: "linear-gradient(135deg,#d3e3e6,#8fb3bc 60%,#4f7b88)" },
];

export const displayFonts = [
  { id: "sans", name: "Nunito Sans", css: "var(--font-sans)" },
  { id: "serif", name: "Fraunces", css: "var(--font-serif)" },
  { id: "hand", name: "Caveat", css: "var(--font-hand)" },
];

export const profileLayouts = [
  { id: "classic", name: "Classic", description: "Cover, centered avatar, and tidy sections." },
  { id: "editorial", name: "Editorial", description: "A serif-forward, magazine-like profile." },
  { id: "compact", name: "Compact", description: "Tighter spacing, more content in view." },
  { id: "creative", name: "Creative", description: "A playful, expressive arrangement." },
] as const;

export const defaultProfileAppearance: ProfileAppearance = {
  layout: "classic",
  avatarShape: "circle",
  avatarSize: 132,
  avatarBorderColor: "#fbf6ee",
  avatarBorderWidth: 4,
  avatarBorderStyle: "solid",
  avatarBackground: "#e7d7c3",
  avatarAlign: "center",
  coverKind: "gradient",
  coverColor: "#c48a63",
  coverGradient: "linear-gradient(135deg,#e9c8a8,#c48a63 55%,#8f5b3d)",
  coverImage: null,
  coverPositionY: 50,
  coverHeight: 220,
  coverOverlay: 0.12,
  accent: "#b0764f",
  background: "#fbf6ee",
  surface: "#ffffff",
  textColor: "#43372c",
  mutedColor: "#857564",
  displayFont: "serif",
  headingFont: "serif",
  sectionSpacing: "balanced",
  sections: { stats: true, collections: true, contributions: true, bio: true },
  sectionOrder: ["about", "stats", "collections", "contributions"],
  decorations: {
    ringId: "none",
    ringColor: "#c98f6b",
    ringScale: 100,
    ringOffsetX: 0,
    ringOffsetY: 0,
    ringEnabled: true,
    effectId: "none",
    effectColor: "#e0b08d",
    effectEnabled: true,
    animations: true,
    decorIds: [],
    separatorId: "line",
    ornamentId: "none",
  },
};
