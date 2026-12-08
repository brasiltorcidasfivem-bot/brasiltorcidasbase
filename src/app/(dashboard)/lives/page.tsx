import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { LivesContent } from "./LivesContent";

async function getData(userId: string) {
  const [lives, videos, ideias] = await Promise.all([
    prisma.live.findMany({ where: { userId }, orderBy: { dataHora: "desc" }, take: 50 }),
    prisma.video.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 }),
    prisma.ideia.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);
  // Serialize Date fields for client components
  const livesSer = lives.map(l => ({ ...l, dataHora: l.dataHora.toISOString(), receita: l.receita ? Number(l.receita) : null }));
  return { lives: livesSer, videos, ideias };
}

export default async function LivesPage() {
  const session = await getServerSession(authOptions);
  const data = await getData(session!.user.id);
  return (
    <div className="flex flex-col h-full">
      <Header title="Lives & Conteúdo" subtitle="Central Nando Clipper — YouTube, TikTok, Kwai, Twitch" />
      <LivesContent data={data} />
    </div>
  );
}
