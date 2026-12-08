import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { DashboardContent } from "./DashboardContent";

async function getDashboardData(userId: string) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  const [
    contas,
    transacoesDoMes,
    tarefasHoje,
    projetosAtivos,
    proximosEventos,
    livesProximas,
    tarefasPendentes,
    habitos,
  ] = await Promise.all([
    prisma.contaBancaria.findMany({ where: { userId, ativo: true } }),
    prisma.transacao.findMany({
      where: { userId, data: { gte: startOfMonth, lte: endOfMonth } },
      include: { categoria: true, conta: true },
      orderBy: { data: "desc" },
    }),
    prisma.tarefa.findMany({
      where: {
        responsavelId: userId,
        dataVencimento: {
          gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
          lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
        },
      },
      orderBy: { prioridade: "desc" },
    }),
    prisma.projeto.findMany({
      where: { responsavelId: userId, status: { in: ["EM_ANDAMENTO", "PLANEJAMENTO"] } },
      include: { tarefas: true },
      take: 5,
    }),
    prisma.evento.findMany({
      where: { userId, dataInicio: { gte: now } },
      orderBy: { dataInicio: "asc" },
      take: 5,
    }),
    prisma.live.findMany({
      where: { userId, dataHora: { gte: now }, status: { in: ["PLANEJADA"] } },
      orderBy: { dataHora: "asc" },
      take: 3,
    }),
    prisma.tarefa.count({
      where: { responsavelId: userId, status: { notIn: ["CONCLUIDA", "CANCELADA"] } },
    }),
    prisma.habito.findMany({
      where: { userId, ativo: true },
      include: {
        registros: {
          where: {
            data: {
              gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
              lt: new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1),
            },
          },
        },
      },
    }),
  ]);

  const totalSaldo = contas.reduce((acc, c) => acc + Number(c.saldo), 0);
  const entradas = transacoesDoMes.filter(t => t.tipo === "ENTRADA").reduce((acc, t) => acc + Number(t.valor), 0);
  const saidas = transacoesDoMes.filter(t => t.tipo === "SAIDA").reduce((acc, t) => acc + Number(t.valor), 0);
  const contasPendentes = transacoesDoMes.filter(t => t.status === "PENDENTE").length;

  // Dados do gráfico: últimos 6 meses
  const graficoDados = [];
  for (let i = 5; i >= 0; i--) {
    const mes = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const fimMes = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);
    const nomeMes = mes.toLocaleString("pt-BR", { month: "short" });
    const transacoesMes = await prisma.transacao.findMany({
      where: { userId, data: { gte: mes, lte: fimMes } },
      select: { tipo: true, valor: true },
    });
    graficoDados.push({
      mes: nomeMes.charAt(0).toUpperCase() + nomeMes.slice(1),
      entradas: transacoesMes.filter(t => t.tipo === "ENTRADA").reduce((a, t) => a + Number(t.valor), 0),
      saidas: transacoesMes.filter(t => t.tipo === "SAIDA").reduce((a, t) => a + Number(t.valor), 0),
    });
  }

  return {
    totalSaldo,
    entradas,
    saidas,
    contasPendentes,
    contas,
    transacoesRecentes: transacoesDoMes.slice(0, 8),
    tarefasHoje,
    projetosAtivos,
    proximosEventos,
    livesProximas,
    tarefasPendentes,
    habitos,
    graficoDados,
  };
}

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);
  const data = await getDashboardData(session!.user.id);

  return (
    <div className="flex flex-col h-full">
      <Header
        title="Dashboard"
        subtitle={`Bem-vindo, ${session?.user.name?.split(" ")[0]}!`}
      />
      <DashboardContent data={data} />
    </div>
  );
}
