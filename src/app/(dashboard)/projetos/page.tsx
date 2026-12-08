import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { ProjetosContent } from "./ProjetosContent";

async function getData(userId: string) {
  const projetos = await prisma.projeto.findMany({
    where: { responsavelId: userId },
    include: { tarefas: true, membros: { include: { user: true } } },
    orderBy: { createdAt: "desc" },
  });
  return { projetos };
}

export default async function ProjetosPage() {
  const session = await getServerSession(authOptions);
  const data = await getData(session!.user.id);
  return (
    <div className="flex flex-col h-full">
      <Header title="Projetos & Negócios" subtitle="Gerencie seus projetos e negócios" />
      <ProjetosContent data={data} userId={session!.user.id} />
    </div>
  );
}
