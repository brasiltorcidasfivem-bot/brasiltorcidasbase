import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { ProjetosContent } from "./ProjetosContent";

async function getData(userId: string) {
  const [projetos, usuarios] = await Promise.all([
    prisma.projeto.findMany({
      where: { responsavelId: userId },
      include: {
        tarefas: { orderBy: [{ prioridade: "desc" }, { dataVencimento: "asc" }] },
        membros: { include: { user: { select: { id: true, name: true, email: true, avatar: true } } } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.user.findMany({ where: { active: true }, select: { id: true, name: true, email: true }, orderBy: { name: "asc" } }),
  ]);

  const projetosSer = projetos.map(p => ({
    ...p,
    orcamento: p.orcamento ? Number(p.orcamento) : null,
    investimento: p.investimento ? Number(p.investimento) : null,
    receita: p.receita ? Number(p.receita) : null,
    dataInicio: p.dataInicio?.toISOString() ?? null,
    dataFim: p.dataFim?.toISOString() ?? null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
    tarefas: p.tarefas.map(t => ({
      ...t,
      dataVencimento: t.dataVencimento?.toISOString() ?? null,
      createdAt: t.createdAt.toISOString(),
      updatedAt: t.updatedAt.toISOString(),
    })),
    membros: p.membros.map(m => ({ projetoId: m.projetoId, userId: m.userId, cargo: m.cargo, user: m.user })),
  }));

  return { projetos: projetosSer, usuarios };
}

export default async function ProjetosPage() {
  const session = await getServerSession(authOptions);
  const data = await getData(session!.user.id);
  return (
    <div className="flex flex-col h-full">
      <Header title="Projetos & Negócios" subtitle="Gerencie seus projetos, equipe e tarefas" />
      <ProjetosContent data={data} userId={session!.user.id} />
    </div>
  );
}
