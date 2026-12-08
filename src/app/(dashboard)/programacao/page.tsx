import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { ProgramacaoContent } from "./ProgramacaoContent";

async function getData(userId: string) {
  const [servicos, servidores, bugs] = await Promise.all([
    prisma.servico.findMany({ where: { userId }, include: { bugs: true }, orderBy: { createdAt: "desc" } }),
    prisma.servidor.findMany({ where: { userId }, orderBy: { nome: "asc" } }),
    prisma.bug.findMany({ where: { servico: { userId } }, include: { servico: { select: { id: true, nome: true } } }, orderBy: { createdAt: "desc" } }),
  ]);
  return {
    servicos: servicos.map(s => ({ ...s, bugs: s.bugs.map(b => ({ ...b, createdAt: b.createdAt.toISOString(), updatedAt: b.updatedAt.toISOString() })) })),
    servidores,
    bugs: bugs.map(b => ({ ...b, createdAt: b.createdAt.toISOString(), updatedAt: b.updatedAt.toISOString() })),
  };
}

export default async function ProgramacaoPage() {
  const session = await getServerSession(authOptions);
  const data = await getData(session!.user.id);
  return (
    <div className="flex flex-col h-full">
      <Header title="Programação" subtitle="Projetos de software, servidores e bugs" />
      <ProgramacaoContent data={data} />
    </div>
  );
}
