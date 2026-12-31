import { daysAgo, demoImage as pic } from "@/shared/lib/demo-image";
import type { Picture } from "./model";

export const mockPictures: Picture[] = [
  // Slow Mornings
  { id: "p_1", collectionId: "c_slow", url: pic("coffee"), uploaderId: "u_nana", caption: "First cup, before the house wakes.", description: "Filter coffee on a quiet Sunday.", createdAt: daysAgo(1), width: 900, height: 700 },
  { id: "p_2", collectionId: "c_slow", url: pic("window"), uploaderId: "u_mira", caption: "Light through the kitchen window.", description: "", createdAt: daysAgo(2), width: 900, height: 700 },
  { id: "p_3", collectionId: "c_slow", url: pic("toast"), uploaderId: "u_theo", caption: "Toast with too much butter.", description: "No regrets.", createdAt: daysAgo(3), width: 900, height: 700 },
  { id: "p_4", collectionId: "c_slow", url: pic("tablecloth"), uploaderId: "u_nana", caption: "Grandma's tablecloth.", description: "", createdAt: daysAgo(5), width: 900, height: 700 },
  // Weekend in the Hills
  { id: "p_5", collectionId: "c_hills", url: pic("hills"), uploaderId: "u_nana", caption: "The ridge at golden hour.", description: "", createdAt: daysAgo(4), width: 900, height: 700 },
  { id: "p_6", collectionId: "c_hills", url: pic("cabin"), uploaderId: "u_jun", caption: "Our little cabin.", description: "Smelled like pine and woodsmoke.", createdAt: daysAgo(4), width: 900, height: 700 },
  { id: "p_7", collectionId: "c_hills", url: pic("trail"), uploaderId: "u_theo", caption: "The trail up.", description: "", createdAt: daysAgo(6), width: 900, height: 700 },
  { id: "p_8", collectionId: "c_hills", url: pic("lake"), uploaderId: "u_nana", caption: "Lake, very cold, very still.", description: "", createdAt: daysAgo(7), width: 900, height: 700 },
  // Recipe Box
  { id: "p_9", collectionId: "c_recipes", url: pic("bread"), uploaderId: "u_sol", caption: "Sourdough, attempt four.", description: "", createdAt: daysAgo(8), width: 900, height: 700 },
  { id: "p_10", collectionId: "c_recipes", url: pic("soup"), uploaderId: "u_nana", caption: "Lentil soup for cold nights.", description: "", createdAt: daysAgo(10), width: 900, height: 700 },
  // Film Roll
  { id: "p_11", collectionId: "c_film", url: pic("street"), uploaderId: "u_nana", caption: "Rain on the avenue.", description: "", createdAt: daysAgo(12), width: 900, height: 700 },
  { id: "p_12", collectionId: "c_film", url: pic("neon"), uploaderId: "u_nana", caption: "Corner shop at midnight.", description: "", createdAt: daysAgo(13), width: 900, height: 700 },
  // Shared with me
  { id: "p_13", collectionId: "c_studio", url: pic("studio"), uploaderId: "u_mira", caption: "Studio shelf, reorganized again.", description: "", createdAt: daysAgo(9), width: 900, height: 700 },
  { id: "p_14", collectionId: "c_studio", url: pic("palette"), uploaderId: "u_mira", caption: "Paint mixing day.", description: "", createdAt: daysAgo(11), width: 900, height: 700 },
];
