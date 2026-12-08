import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { RotinaContent } from "./RotinaContent";

async function getData(userId: string) {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const tomorrow = new Date(today.getTime() + 86400000);

  const [tarefas, eventos, habitos, notas] = await Promise.all([
    prisma.tarefa.findMany({
      where: { responsavelId: userId, status: { notIn: ["CONCLUIDA", "CANCELADA"] } },
      orderBy: [{ prioridade: "desc" }, { dataVencimento: "asc" }],
      take: 50,
    }),
    prisma.evento.findMany({
      where: { userId, dataInicio: { gte: now } },
      orderBy: { dataInicio: "asc" },
      take: 20,
    }),
    prisma.habito.findMany({
      where: { userId, ativo: true },
      include: { registros: { where: { data: { gte: today, lt: tomorrow } } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.nota.findMany({
      where: { userId },
      orderBy: [{ fixada: "desc" }, { updatedAt: "desc" }],
      take: 20,
    }),
  ]);

  // Serialize Date fields for client components
  const tarefasSer = tarefas.map(t => ({ ...t, dataVencimento: t.dataVencimento?.toISOString() ?? null }));
  const eventosSer = eventos.map(e => ({ ...e, dataInicio: e.dataInicio.toISOString(), dataFim: e.dataFim?.toISOString() ?? null }));
  const habitosSer = habitos.map(h => ({
    ...h,
    registros: h.registros.map(r => ({ ...r, data: r.data.toISOString() })),
  }));
  const notasSer = notas.map(n => ({ ...n, updatedAt: n.updatedAt.toISOString(), createdAt: n.createdAt.toISOString() }));

  return { tarefas: tarefasSer, eventos: eventosSer, habitos: habitosSer, notas: notasSer };
}

export default async function RotinaPage() {
  const session = await getServerSession(authOptions);
  const data = await getData(session!.user.id);
  return (
    <div className="flex flex-col h-full">
      <Header title="Rotina & Produtividade" subtitle="Suas tarefas, hábitos e agenda" />
      <RotinaContent data={data} />
    </div>
  );
}
