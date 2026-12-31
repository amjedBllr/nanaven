import { redirect } from "next/navigation";
import { getSessionUserId } from "@/server/lib/session";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getSessionUserId()) redirect("/home");

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-bg px-4 py-10">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-accent/20 blur-3xl" aria-hidden />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-72 w-72 rounded-full bg-primary/15 blur-3xl" aria-hidden />
      <div className="relative w-full max-w-md">{children}</div>
    </div>
  );
}
