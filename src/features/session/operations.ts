"use client";

import { useCallback } from "react";
import { apiPost } from "@/shared/lib/api";

/**
 * Sign out and return to the login page. A full page load clears all
 * client data so another profile can sign in on this browser.
 */
export async function logout(): Promise<void> {
  try {
    await apiPost("/auth/logout");
  } catch {
    // Even if the request fails, leave the app view.
  }
  window.location.assign("/login");
}

export function useLogout(): () => void {
  return useCallback(() => {
    void logout();
  }, []);
}
