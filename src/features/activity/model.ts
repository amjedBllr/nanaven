export interface ActivityItem {
  id: string;
  kind: "picture" | "invite" | "collaborator" | "collection" | "canvas";
  userId: string;
  collectionId?: string;
  canvasId?: string;
  text: string;
  createdAt: string;
}
