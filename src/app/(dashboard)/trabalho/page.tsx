import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { TrabalhoContent } from "./TrabalhoContent";

async function getData(userId: string) {
  const [membros, projetos, tarefas] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true, name: true, email: true, role: true, active: true, avatar: true, createdAt: true,
        _count: { select: { tarefas: true } },
        logsAcesso: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.projeto.findMany({
      include: { tarefas: true, membros: { include: { user: { select: { id: true, name: true, avatar: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.tarefa.findMany({
      where: { status: { notIn: ["CONCLUIDA", "CANCELADA"] } },
      include: { responsavel: { select: { id: true, name: true, avatar: true } } },
      orderBy: [{ prioridade: "desc" }, { dataVencimento: "asc" }],
      take: 50,
    }),
  ]);

  return {
    membros: membros.map(m => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
      ultimoAcesso: m.logsAcesso[0]?.createdAt.toISOString() ?? null,
      totalTarefas: m._count.tarefas,
    })),
    projetos: projetos.map(p => ({
      ...p,
      orcamento: p.orcamento ? Number(p.orcamento) : null,
      dataInicio: p.dataInicio?.toISOString() ?? null,
      dataFim: p.dataFim?.toISOString() ?? null,
    })),
    tarefas: tarefas.map(t => ({
      ...t,
      dataVencimento: t.dataVencimento?.toISOString() ?? null,
    })),
    totalMembros: membros.length,
    totalProjetos: projetos.length,
    totalTarefas: tarefas.length,
  };
}

export default async function TrabalhoPage() {
  const session = await getServerSession(authOptions);
  const data = await getData(session!.user.id);
  return (
    <div className="flex flex-col h-full">
      <Header title="Trabalho & Família" subtitle="Membros, projetos compartilhados e tarefas da equipe" />
      <TrabalhoContent data={data} currentUserId={session!.user.id} currentUserRole={session!.user.role} />
    </div>
  );
}
