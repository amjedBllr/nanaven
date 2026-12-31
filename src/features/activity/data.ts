import { daysAgo } from "@/shared/lib/demo-image";
import type { ActivityItem } from "./model";

/** Demo activity feed. Replaced by server data when a backend exists. */
export const mockActivity: ActivityItem[] = [
  { id: "a_1", kind: "picture", userId: "u_nana", collectionId: "c_slow", text: "added a new picture to Slow Mornings", createdAt: daysAgo(1) },
  { id: "a_2", kind: "invite", userId: "u_mira", collectionId: "c_studio", text: "invited you to Mira's Studio Notes", createdAt: daysAgo(3) },
  { id: "a_3", kind: "picture", userId: "u_theo", collectionId: "c_hills", text: "added “The trail up” to Weekend in the Hills", createdAt: daysAgo(4) },
  { id: "a_4", kind: "collaborator", userId: "u_jun", collectionId: "c_hills", text: "joined Weekend in the Hills", createdAt: daysAgo(6) },
  { id: "a_5", kind: "canvas", userId: "u_nana", canvasId: "cv_1", text: "edited the canvas Autumn Scrapbook", createdAt: daysAgo(1.2) },
  { id: "a_6", kind: "collection", userId: "u_nana", collectionId: "c_film", text: "created the collection Film Roll 2026", createdAt: daysAgo(12) },
];
