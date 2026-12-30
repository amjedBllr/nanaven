import { describe, expect, it } from "vitest";
import {
  makeStore,
  addPictureThunk,
  removePictureThunk,
  selectCollectionById,
  selectPictureCountByCollection,
  selectProfileStats,
  selectRecentPictures,
  selectUploadableCollections,
  deleteCollectionThunk,
} from "@/lib/store";

describe("normalized selectors and picture counts", () => {
  it("keeps countByCollection in sync when pictures are added and removed", () => {
    const store = makeStore();
    const before = selectPictureCountByCollection(store.getState());
    const start = before["c_slow"] ?? 0;

    const pic = store.dispatch(
      addPictureThunk("c_slow", { url: "data:image/jpeg;base64,AAAA", caption: "New" })
    );
    expect(selectPictureCountByCollection(store.getState())["c_slow"]).toBe(start + 1);
    const col = selectCollectionById(store.getState(), "c_slow");
    expect(col?.pictureIds[0]).toBe(pic.id);

    store.dispatch(removePictureThunk(pic.id));
    expect(selectPictureCountByCollection(store.getState())["c_slow"]).toBe(start);
    expect(selectCollectionById(store.getState(), "c_slow")?.pictureIds).not.toContain(pic.id);
  });

  it("returns the same array reference when nothing changed", () => {
    const store = makeStore();
    const state = store.getState();
    const a = selectPictureCountByCollection(state);
    const b = selectPictureCountByCollection(state);
    expect(a).toBe(b);
    const r1 = selectRecentPictures(state);
    const r2 = selectRecentPictures(state);
    expect(r1).toBe(r2);
  });

  it("computes profile and upload statistics with indexes", () => {
    const store = makeStore();
    const { stats, owned } = selectProfileStats(store.getState());
    expect(stats.collections).toBe(owned.length);
    expect(stats.pictures).toBeGreaterThan(0);
    expect(stats.contributions).toBeGreaterThan(0);
    const uploadable = selectUploadableCollections(store.getState());
    expect(uploadable.every((c) => !c.archived)).toBe(true);
  });

  it("deleting a collection also removes its pictures", () => {
    const store = makeStore();
    const countBefore = selectPictureCountByCollection(store.getState())["c_slow"] ?? 0;
    expect(countBefore).toBeGreaterThan(0);
    store.dispatch(deleteCollectionThunk("c_slow"));
    expect(selectCollectionById(store.getState(), "c_slow")).toBeUndefined();
    expect(selectPictureCountByCollection(store.getState())["c_slow"]).toBeUndefined();
  });
});
