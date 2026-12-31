import { describe, expect, it, vi } from "vitest";
import {
  STORAGE_ERRORS,
  createIndexedDbBackend,
  loadDomain,
  saveDomain,
  type DomainKeys,
  type KeyValueStore,
  type KVBackend,
} from "@/shared/lib/storage";
import { loadAllDomains, persistenceDescriptors, subscribePersistence } from "@/store/persistence";
import { makeStore } from "@/store";
import { picturesActions } from "@/features/pictures";
import { spaceThemeActions } from "@/features/appearance";

const keysOf = (domain: string): DomainKeys => {
  const found = persistenceDescriptors.find((d) => d.keys.domain === domain);
  if (!found) throw new Error(`no descriptor for ${domain}`);
  return found.keys;
};

function memoryLS(): KeyValueStore & { data: Map<string, string>; writes: string[] } {
  const data = new Map<string, string>();
  const writes: string[] = [];
  return {
    data,
    writes,
    getItem: (k) => (data.has(k) ? (data.get(k) as string) : null),
    setItem: (k, v) => {
      writes.push(k);
      data.set(k, v);
    },
    removeItem: (k) => {
      data.delete(k);
    },
  };
}

function memoryBackend(): KVBackend & { data: Map<string, string>; writes: string[] } {
  const data = new Map<string, string>();
  const writes: string[] = [];
  return {
    data,
    writes,
    get: async (k) => (data.has(k) ? (data.get(k) as string) : null),
    set: async (k, v) => {
      writes.push(k);
      data.set(k, v);
    },
    remove: async (k) => {
      data.delete(k);
    },
  };
}

describe("non-destructive migration from nanaven:v1:* localStorage", () => {
  it("copies legacy large data to IndexedDB, keeps the legacy key, and reads it back from IndexedDB", async () => {
    const ls = memoryLS();
    const backend = memoryBackend();
    const picturesKeys = keysOf("pictures");
    expect(picturesKeys.legacyKey).toBe("nanaven:v1:pictures");
    expect(picturesKeys.v2Key).toBe("nanaven:v2:pictures");
    const legacy = [
      { id: "p_legacy", collectionId: "c_slow", url: "data:image/jpeg;base64,AAAA", uploaderId: "u_nana", caption: "Old saved photo", description: "", createdAt: "2025-01-01T00:00:00.000Z", width: 10, height: 10 },
    ];
    ls.data.set(picturesKeys.legacyKey, JSON.stringify(legacy));

    const first = await loadDomain(picturesKeys, backend, ls);
    expect(first.source).toBe("localStorage");
    expect(first.migrated).toBe(true);
    expect((first.value as typeof legacy)[0].caption).toBe("Old saved photo");
    // Old data is still readable in localStorage.
    expect(ls.data.get(picturesKeys.legacyKey)).toContain("Old saved photo");
    // New copy lives in IndexedDB.
    expect(backend.data.get(picturesKeys.v2Key as string)).toContain("Old saved photo");

    const second = await loadDomain(picturesKeys, backend, ls);
    expect(second.source).toBe("indexeddb");
    expect((second.value as typeof legacy)[0].caption).toBe("Old saved photo");
  });

  it("keeps legacy data readable when IndexedDB migration fails", async () => {
    const ls = memoryLS();
    const failing: KVBackend = {
      get: async () => {
        throw new Error("idb down");
      },
      set: async () => {
        throw new Error("idb down");
      },
      remove: async () => {},
    };
    const collectionKeys = keysOf("collections");
    const legacy = [{ id: "c_old", name: "Old collection" }];
    ls.data.set(collectionKeys.legacyKey, JSON.stringify(legacy));

    const res = await loadDomain(collectionKeys, failing, ls);
    expect(res.source).toBe("localStorage");
    expect(res.migrated).toBe(false);
    expect(res.value).toEqual(legacy);
    expect(res.error).toBeTruthy();
    expect(ls.data.get(collectionKeys.legacyKey)).toContain("Old collection");
  });

  it("loads all domains and reports errors without dropping data", async () => {
    const ls = memoryLS();
    const backend = memoryBackend();
    ls.data.set("nanaven:v1:space-theme", JSON.stringify({ mode: "dark", preset: "parchment" }));
    ls.data.set("nanaven:v1:profile", JSON.stringify({ name: "Old Nana" }));
    const all = await loadAllDomains(backend, ls);
    expect(all.loaded.theme.value).toMatchObject({ mode: "dark" });
    expect(all.loaded.profile.value).toMatchObject({ name: "Old Nana" });
    expect(all.errors).toEqual([]);
    expect(all.actions.length).toBeGreaterThanOrEqual(2);
  });
});

