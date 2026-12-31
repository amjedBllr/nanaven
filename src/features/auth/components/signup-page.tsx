"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera } from "lucide-react";
import { apiErrorMessage, apiPost, apiUpload } from "@/shared/lib/api";
import { compressImageToBlob } from "@/shared/lib/image-upload";
import { Button, Field, Input, LogoMark } from "@/shared/ui";

const USERNAME_PATTERN = /^[a-zA-Z0-9_]{3,24}$/;

export function SignupPage() {
  const [username, setUsername] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<string | null>(null);

  // Release the preview URL when the page unmounts.
  useEffect(() => {
    return () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  function chooseAvatar(file: File | null) {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setAvatarPreview(null);
    setAvatarFile(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("The profile picture must be an image.");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("The profile picture must be 8 MB or less.");
      return;
    }
    previewRef.current = URL.createObjectURL(file);
    setAvatarPreview(previewRef.current);
    setAvatarFile(file);
    setError("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanUsername = username.trim();
    const cleanName = displayName.trim();
    if (!USERNAME_PATTERN.test(cleanUsername)) {
      setError("Username must be 3 to 24 characters: letters, numbers, or underscores.");
      return;
    }
    if (!cleanName) {
      setError("Enter a display name.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await apiPost("/auth/register", { username: cleanUsername, password, displayName: cleanName });

      // The account exists now. The avatar is optional, so a failed upload
      // must not block the sign-up.
      if (avatarFile) {
        try {
          const blob = await compressImageToBlob(avatarFile, 512, 0.85);
          const form = new FormData();
          form.append("file", blob, "avatar.jpg");
          await apiUpload("/profiles/me/avatar", form);
        } catch {
          // The user can add a profile picture later from the profile page.
        }
      }

      // A full page load gives the new session a clean app state.
      window.location.assign("/home");
    } catch (err) {
      setError(apiErrorMessage(err, "Could not create the account."));
      setBusy(false);
    }
  }

  return (
    <div className="w-full">
      <div className="mb-6 flex flex-col items-center text-center">
        <Link href="/" aria-label="Nanaven home" className="transition-transform hover:scale-105">
          <LogoMark size={56} />
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink">Make your little place</h1>
        <p className="mt-1 text-sm text-ink-soft">Just a username, a password, and a name. You can add the rest later.</p>
      </div>

      <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-surface p-6 shadow-soft">
        <div className="flex items-center gap-4">
          <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full border border-line bg-bg-soft text-ink-soft">
            {avatarPreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarPreview} alt="Profile picture preview" className="h-full w-full object-cover" />
            ) : (
              <Camera className="h-5 w-5" aria-hidden />
            )}
          </div>
          <div className="min-w-0">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="rounded-full border border-line bg-surface px-4 py-2 text-sm font-semibold text-ink transition-colors hover:bg-hover"
            >
              {avatarFile ? "Change picture" : "Add a profile picture"}
            </button>
            <p className="mt-1 text-xs text-ink-soft">Optional. PNG, JPG or WebP, up to 8 MB.</p>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(event) => {
                chooseAvatar(event.target.files?.[0] ?? null);
                event.target.value = "";
              }}
            />
          </div>
        </div>

        <Field label="Username" required htmlFor="signup-username" hint="3 to 24 letters, numbers, or underscores. No email needed.">
          <Input
            id="signup-username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="nana"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            maxLength={24}
          />
        </Field>

        <Field label="Display name" required htmlFor="signup-name">
          <Input
            id="signup-name"
            name="name"
            autoComplete="name"
            placeholder="Nana"
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            maxLength={60}
          />
        </Field>

        <Field label="Password" required htmlFor="signup-password" hint="At least 6 characters.">
          <Input
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="Choose a password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </Field>

        {error ? (
          <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
            {error}
          </p>
        ) : null}

        <Button type="submit" size="lg" className="w-full" loading={busy}>
          Create account
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-primary hover:underline">
          Sign in
        </Link>
      </p>
      <p className="mt-2 text-center text-xs text-ink-soft">
        <Link href="/" className="hover:text-primary hover:underline">
          Back to the welcome page
        </Link>
      </p>
    </div>
  );
}
