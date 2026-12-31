import { useMemo } from "react";
import { useAppDispatch, type AppThunk } from "@/store";
import { apiDelete, apiPatch, apiUpload } from "@/shared/lib/api";
import { toastError } from "@/store/notify";
import { collectionsActions } from "@/features/collections/slice";
import type { Picture } from "./model";
import { picturesActions } from "./slice";

/** Upload one compressed picture blob to a collection. The server sends it to Cloudinary. */
export const uploadPictureThunk =
  (collectionId: string, blob: Blob, caption = "", description = ""): AppThunk<Promise<Picture>> =>
  async (dispatch) => {
    const form = new FormData();
    form.append("file", blob, "picture.jpg");
    form.append("collectionId", collectionId);
    if (caption) form.append("caption", caption);
    if (description) form.append("description", description);
    const pic = await apiUpload<Picture>("/images", form);
    dispatch(picturesActions.addPicture(pic));
    dispatch(collectionsActions.addPictureToCollection({ collectionId, pictureId: pic.id, at: pic.createdAt }));
    return pic;
  };

export const removePictureThunk =
  (id: string): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    try {
      await apiDelete(`/images/${id}`);
      dispatch(picturesActions.removePicture(id));
      dispatch(collectionsActions.removePictureFromCollections(id));
      return true;
    } catch (error) {
      toastError(dispatch, error, "Could not delete the picture.");
      return false;
    }
  };

const updatePictureThunk =
  (id: string, patch: Partial<Picture>): AppThunk<Promise<boolean>> =>
  async (dispatch) => {
    const body: Record<string, unknown> = {};
    if ("caption" in patch) body.caption = patch.caption;
    if ("description" in patch) body.description = patch.description;
    try {
      const updated = await apiPatch<Picture>(`/images/${id}`, body);
      dispatch(picturesActions.updatePicture({ id, patch: updated }));
      return true;
    } catch (error) {
      toastError(dispatch, error, "Could not save the picture details.");
      return false;
    }
  };

export function usePictureActions() {
  const dispatch = useAppDispatch();
  return useMemo(
    () => ({
      uploadPicture: (collectionId: string, blob: Blob, caption = "", description = "") =>
        dispatch(uploadPictureThunk(collectionId, blob, caption, description)),
      updatePicture: (id: string, patch: Partial<Picture>) => dispatch(updatePictureThunk(id, patch)),
      removePicture: (id: string) => dispatch(removePictureThunk(id)),
    }),
    [dispatch]
  );
}
