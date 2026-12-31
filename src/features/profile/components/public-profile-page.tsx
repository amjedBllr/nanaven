"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, UserRound } from "lucide-react";
import { apiErrorMessage, apiGet } from "@/shared/lib/api";
import type { Collection } from "@/features/collections/model";
import type { Picture } from "@/features/pictures/model";
import type { ProfileAppearance, User } from "../model";
import { ProfileView } from "./profile-view";
import { selectCurrentUser } from "../selectors";
import { useAppSelector } from "@/store";
import { Skeleton } from "@/shared/ui";

type ProfileViewDTO = User & { appearance: ProfileAppearance };
type PublicCollections = { collections: Collection[]; pictures: Picture[] };

/**
 * Read-only profile of another user, shown with the appearance they chose.
 * Opens from notifications, collaborators and any other place that shows a user.
 */
export function PublicProfilePage({ userId }: { userId: string }) {
  const router = useRouter();
  const currentUser = useAppSelector(selectCurrentUser);
  const [profile, setProfile] = useState<ProfileViewDTO | null>(null);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [pictures, setPictures] = useState<Picture[]>([]);
  const [error, setError] = useState("");

  const isSelf = Boolean(currentUser && currentUser.id === userId);

  useEffect(() => {
    if (isSelf) return;
    let alive = true;
    setProfile(null);
    setError("");
    void (async () => {
      try {
        const view = await apiGet<ProfileViewDTO>(`/profiles/${userId}`);
        if (!alive) return;
        setProfile(view);
        try {
          const extra = await apiGet<PublicCollections>(`/profiles/${userId}/collections`);
          if (!alive) return;
          setCollections(extra.collections);
          setPictures(extra.pictures);
        } catch {
          // Public collections are optional; the profile still shows without them.
        }
      } catch (err) {
        if (alive) setError(apiErrorMessage(err, "Could not load this profile."));
      }
    })();
    return () => {
      alive = false;
    };
  }, [userId, isSelf]);

  if (isSelf) {
    return (
      <div className="mx-auto max-w-md rounded-3xl border border-line bg-surface p-8 text-center shadow-soft">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-primary/15 text-primary">
          <UserRound className="h-6 w-6" />
        </span>
        <h1 className="mt-4 font-serif text-2xl font-semibold text-ink">This is your profile</h1>
        <p className="mt-2 text-sm text-ink-soft">Open your profile page to edit it or change how it looks.</p>
        <Link
          href="/profile"
          className="mt-5 inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-ink shadow-soft transition-all hover:brightness-105"
        >
          Open your profile
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Go back"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink-soft shadow-soft transition-colors hover:bg-hover hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">A profile in Nanaven</p>
          <h1 className="truncate font-serif text-2xl font-semibold text-ink sm:text-3xl">
            {profile ? profile.name : "Profile"}
          </h1>
        </div>
      </div>

      {error ? (
        <div className="rounded-3xl border border-line bg-surface p-8 text-center shadow-soft">
          <p className="text-sm text-ink-soft">{error}</p>
          <Link href="/home" className="mt-3 inline-block text-sm font-semibold text-primary hover:underline">
            Back to home
          </Link>
        </div>
      ) : !profile ? (
        <div className="space-y-4">
          <Skeleton className="h-44 w-full rounded-3xl" />
          <Skeleton className="h-72 w-full rounded-3xl" />
        </div>
      ) : (
        <>
          {(() => {
            const { appearance, ...user } = profile;
            return (
              <ProfileView
                user={user}
                appearance={appearance}
                collections={collections}
                pictures={pictures}
                users={[user]}
                interactive={false}
              />
            );
          })()}
          <p className="text-xs text-ink-soft">
            This is how {profile.name} shaped their corner. Colours, fonts and decorations belong to their profile only.
          </p>
        </>
      )}
    </div>
  );
}
