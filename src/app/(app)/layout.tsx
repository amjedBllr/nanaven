import { Sidebar, MobileNav } from "@/components/shell";
import { Toaster } from "@/components/toaster";
import { FeedbackButton } from "@/components/feedback";
import { StorageNotice } from "@/components/storage-notice";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg">
      <Sidebar />
      <div className="lg:pl-64">
        <main className="mx-auto w-full max-w-6xl px-4 pb-32 pt-6 sm:px-6 lg:px-10 lg:pb-16 lg:pt-10">
          {children}
        </main>
      </div>
      <MobileNav />
      <FeedbackButton />
      <StorageNotice />
      <Toaster />
    </div>
  );
}
