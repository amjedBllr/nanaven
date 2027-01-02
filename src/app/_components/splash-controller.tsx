"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useAppSelector } from "@/store";
import { selectHydrated } from "@/store/app-slice";
import { LogoMark } from "@/shared/ui/logo";

const PUBLIC_PATHS = ["/", "/login", "/signup"];

/**
 * The launch splash screen. It is rendered by React (and included in the first
 * HTML), then fades out and unmounts through React state. React must own the
 * node: deleting it from the DOM directly breaks later page changes.
 */
export function SplashController() {
  const hydrated = useAppSelector(selectHydrated);
  const pathname = usePathname();
  const isPublic = PUBLIC_PATHS.includes(pathname ?? "");
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    if (!hydrated && !isPublic) return;
    started.current = true;
    const timer = window.setTimeout(() => setLeaving(true), isPublic ? 60 : 120);
    return () => window.clearTimeout(timer);
  }, [hydrated, isPublic]);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => setGone(true), 450);
    return () => window.clearTimeout(timer);
  }, [leaving]);

  if (gone) return null;

  return (
    <div
      id="nv-splash"
      role="status"
      aria-label="Opening Nanaven"
      className={leaving ? "nv-splash-hide" : undefined}
    >
      <div className="nv-splash-inner">
        <span className="nv-splash-halo" aria-hidden />
        <span className="nv-splash-mark">
          <LogoMark size={76} />
        </span>
        <span className="nv-splash-name">Nanaven</span>
        <span className="nv-splash-tag">a little place to keep things</span>
        <span className="nv-splash-bar" aria-hidden>
          <span className="nv-splash-bar-fill" />
        </span>
      </div>
    </div>
  );
}
