export interface StickerDef {
  id: string;
  name: string;
  paths: string[];
  evenOdd?: boolean;
}

/** Curated Nanaven sticker library. All paths use a 100x100 viewBox and inherit currentColor. */
export const stickers: StickerDef[] = [
  {
    id: "leaf",
    name: "Leaf",
    paths: ["M16 84C16 44 44 16 86 14c2 42-26 70-68 70h-2z", "M16 84C36 60 56 44 78 32c-18 20-38 38-62 52z"],
  },
  { id: "star", name: "Star", paths: ["M50 6l12.4 27.6L92 37.6 69 58.4l6.6 30.6L50 73.4 24.4 89 31 58.4 8 37.6l29.6-4z"] },
  {
    id: "heart",
    name: "Heart",
    paths: ["M50 86C22 66 8 52 8 33.5 8 20 18.5 10 31.5 10 40 10 46.5 14.5 50 21c3.5-6.5 10-11 18.5-11C81.5 10 92 20 92 33.5 92 52 78 66 50 86z"],
  },
  {
    id: "flower",
    name: "Flower",
    paths: [
      "M50 40a10 10 0 1 1 0 20 10 10 0 0 1 0-20z",
      "M50 36c-6-18 2-30 10-30s10 16-2 32z",
      "M64 50c18-6 30 2 30 10s-16 10-32-2z",
      "M50 64c6 18-2 30-10 30s-10-16 2-32z",
      "M36 50c-18 6-30-2-30-10s16-10 32 2z",
      "M66 34c12-12 24-10 28-4s-6 18-24 18z",
      "M66 66c12 12 24 10 28 4s-6-18-24-18z",
      "M34 66C22 78 10 76 6 70s6-18 24-18z",
      "M34 34C22 22 10 24 6 30s6 18 24 18z",
    ],
  },
  { id: "moon", name: "Crescent", paths: ["M68 8C38 12 16 34 16 60c0 18 14 32 32 32 22 0 40-16 44-38-10 12-24 18-38 16-20-2-32-20-28-40 1-8 4-14 8-22z"] },
  {
    id: "sun",
    name: "Sun",
    paths: [
      "M50 32a18 18 0 1 1 0 36 18 18 0 0 1 0-36z",
      "M50 6a4 4 0 0 1 4 4v8a4 4 0 1 1-8 0V10a4 4 0 0 1 4-4z",
      "M50 82a4 4 0 0 1 4 4v8a4 4 0 1 1-8 0v-8a4 4 0 0 1 4-4z",
      "M6 50a4 4 0 0 1 4-4h8a4 4 0 1 1 0 8H10a4 4 0 0 1-4-4z",
      "M78 50a4 4 0 0 1 4-4h8a4 4 0 1 1 0 8h-8a4 4 0 0 1-4-4z",
      "M19 19a4 4 0 0 1 5.7 0l5.6 5.6a4 4 0 0 1-5.6 5.7L19 24.7A4 4 0 0 1 19 19z",
      "M69.7 69.7a4 4 0 0 1 5.6 0l5.7 5.6a4 4 0 0 1-5.7 5.7l-5.6-5.7a4 4 0 0 1 0-5.6z",
      "M19 81a4 4 0 0 1 0-5.7l5.6-5.6a4 4 0 0 1 5.7 5.6L24.7 81a4 4 0 0 1-5.7 0z",
      "M69.7 30.3a4 4 0 0 1 0-5.6l5.6-5.7a4 4 0 0 1 5.7 5.7l-5.7 5.6a4 4 0 0 1-5.6 0z",
    ],
  },
  { id: "cloud", name: "Cloud", paths: ["M28 78a20 20 0 0 1-4-39.6A26 26 0 0 1 72 32a22 22 0 0 1 2 46H28z"] },
  { id: "sparkle", name: "Sparkle", paths: ["M50 4l10 32 32 10-32 10-10 32-10-32L8 46l32-10z"] },
  { id: "heart-small", name: "Little Heart", paths: ["M50 84C30 70 18 58 18 42c0-10 8-18 18-18 6 0 11 3 14 8 3-5 8-8 14-8 10 0 18 8 18 18 0 16-12 28-32 42z"] },
  { id: "tape", name: "Washi Tape", paths: ["M10 34h80v32H10z", "M10 34l6 8-6 8 6 8-6 8z", "M90 34l-6 8 6 8-6 8 6 8z"] },
  { id: "arch", name: "Arch", paths: ["M16 88V48a34 34 0 0 1 68 0v40H68V50a18 18 0 0 0-36 0v38H16z"] },
  { id: "sprig", name: "Sprig", paths: ["M50 92V34", "M50 66c-16-2-26-12-28-28 16 2 26 12 28 28z", "M50 54c16-2 26-12 28-28-16 2-26 12-28 28z", "M50 78c-12-1-20-8-22-20 12 1 20 8 22 20z", "M50 40c0-10 4-18 10-24-2 10-4 18-10 24z"] },
  { id: "dot-ring", name: "Dot Ring", paths: ["M50 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12z", "M50 84a6 6 0 1 1 0 12 6 6 0 0 1 0-12z", "M4 50a6 6 0 1 1 12 0 6 6 0 0 1-12 0z", "M84 50a6 6 0 1 1 12 0 6 6 0 0 1-12 0z"] },
];

export const stickerMap: Record<string, StickerDef> = Object.fromEntries(stickers.map((s) => [s.id, s]));
