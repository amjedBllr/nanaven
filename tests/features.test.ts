import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { makeStore } from "@/store";
import { loadAllDomains } from "@/store/persistence";
import {
  canDeletePictureFor,
  canEditCollectionFor,
  canUploadCollection,
  collectionsActions,
  mockCollections,
} from "@/features/collections";
import { mockPictures } from "@/features/pictures";
import {
  canEditCanvasFor,
  canInviteCanvasFor,
  canvasesActions,
  mockCanvasProjects,
  withCanvasDefaults,
  type CanvasProject,
} from "@/features/canvas";
import { selectCurrentUserId } from "@/features/session";
import { usersActions } from "@/features/profile";

const slow = mockCollections.find((c) => c.id === "c_slow")!;
const studio = mockCollections.find((c) => c.id === "c_studio")!;
const film = mockCollections.find((c) => c.id === "c_film")!;
const miraPicture = mockPictures.find((p) => p.id === "p_13")!; // in c_studio, uploaded by u_mira
const nanaPicture = mockPictures.find((p) => p.id === "p_11")!; // in c_film, uploaded by u_nana

describe("feature-owned collection policies", () => {
  it("applies upload, edit and delete rules from collection membership and permissions", () => {
    // Slow Mornings: upload by collaborators, edit details by collaborators, remove by uploader.
    expect(canUploadCollection(slow, "u_mira")).toBe(true);
    expect(canEditCollectionFor(slow, "u_mira")).toBe(true);
    // Studio: viewer cannot upload or edit.
    expect(canUploadCollection(studio, "u_nana")).toBe(false);
    expect(canEditCollectionFor(studio, "u_nana")).toBe(false);
    // Film Roll: owner-only upload.
    expect(canUploadCollection(film, "u_nana")).toBe(true);
    expect(canUploadCollection(film, "u_mira")).toBe(false);
    // Remove rules.
    // Studio Notes: only the owner can remove pictures, and Nana is a viewer.
    expect(canDeletePictureFor(miraPicture, Object.fromEntries(mockCollections.map((c) => [c.id, c])), "u_nana")).toBe(false);
    expect(canDeletePictureFor(miraPicture, Object.fromEntries(mockCollections.map((c) => [c.id, c])), "u_mira")).toBe(true);
    expect(canDeletePictureFor(nanaPicture, Object.fromEntries(mockCollections.map((c) => [c.id, c])), "u_nana")).toBe(true);
    expect(canDeletePictureFor(miraPicture, Object.fromEntries(mockCollections.map((c) => [c.id, c])), "u_theo")).toBe(false);
  });
});

describe("canvas sharing model and permissions", () => {
  it("fills sharing defaults for canvases saved before sharing existed", () => {
    const legacy = { ...mockCanvasProjects[0] } as Partial<CanvasProject>;
    delete legacy.members;
    delete legacy.invitations;
    delete legacy.privacy;
    delete legacy.permissions;
    const fixed = withCanvasDefaults(legacy as CanvasProject);
    expect(fixed.members).toEqual([{ userId: legacy.ownerId, role: "owner", joinedAt: legacy.createdAt }]);
    expect(fixed.invitations).toEqual([]);
    expect(fixed.privacy).toBe("private");
    expect(fixed.permissions).toEqual({ edit: "owner", invite: "owner" });
  });

  it("hydrates old saved canvases with defaults through setCanvases", () => {
    const store = makeStore();
    const old = { ...mockCanvasProjects[0], id: "cv_old" } as Partial<CanvasProject> & { id: string; ownerId: string; createdAt: string };
    delete old.members;
    delete old.invitations;
    delete old.privacy;
    delete old.permissions;
    store.dispatch(canvasesActions.setCanvases([old as CanvasProject]));
    const saved = store.getState().canvases.byId["cv_old"];
    expect(saved.members).toHaveLength(1);
    expect(saved.privacy).toBe("private");
  });

  it("checks editor and invite permissions for canvas collaborators", () => {
    const project: CanvasProject = {
      ...mockCanvasProjects[0],
      members: [
        { userId: "u_nana", role: "owner", joinedAt: "2026-01-01T00:00:00.000Z" },
        { userId: "u_mira", role: "editor", joinedAt: "2026-01-02T00:00:00.000Z" },
      ],
      permissions: { edit: "collaborators", invite: "owner" },
    };
    expect(canEditCanvasFor(project, "u_nana")).toBe(true);
    expect(canEditCanvasFor(project, "u_mira")).toBe(true);
    expect(canInviteCanvasFor(project, "u_mira")).toBe(false);
    expect(canEditCanvasFor({ ...project, permissions: { edit: "owner", invite: "collaborators" } }, "u_mira")).toBe(false);
  });
});

