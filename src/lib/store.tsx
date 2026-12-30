"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type {
  ActivityItem,
  CanvasProject,
  Collection,
  CollectionAppearance,
  CollectionPermissions,
  FeedbackRequest,
  Picture,
  ProfileAppearance,
  SpaceTheme,
  ThemeMode,
  User,
} from "./types";
import {
  currentUserId,
  mockActivity,
  mockCanvasProjects,
  mockCollections,
  mockPictures,
  mockUsers,
} from "./mock-data";
import { defaultProfileAppearance } from "./profile-decorations";
import { defaultSpaceTheme, themePresets } from "./theme";
import { hexToRgb, loadJSON, saveJSON, uid } from "./utils";

interface Toast {
  id: string;
  message: string;
  kind: "success" | "error" | "info";
}

interface AppState {
  hydrated: boolean;
  users: User[];
  currentUser: User;
  profileAppearance: ProfileAppearance;
  spaceTheme: SpaceTheme;
  collections: Collection[];
  pictures: Picture[];
  canvases: CanvasProject[];
  activity: ActivityItem[];
  feedback: FeedbackRequest[];
  toasts: Toast[];
  // actions
  toast: (message: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: string) => void;
  createCollection: (input: Partial<Omit<Collection, "appearance">> & { name: string; appearance?: Partial<CollectionAppearance> }) => Collection;
  updateCollection: (id: string, patch: Partial<Collection>) => void;
  updateCollectionAppearance: (id: string, patch: Partial<CollectionAppearance>) => void;
  updateCollectionPermissions: (id: string, patch: Partial<CollectionPermissions>) => void;
  deleteCollection: (id: string) => void;
  setArchived: (id: string, archived: boolean) => void;
  touchCollection: (id: string) => void;
  addPicture: (collectionId: string, input: { url: string; caption?: string; description?: string; width?: number; height?: number }) => Picture;
  updatePicture: (id: string, patch: Partial<Picture>) => void;
  removePicture: (id: string) => void;
  inviteCollaborator: (collectionId: string, username: string) => { ok: boolean; message: string };
  cancelInvitation: (collectionId: string, invitationId: string) => void;
  removeCollaborator: (collectionId: string, userId: string) => void;
  updateMemberRole: (collectionId: string, userId: string, role: "editor" | "viewer") => void;
  canUpload: (c: Collection) => boolean;
  canDeletePicture: (p: Picture) => boolean;
  canEditCollection: (c: Collection) => boolean;
  updateProfile: (patch: Partial<Pick<User, "name" | "username" | "avatar" | "bio" | "cover" | "pronouns" | "location">>) => void;
  updateProfileAppearance: (patch: Partial<ProfileAppearance>) => void;
  resetProfileAppearance: () => void;
  updateSpaceTheme: (patch: Partial<SpaceTheme>) => void;
  applyThemePreset: (presetId: string) => void;
  resetSpaceTheme: () => void;
  createCanvas: (input: Partial<CanvasProject> & { name: string }) => CanvasProject;
  updateCanvas: (id: string, patch: Partial<CanvasProject>, options?: { touch?: boolean }) => void;
  deleteCanvas: (id: string) => void;
  duplicateCanvas: (id: string) => CanvasProject | null;
  submitFeedback: (input: Omit<FeedbackRequest, "id" | "createdAt">) => FeedbackRequest;
  resetDemoData: () => void;
}

const KEYS = {
  theme: "nanaven:v1:space-theme",
  profile: "nanaven:v1:profile",
  profileAppearance: "nanaven:v1:profile-appearance",
  collections: "nanaven:v1:collections",
  pictures: "nanaven:v1:pictures",
  canvases: "nanaven:v1:canvases",
  activity: "nanaven:v1:activity",
  feedback: "nanaven:v1:feedback",
};

const AppContext = createContext<AppState | null>(null);

function mergeAppearance(saved: Partial<ProfileAppearance> | null): ProfileAppearance {
  if (!saved) return { ...defaultProfileAppearance, decorations: { ...defaultProfileAppearance.decorations } };
  return {
    ...defaultProfileAppearance,
    ...saved,
    sections: { ...defaultProfileAppearance.sections, ...(saved.sections ?? {}) },
    decorations: { ...defaultProfileAppearance.decorations, ...(saved.decorations ?? {}) },
  };
}

