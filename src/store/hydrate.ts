import { apiGet, apiStatus } from "@/shared/lib/api";
import { sessionActions } from "@/features/session";
import { profileAppearanceActions, usersActions, type ProfileAppearance, type User } from "@/features/profile";
import { spaceThemeActions, type SpaceTheme } from "@/features/appearance";
import { collectionsActions, type Collection } from "@/features/collections";
import { picturesActions, type Picture } from "@/features/pictures";
import { canvasesActions, type CanvasProject } from "@/features/canvas";
import { activityActions } from "@/features/activity";
import { notificationsActions, type AppNotification } from "@/features/notifications";
import { feedbackActions } from "@/features/feedback";
import { appActions } from "./app-slice";
import type { AppStore } from "./index";

type ProfileView = User & { appearance: ProfileAppearance };

/** One response with everything the signed-in app needs. */
interface WorkspacePayload {
  profile: ProfileView;
  space: SpaceTheme;
  collections: Collection[];
  canvases: CanvasProject[];
  notifications: AppNotification[];
  pictures: Picture[];
  users: User[];
}

/**
 * Load the signed-in user's workspace from the API into the Redux store.
 * Returns "unauthenticated" when there is no valid session.
 */
export async function hydrateWorkspace(store: AppStore): Promise<"ok" | "unauthenticated"> {
  let data: WorkspacePayload;
  try {
    data = await apiGet<WorkspacePayload>("/workspace");
  } catch (error) {
    if (apiStatus(error) === 401) return "unauthenticated";
    throw error;
  }

  const { profile, space, collections, canvases, notifications, pictures, users } = data;
  const { appearance, ...profileUser } = profile;
  const directory = new Map<string, User>();
  for (const user of [...users, profileUser]) directory.set(user.id, user);

  store.dispatch(sessionActions.setSessionUserId(profile.id));
  store.dispatch(usersActions.setUsers(Array.from(directory.values())));
  store.dispatch(profileAppearanceActions.hydrateProfileAppearance(appearance));
  store.dispatch(spaceThemeActions.hydrateSpaceTheme(space));
  store.dispatch(collectionsActions.setCollections(collections));
  store.dispatch(picturesActions.setPictures(pictures));
  store.dispatch(canvasesActions.setCanvases(canvases));
  store.dispatch(activityActions.setActivity([]));
  store.dispatch(notificationsActions.setNotifications(notifications));
  store.dispatch(feedbackActions.setFeedback([]));
  store.dispatch(appActions.setStorageError(null));
  return "ok";
}
