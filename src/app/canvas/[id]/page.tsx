"use client";

import dynamic from "next/dynamic";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";

const CanvasEditor = dynamic(() => import("@/components/canvas/editor"), {
  ssr: false,
  loading: () => (
    <div className="grid h-dvh place-items-center bg-bg-soft">
      <Loader2 className="h-6 w-6 nv-spin text-primary" />
    </div>
  ),
});

export default function CanvasEditorPage() {
  const params = useParams<{ id: string }>();
  return <CanvasEditor projectId={String(params?.id ?? "")} />;
}
