import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { ProgramacaoContent } from "./ProgramacaoContent";

async function getData(userId: string) {
  const [servicos, servidores] = await Promise.all([
    prisma.servico.findMany({ where: { userId }, include: { bugs: true }, orderBy: { createdAt: "desc" } }),
    prisma.servidor.findMany({ where: { userId }, orderBy: { nome: "asc" } }),
  ]);
  return { servicos, servidores };
}

export default async function ProgramacaoPage() {
  const session = await getServerSession(authOptions);
  const data = await getData(session!.user.id);
  return (
    <div className="flex flex-col h-full">
      <Header title="Programação" subtitle="Projetos de software e servidores" />
      <ProgramacaoContent data={data} />
    </div>
  );
}
