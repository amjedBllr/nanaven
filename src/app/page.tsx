import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { LandingPage } from "@/features/landing";
import { getSessionUserId } from "@/server/lib/session";

export const metadata: Metadata = {
  title: "Nanaven — A little place for everything worth keeping",
  description:
    "Nanaven is a cozy private scrapbook for picture collections, creative canvases and shared moments. Sign up with just a username and password.",
};

export default async function Page() {
  if (await getSessionUserId()) redirect("/home");
  return <LandingPage />;
}
