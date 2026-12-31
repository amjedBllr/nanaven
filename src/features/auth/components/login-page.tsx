"use client";

import { useState } from "react";
import Link from "next/link";
import { apiErrorMessage, apiPost } from "@/shared/lib/api";
import { Button, Field, Input, LogoMark } from "@/shared/ui";

export function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim() || !password) {
      setError("Enter your username and password.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await apiPost("/auth/login", { username: username.trim(), password });
      // A full page load gives the new session a clean app state.
      window.location.assign("/home");
    } catch (err) {
      setError(apiErrorMessage(err, "Could not sign in."));
      setBusy(false);
    }
  }

  return (
    <div className="w-full">
      <div className="mb-6 flex flex-col items-center text-center">
        <Link href="/" aria-label="Nanaven home" className="transition-transform hover:scale-105">
          <LogoMark size={56} />
        </Link>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-ink">Welcome back</h1>
        <p className="mt-1 text-sm text-ink-soft">Sign in to your little place.</p>
      </div>

      <form onSubmit={submit} className="space-y-4 rounded-3xl border border-line bg-surface p-6 shadow-soft">
        <Field label="Username" required htmlFor="login-username">
          <Input
            id="login-username"
            name="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="your username"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </Field>

        <Field label="Password" required htmlFor="login-password">
          <Input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            placeholder="your password"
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
          Sign in
        </Button>
      </form>

      <p className="mt-4 text-center text-sm text-ink-soft">
        New here?{" "}
        <Link href="/signup" className="font-semibold text-primary hover:underline">
          Create an account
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