describe("per-domain persistence and failure surfacing", () => {
  it("persists only the changed domain", async () => {
    const ls = memoryLS();
    const backend = memoryBackend();
    const store = makeStore();
    const stop = subscribePersistence(store, { backend, ls, delayMs: 0 });

    // Let the initial snapshot settle, then change only pictures.
    const pic = {
      id: "p_new",
      collectionId: "c_slow",
      url: "data:image/jpeg;base64,BBBB",
      uploaderId: "u_nana",
      caption: "New",
      description: "",
      createdAt: "2026-01-01T00:00:00.000Z",
      width: 10,
      height: 10,
    };
    store.dispatch(picturesActions.addPicture(pic));
    await new Promise((r) => setTimeout(r, 30));

    expect(backend.writes).toEqual(["nanaven:v2:pictures"]);
    expect(backend.data.get("nanaven:v2:pictures") as string).toContain("p_new");
    // No other bucket was rewritten.
    expect(ls.writes).toEqual([]);
    stop();
  });

  it("writes small domains to localStorage only and never serializes the whole store", async () => {
    const ls = memoryLS();
    const backend = memoryBackend();
    const store = makeStore();
    const stop = subscribePersistence(store, { backend, ls, delayMs: 0 });
    store.dispatch(spaceThemeActions.setThemeMode("dark"));
    await new Promise((r) => setTimeout(r, 30));
    expect(ls.writes).toEqual(["nanaven:v1:space-theme"]);
    expect(backend.writes).toEqual([]);
    expect(ls.data.get("nanaven:v1:space-theme")).toContain("dark");
    stop();
  });

  it("surfaces quota errors instead of silently dropping data", async () => {
    const ls = memoryLS();
    ls.setItem = (k, v) => {
      ls.writes.push(k);
      const err = new Error("quota");
      err.name = "QuotaExceededError";
      if (k === "nanaven:v1:space-theme") throw err;
      ls.data.set(k, v);
    };
    const backend = memoryBackend();
    const onError = vi.fn();
    const store = makeStore();
    const stop = subscribePersistence(store, { backend, ls, delayMs: 0, onError });
    store.dispatch(spaceThemeActions.setThemeMode("dark"));
    await new Promise((r) => setTimeout(r, 30));
    expect(onError).toHaveBeenCalledWith(STORAGE_ERRORS.quota);
    expect(ls.data.has("nanaven:v1:space-theme")).toBe(false);
    stop();
  });

  it("returns a quota error from saveDomain when storage is full", async () => {
    const ls = memoryLS();
    ls.setItem = () => {
      const err = new Error("full");
      err.name = "QuotaExceededError";
      throw err;
    };
    const res = await saveDomain(keysOf("feedback"), "[]", null, ls);
    expect(res.ok).toBe(false);
    expect(res.error).toBe(STORAGE_ERRORS.quota);
  });

  it("uses a real IndexedDB backend (fake-indexeddb) for large domains", async () => {
    const backend = createIndexedDbBackend();
    await backend.set("k", "v");
    expect(await backend.get("k")).toBe("v");
    await backend.remove("k");
    expect(await backend.get("k")).toBeNull();
  });
});