function mergeTheme(saved: Partial<SpaceTheme> | null): SpaceTheme {
  if (!saved) return { ...defaultSpaceTheme, light: { ...defaultSpaceTheme.light }, dark: { ...defaultSpaceTheme.dark } };
  return {
    mode: saved.mode ?? "light",
    preset: saved.preset ?? "parchment",
    light: { ...defaultSpaceTheme.light, ...(saved.light ?? {}) },
    dark: { ...defaultSpaceTheme.dark, ...(saved.dark ?? {}) },
  };
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [users, setUsers] = useState<User[]>(mockUsers);
  const [profileAppearance, setProfileAppearance] = useState<ProfileAppearance>(defaultProfileAppearance);
  const [spaceTheme, setSpaceTheme] = useState<SpaceTheme>(defaultSpaceTheme);
  const [collections, setCollections] = useState<Collection[]>(mockCollections);
  const [pictures, setPictures] = useState<Picture[]>(mockPictures);
  const [canvases, setCanvases] = useState<CanvasProject[]>(mockCanvasProjects);
  const [activity, setActivity] = useState<ActivityItem[]>(mockActivity);
  const [feedback, setFeedback] = useState<FeedbackRequest[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [systemDark, setSystemDark] = useState(false);
  const firstSave = useRef(true);

  // hydrate
  useEffect(() => {
    const savedUsers = loadJSON<Partial<User> | null>(KEYS.profile, null);
    if (savedUsers) {
      setUsers((prev) => prev.map((u) => (u.id === currentUserId ? { ...u, ...savedUsers } : u)));
    }
    setProfileAppearance(mergeAppearance(loadJSON<Partial<ProfileAppearance> | null>(KEYS.profileAppearance, null)));
    setSpaceTheme(mergeTheme(loadJSON<Partial<SpaceTheme> | null>(KEYS.theme, null)));
    const c = loadJSON<Collection[] | null>(KEYS.collections, null);
    if (Array.isArray(c) && c.length) setCollections(c.map((x) => ({ ...x, appearance: { ...mockCollections[0].appearance, ...x.appearance } })));
    const p = loadJSON<Picture[] | null>(KEYS.pictures, null);
    if (Array.isArray(p)) setPictures(p);
    const cv = loadJSON<CanvasProject[] | null>(KEYS.canvases, null);
    if (Array.isArray(cv)) setCanvases(cv);
    const a = loadJSON<ActivityItem[] | null>(KEYS.activity, null);
    if (Array.isArray(a)) setActivity(a);
    const f = loadJSON<FeedbackRequest[] | null>(KEYS.feedback, null);
    if (Array.isArray(f)) setFeedback(f);

    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    setHydrated(true);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // persist
  useEffect(() => {
    if (!hydrated) return;
    if (firstSave.current) {
      firstSave.current = false;
    }
    saveJSON(KEYS.theme, spaceTheme);
    saveJSON(KEYS.profileAppearance, profileAppearance);
    saveJSON(KEYS.collections, collections);
    saveJSON(KEYS.pictures, pictures);
    saveJSON(KEYS.canvases, canvases);
    saveJSON(KEYS.activity, activity);
    saveJSON(KEYS.feedback, feedback);
    const me = users.find((u) => u.id === currentUserId);
    if (me) saveJSON(KEYS.profile, me);
  }, [hydrated, spaceTheme, profileAppearance, collections, pictures, canvases, activity, feedback, users]);

  // apply theme to document
  useEffect(() => {
    const effective: "light" | "dark" =
      spaceTheme.mode === "system" ? (systemDark ? "dark" : "light") : spaceTheme.mode;
    const pal = effective === "dark" ? spaceTheme.dark : spaceTheme.light;
    const root = document.documentElement;
    const t = (hex: string) => hexToRgb(hex).join(" ");
    const vars: Record<string, string> = {
      "--bg": t(pal.bg),
      "--bg-soft": t(pal.bgSoft),
      "--surface": t(pal.surface),
      "--surface-2": t(pal.surface2),
      "--ink": t(pal.ink),
      "--ink-soft": t(pal.inkSoft),
      "--primary": t(pal.primary),
      "--primary-ink": t(pal.primaryInk),
      "--accent": t(pal.accent),
      "--line": t(pal.line),
      "--nav": t(pal.nav),
      "--hover": t(pal.hover),
      "--danger": t(effective === "dark" ? "#e08a7a" : "#b5523f"),
      "--shadow": effective === "dark" ? "0 0 0" : "90 60 30",
    };
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    root.dataset.theme = effective;
    root.style.colorScheme = effective;
  }, [spaceTheme, systemDark]);

  const toast = useCallback((message: string, kind: Toast["kind"] = "success") => {
    const id = uid("toast");
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = useMemo(() => users.find((u) => u.id === currentUserId) ?? users[0], [users]);

  const membership = useCallback(
    (c: Collection) => c.members.find((m) => m.userId === currentUserId),
    []
  );

  const canUpload = useCallback(
    (c: Collection) => {
      const m = membership(c);
      if (!m) return false;
      if (m.role === "owner") return true;
      if (m.role === "viewer") return false;
      return c.permissions.upload === "collaborators";
    },
    [membership]
  );

  const canDeletePicture = useCallback(
    (p: Picture) => {
      const c = collections.find((x) => x.id === p.collectionId);
      if (!c) return p.uploaderId === currentUserId;
      const m = membership(c);
      if (!m) return false;
      if (m.role === "owner") return true;
      if (c.permissions.remove === "collaborators" && m.role === "editor") return true;
      if (c.permissions.remove === "uploader") return p.uploaderId === currentUserId;
      return false;
    },
    [collections, membership]
  );

  const canEditCollection = useCallback(
    (c: Collection) => {
      const m = membership(c);
      if (!m) return false;
      if (m.role === "owner") return true;
      return c.permissions.editDetails === "collaborators" && m.role === "editor";
    },
    [membership]
  );

  // ---------- Collection services ----------
  const createCollection: AppState["createCollection"] = useCallback(
    (input) => {
      const now = new Date().toISOString();
      const collabIds = (input.members ?? []).filter((m) => m.userId !== currentUserId);
      const col: Collection = {
        id: uid("c"),
        name: input.name,
        description: input.description ?? "",
        cover: input.cover ?? null,
        coverColor: input.coverColor ?? "#c9a27e",
        ownerId: currentUserId,
        members: [{ userId: currentUserId, role: "owner", joinedAt: now }, ...collabIds],
        invitations: [],
        pictureIds: [],
        privacy: input.privacy ?? "private",
        archived: false,
        createdAt: now,
        updatedAt: now,
        lastAccessedAt: now,
        appearance: {
          background: "#f7efe4",
          backgroundImage: null,
          accent: "#b0764f",
          text: "#43372c",
          cardRadius: 18,
          cardShadow: true,
          coverPosition: "50% 50%",
          layout: "grid",
          frame: "soft",
          ...(input.appearance ?? {}),
        },
        permissions: input.permissions ?? { upload: "collaborators", remove: "uploader", editDetails: "collaborators" },
      };
      setCollections((prev) => [col, ...prev]);
      setActivity((prev) => [
        { id: uid("a"), kind: "collection", userId: currentUserId, collectionId: col.id, text: `created the collection ${col.name}`, createdAt: now },
        ...prev,
      ]);
      return col;
    },
    []
  );

  const updateCollection: AppState["updateCollection"] = useCallback((id, patch) => {
    setCollections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c))
    );
  }, []);

  const updateCollectionAppearance: AppState["updateCollectionAppearance"] = useCallback((id, patch) => {
    setCollections((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, appearance: { ...c.appearance, ...patch }, updatedAt: new Date().toISOString() } : c
      )
    );
  }, []);

  const updateCollectionPermissions: AppState["updateCollectionPermissions"] = useCallback((id, patch) => {
    setCollections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, permissions: { ...c.permissions, ...patch } } : c))
    );
  }, []);

  const deleteCollection: AppState["deleteCollection"] = useCallback((id) => {
    setCollections((prev) => prev.filter((c) => c.id !== id));
    setPictures((prev) => prev.filter((p) => p.collectionId !== id));
  }, []);

  const setArchived: AppState["setArchived"] = useCallback((id, archived) => {
    setCollections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, archived, updatedAt: new Date().toISOString() } : c))
    );
  }, []);

  const touchCollection: AppState["touchCollection"] = useCallback((id) => {
    setCollections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, lastAccessedAt: new Date().toISOString() } : c))
    );
  }, []);

  const addPicture: AppState["addPicture"] = useCallback((collectionId, input) => {
    const now = new Date().toISOString();
    const pic: Picture = {
      id: uid("p"),
      collectionId,
      url: input.url,
      uploaderId: currentUserId,
      caption: input.caption ?? "",
      description: input.description ?? "",
      createdAt: now,
      width: input.width ?? 900,
      height: input.height ?? 700,
    };
    setPictures((prev) => [pic, ...prev]);
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? { ...c, pictureIds: [pic.id, ...c.pictureIds], updatedAt: now }
          : c
      )
    );
    setActivity((prev) => [
      { id: uid("a"), kind: "picture", userId: currentUserId, collectionId, text: `added a new picture to ${collections.find((c) => c.id === collectionId)?.name ?? "a collection"}`, createdAt: now },
      ...prev,
    ]);
    return pic;
  }, [collections]);

  const updatePicture: AppState["updatePicture"] = useCallback((id, patch) => {
    setPictures((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const removePicture: AppState["removePicture"] = useCallback((id) => {
    setPictures((prev) => prev.filter((p) => p.id !== id));
    setCollections((prev) =>
      prev.map((c) => ({ ...c, pictureIds: c.pictureIds.filter((pid) => pid !== id) }))
    );
  }, []);

  const inviteCollaborator: AppState["inviteCollaborator"] = useCallback(
    (collectionId, username) => {
      const q = username.trim().toLowerCase().replace(/^@/, "");
      if (!q) return { ok: false, message: "Enter a username to invite." };
      const user = users.find((u) => u.username.toLowerCase() === q);
      if (!user) return { ok: false, message: `No user found with the username “${username}”.` };
      if (user.id === currentUserId) return { ok: false, message: "You are already the owner of this space." };
      const col = collections.find((c) => c.id === collectionId);
      if (!col) return { ok: false, message: "Collection not found." };
      if (col.members.some((m) => m.userId === user.id)) return { ok: false, message: `${user.name} is already a collaborator.` };
      if (col.invitations.some((i) => i.userId === user.id && i.status === "pending")) return { ok: false, message: `An invitation to ${user.name} is already pending.` };
      const inv = { id: uid("inv"), userId: user.id, status: "pending" as const, invitedAt: new Date().toISOString(), invitedBy: currentUserId };
      setCollections((prev) => prev.map((c) => (c.id === collectionId ? { ...c, invitations: [inv, ...c.invitations] } : c)));
      setActivity((prev) => [
        { id: uid("a"), kind: "invite", userId: currentUserId, collectionId, text: `invited ${user.name} to ${col.name}`, createdAt: new Date().toISOString() },
        ...prev,
      ]);
      return { ok: true, message: `Invitation sent to ${user.name}.` };
    },
    [users, collections]
  );

  const cancelInvitation: AppState["cancelInvitation"] = useCallback((collectionId, invitationId) => {
    setCollections((prev) =>
      prev.map((c) => (c.id === collectionId ? { ...c, invitations: c.invitations.filter((i) => i.id !== invitationId) } : c))
    );
  }, []);

  const removeCollaborator: AppState["removeCollaborator"] = useCallback((collectionId, userId) => {
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId ? { ...c, members: c.members.filter((m) => m.userId !== userId) } : c
      )
    );
  }, []);

  const updateMemberRole: AppState["updateMemberRole"] = useCallback((collectionId, userId, role) => {
    setCollections((prev) =>
      prev.map((c) =>
        c.id === collectionId
          ? { ...c, members: c.members.map((m) => (m.userId === userId ? { ...m, role } : m)) }
          : c
      )
    );
  }, []);

  // ---------- Profile services ----------
  const updateProfile: AppState["updateProfile"] = useCallback((patch) => {
    setUsers((prev) => prev.map((u) => (u.id === currentUserId ? { ...u, ...patch } : u)));
  }, []);

  const updateProfileAppearance: AppState["updateProfileAppearance"] = useCallback((patch) => {
    setProfileAppearance((prev) => ({
      ...prev,
      ...patch,
      sections: patch.sections ? { ...prev.sections, ...patch.sections } : prev.sections,
      decorations: patch.decorations ? { ...prev.decorations, ...patch.decorations } : prev.decorations,
    }));
  }, []);

  const resetProfileAppearance = useCallback(() => {
    setProfileAppearance({ ...defaultProfileAppearance, decorations: { ...defaultProfileAppearance.decorations } });
  }, []);

  // ---------- Theme services ----------
  const updateSpaceTheme: AppState["updateSpaceTheme"] = useCallback((patch) => {
    setSpaceTheme((prev) => ({ ...prev, ...patch }));
  }, []);

  const applyThemePreset = useCallback((presetId: string) => {
    const preset = themePresets.find((p) => p.id === presetId);
    if (!preset) return;
    setSpaceTheme((prev) => ({
      ...prev,
      preset: preset.id,
      light: { ...preset.light },
      dark: { ...preset.dark },
    }));
  }, []);

  const resetSpaceTheme = useCallback(() => {
    setSpaceTheme({ ...defaultSpaceTheme, light: { ...defaultSpaceTheme.light }, dark: { ...defaultSpaceTheme.dark } });
  }, []);

  // ---------- Canvas services ----------
  const createCanvas: AppState["createCanvas"] = useCallback((input) => {
    const now = new Date().toISOString();
    const project: CanvasProject = {
      id: uid("cv"),
      name: input.name,
      width: input.width ?? 1080,
      height: input.height ?? 1080,
      background: input.background ?? "#f6efe4",
      backgroundImage: input.backgroundImage ?? null,
      elements: [],
      ownerId: currentUserId,
      createdAt: now,
      updatedAt: now,
      thumbnail: null,
    };
    setCanvases((prev) => [project, ...prev]);
    setActivity((prev) => [
      { id: uid("a"), kind: "canvas", userId: currentUserId, canvasId: project.id, text: `created the canvas ${project.name}`, createdAt: now },
      ...prev,
    ]);
    return project;
  }, []);

  const updateCanvas: AppState["updateCanvas"] = useCallback((id, patch, options) => {
    setCanvases((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, ...patch, updatedAt: options?.touch === false ? c.updatedAt : new Date().toISOString() } : c
      )
    );
  }, []);

  const deleteCanvas: AppState["deleteCanvas"] = useCallback((id) => {
    setCanvases((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const duplicateCanvas: AppState["duplicateCanvas"] = useCallback(
    (id) => {
      const src = canvases.find((c) => c.id === id);
      if (!src) return null;
      const now = new Date().toISOString();
      const copy: CanvasProject = {
        ...src,
        id: uid("cv"),
        name: `${src.name} copy`,
        createdAt: now,
        updatedAt: now,
        elements: src.elements.map((el) => ({ ...el, id: uid("e") })),
      };
      setCanvases((prev) => [copy, ...prev]);
      return copy;
    },
    [canvases]
  );

  // ---------- Feedback ----------
  const submitFeedback: AppState["submitFeedback"] = useCallback((input) => {
    const item: FeedbackRequest = { ...input, id: uid("fb"), createdAt: new Date().toISOString() };
    setFeedback((prev) => [item, ...prev]);
    return item;
  }, []);

  const resetDemoData = useCallback(() => {
    Object.values(KEYS).forEach((k) => {
      try {
        window.localStorage.removeItem(k);
      } catch {}
    });
    setCollections(mockCollections);
    setPictures(mockPictures);
    setCanvases(mockCanvasProjects);
    setActivity(mockActivity);
    setUsers(mockUsers);
    setProfileAppearance({ ...defaultProfileAppearance, decorations: { ...defaultProfileAppearance.decorations } });
    setSpaceTheme({ ...defaultSpaceTheme, light: { ...defaultSpaceTheme.light }, dark: { ...defaultSpaceTheme.dark } });
    setFeedback([]);
  }, []);

  const value: AppState = {
    hydrated,
    users,
    currentUser,
    profileAppearance,
    spaceTheme,
    collections,
    pictures,
    canvases,
    activity,
    feedback,
    toasts,
    toast,
    dismissToast,
    createCollection,
    updateCollection,
    updateCollectionAppearance,
    updateCollectionPermissions,
    deleteCollection,
    setArchived,
    touchCollection,
    addPicture,
    updatePicture,
    removePicture,
    inviteCollaborator,
    cancelInvitation,
    removeCollaborator,
    updateMemberRole,
    canUpload,
    canDeletePicture,
    canEditCollection,
    updateProfile,
    updateProfileAppearance,
    resetProfileAppearance,
    updateSpaceTheme,
    applyThemePreset,
    resetSpaceTheme,
    createCanvas,
    updateCanvas,
    deleteCanvas,
    duplicateCanvas,
    submitFeedback,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
