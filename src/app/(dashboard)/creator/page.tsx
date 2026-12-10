import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import CreatorContent from "./CreatorContent";

export const metadata = { title: "Creator Tools — LIFE OS" };

export default async function CreatorPage() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  return <CreatorContent />;
}
