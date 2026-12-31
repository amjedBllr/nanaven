import { daysAgo, demoImage } from "@/shared/lib/demo-image";
import type { User } from "./model";

/** Demo directory of users. Replaced by API/session data when a backend exists. */
export const mockUsers: User[] = [
  {
    id: "u_nana",
    name: "Nana",
    username: "nana",
    avatar: demoImage("nana-avatar", 300, 300),
    avatarColor: "#d9b18f",
    bio: "Collecting small, quiet things. Warm drinks, film photos, and the last light of the day.",
    cover: null,
    joinedAt: daysAgo(420),
    pronouns: "she/her",
    location: "Somewhere cozy",
  },
  {
    id: "u_mira",
    name: "Mira Solano",
    username: "mirasol",
    avatar: demoImage("mira-avatar", 300, 300),
    avatarColor: "#c98f8f",
    bio: "Illustrator. I hoard colors and old postcards.",
    cover: null,
    joinedAt: daysAgo(310),
  },
  {
    id: "u_theo",
    name: "Theo Park",
    username: "theopark",
    avatar: demoImage("theo-avatar", 300, 300),
    avatarColor: "#96a98b",
    bio: "Cooking, hiking, and taking too many pictures of breakfast.",
    cover: null,
    joinedAt: daysAgo(250),
  },
  {
    id: "u_jun",
    name: "Jun Aoki",
    username: "junaoki",
    avatar: demoImage("jun-avatar", 300, 300),
    avatarColor: "#9b97c4",
    bio: "Night walks and analog cameras.",
    cover: null,
    joinedAt: daysAgo(180),
  },
  {
    id: "u_sol",
    name: "Sol Rivera",
    username: "solrivera",
    avatar: demoImage("sol-avatar", 300, 300),
    avatarColor: "#d8b06a",
    bio: "Gardener, baker, keeper of stray cats.",
    cover: null,
    joinedAt: daysAgo(95),
  },
];