describe("deterministic reducers and session identity", () => {
  it("uses the timestamp from the action payload instead of the clock", () => {
    const store = makeStore();
    const at = "2030-05-06T07:08:09.000Z";
    store.dispatch(collectionsActions.updateCollection({ id: "c_slow", patch: { name: "Renamed" }, updatedAt: at }));
    expect(store.getState().collections.byId["c_slow"].updatedAt).toBe(at);
    store.dispatch(collectionsActions.touchCollection({ id: "c_slow", at }));
    expect(store.getState().collections.byId["c_slow"].lastAccessedAt).toBe(at);
    store.dispatch(canvasesActions.updateCanvas({ id: "cv_1", patch: { name: "Renamed canvas" }, updatedAt: at }));
    expect(store.getState().canvases.byId["cv_1"].updatedAt).toBe(at);
  });

  it("reads the signed-in user from the session slice, not from component code", () => {
    const store = makeStore();
    expect(selectCurrentUserId(store.getState())).toBe("u_nana");
    store.dispatch(usersActions.updateUser({ id: selectCurrentUserId(store.getState()), patch: { name: "Nana Updated" } }));
    expect(store.getState().users.byId["u_nana"].name).toBe("Nana Updated");
  });

  it("hydrates saved domains through feature-owned hydrate actions", async () => {
    const data = new Map<string, string>();
    data.set(
      "nanaven:v1:canvases",
      JSON.stringify([{ ...mockCanvasProjects[0], id: "cv_saved", members: undefined, invitations: undefined, privacy: undefined, permissions: undefined }])
    );
    const ls = {
      getItem: (k: string) => (data.has(k) ? (data.get(k) as string) : null),
      setItem: (k: string, v: string) => {
        data.set(k, v);
      },
      removeItem: (k: string) => {
        data.delete(k);
      },
    };
    const all = await loadAllDomains(null, ls);
    const store = makeStore();
    for (const action of all.actions) store.dispatch(action);
    expect(store.getState().canvases.byId["cv_saved"]?.members).toHaveLength(1);
  });
});

describe("feature folder rules", () => {
  it("gives every feature an index.ts and keeps all UI files under components/", () => {
    const featuresDir = path.join(process.cwd(), "src", "features");
    const features = fs.readdirSync(featuresDir, { withFileTypes: true }).filter((d) => d.isDirectory());
    expect(features.length).toBeGreaterThan(0);
    for (const feature of features) {
      expect(fs.existsSync(path.join(featuresDir, feature.name, "index.ts")), `${feature.name}/index.ts`).toBe(true);
      const files = fs.readdirSync(path.join(featuresDir, feature.name), { recursive: true }) as string[];
      for (const file of files) {
        const rel = file.split(path.sep).join("/");
        if (rel.endsWith(".tsx")) {
          expect(rel.startsWith("components/"), `${feature.name}/${rel} must live in components/`).toBe(true);
        }
      }
    }
  });
});

describe("route URLs stay the same", () => {
  it("keeps every page entry file at its original route path", () => {
    const root = process.cwd();
    const routes: Array<[string, string]> = [
      ["src/app/page.tsx", "/"],
      ["src/app/(app)/home/page.tsx", "/home"],
      ["src/app/(app)/collections/page.tsx", "/collections"],
      ["src/app/(app)/collections/[id]/page.tsx", "/collections/[id]"],
      ["src/app/(app)/canvas/page.tsx", "/canvas"],
      ["src/app/canvas/[id]/page.tsx", "/canvas/[id]"],
      ["src/app/(app)/notifications/page.tsx", "/notifications"],
      ["src/app/(app)/profile/page.tsx", "/profile"],
      ["src/app/(app)/profile/appearance/page.tsx", "/profile/appearance"],
      ["src/app/(app)/settings/page.tsx", "/settings"],
      ["src/app/(app)/settings/appearance/page.tsx", "/settings/appearance"],
    ];
    for (const [file] of routes) {
      expect(fs.existsSync(path.join(root, file)), file).toBe(true);
    }
  });
});
