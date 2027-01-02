export interface CollectionAppearance {
  background: string;
  backgroundImage: string | null;
  backgroundImagePublicId?: string | null;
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
  coverPublicId?: string | null;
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

/** Defaults for a new collection. */
export const defaultCollectionAppearance: CollectionAppearance = {
  background: "#f7efe4",
  backgroundImage: null,
  accent: "#b0764f",
  text: "#43372c",
  cardRadius: 18,
  cardShadow: true,
  coverPosition: "50% 50%",
  layout: "grid",
  frame: "soft",
};

export const defaultCollectionPermissions: CollectionPermissions = {
  upload: "collaborators",
  remove: "uploader",
  editDetails: "collaborators",
};
