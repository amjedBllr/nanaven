import { useEffect, useState } from "react";
import { apiGet } from "@/shared/lib/api";
import type { User } from "./model";

/**
 * Search collaborator candidates with the exact username.
 * The query is normalized (trim, optional @, lowercase) and the server returns
 * only the user whose username matches the full input.
 */
export function useExactUserSearch(query: string): { results: User[]; loading: boolean } {
  const [results, setResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const clean = query.trim().replace(/^@/, "");
    if (!clean) {
      setResults([]);
      setLoading(false);
      return;
    }
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const users = await apiGet<User[]>(`/users?search=${encodeURIComponent(clean)}`);
        if (active) setResults(Array.isArray(users) ? users : []);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  return { results, loading };
}
