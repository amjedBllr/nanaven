import { redirect } from "next/navigation";
import CanvasEditorPage from "@/features/canvas/components/canvas-editor-page";
import { Toaster } from "@/app/(app)/_components/toaster";
import { getSessionUserId } from "@/server/lib/session";

export default async function Page() {
  if (!(await getSessionUserId())) redirect("/login");
  return (
    <>
      <CanvasEditorPage />
      <Toaster />
    </>
  );
}
