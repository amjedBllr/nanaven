import { redirect } from "next/navigation";
import { Sidebar, MobileNav } from "./_components/app-shell";
import { Toaster } from "./_components/toaster";
import { FeedbackButton } from "@/features/feedback/components/feedback-button";
import { NotificationFab } from "./_components/notification-fab";
import { StorageNotice } from "./_components/storage-notice";
import { getSessionUserId } from "@/server/lib/session";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await getSessionUserId())) redirect("/login");

  return (
    <div className="min-h-dvh bg-bg">
      <Sidebar />
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>
      <MobileNav />
      <NotificationFab />
      <FeedbackButton />
      <StorageNotice />
      <Toaster />
    </div>
  );
}
