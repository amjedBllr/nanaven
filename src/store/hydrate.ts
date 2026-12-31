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

/**
 * Load the signed-in user's workspace from the API into the Redux store.
 * Returns "unauthenticated" when there is no valid session.
 */
export async function hydrateWorkspace(store: AppStore): Promise<"ok" | "unauthenticated"> {
  let me: { user: User | null };
  try {
    me = await apiGet<{ user: User | null }>("/auth/me");
  } catch (error) {
    if (apiStatus(error) === 401) return "unauthenticated";
    throw error;
  }
  if (!me.user) return "unauthenticated";

  const userId = me.user.id;
  store.dispatch(sessionActions.setSessionUserId(userId));

  const [profile, space, collections, canvases, users, notifications] = await Promise.all([
    apiGet<ProfileView>("/profiles/me"),
    apiGet<SpaceTheme>("/space"),
    apiGet<Collection[]>("/collections"),
    apiGet<CanvasProject[]>("/canvases"),
    apiGet<User[]>("/users"),
    apiGet<AppNotification[]>("/notifications").catch(() => [] as AppNotification[]),
  ]);

  // Load the pictures of every visible collection (including shared ones).
  const pictureLists = await Promise.all(
    collections.map((collection) =>
      apiGet<Picture[]>(`/images?collectionId=${encodeURIComponent(collection.id)}`)
    )
  );
  const pictures = pictureLists.flat();

  const { appearance, ...profileUser } = profile;
  const directory = new Map<string, User>();
  for (const user of [...users, me.user, profileUser]) directory.set(user.id, user);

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
