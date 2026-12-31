import { notFound } from "next/navigation";
import { PublicProfilePage } from "@/features/profile/components/public-profile-page";

/** Read-only preview of another user's profile. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[a-f0-9]{24}$/i.test(id)) notFound();
  return <PublicProfilePage userId={id} />;
}
