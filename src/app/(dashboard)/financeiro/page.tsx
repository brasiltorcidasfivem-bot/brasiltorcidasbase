import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { FinanceiroContent } from "./FinanceiroContent";

async function getFinanceiroData(userId: string) {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

  const [contas, categorias, transacoes, metas] = await Promise.all([
    prisma.contaBancaria.findMany({ where: { userId, ativo: true }, orderBy: { nome: "asc" } }),
    prisma.categoriaFinanceira.findMany({ where: { userId }, orderBy: [{ tipo: "asc" }, { nome: "asc" }] }),
    prisma.transacao.findMany({
      where: { userId, data: { gte: startOfMonth, lte: endOfMonth } },
      include: { categoria: true, conta: true },
      orderBy: { data: "desc" },
    }),
    prisma.metaFinanceira.findMany({
      where: { userId },
      orderBy: [{ concluida: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const totalSaldo = contas.reduce((acc, c) => acc + Number(c.saldo), 0);
  const entradas = transacoes.filter(t => t.tipo === "ENTRADA").reduce((acc, t) => acc + Number(t.valor), 0);
  const saidas = transacoes.filter(t => t.tipo === "SAIDA").reduce((acc, t) => acc + Number(t.valor), 0);
  const pendentes = transacoes.filter(t => t.status === "PENDENTE").reduce((acc, t) => acc + Number(t.valor), 0);

  // Serialize Decimal and Date for client components
  const contasSer = contas.map(c => ({ ...c, saldo: Number(c.saldo) }));
  const transacoesSer = transacoes.map(t => ({
    ...t,
    valor: Number(t.valor),
    data: t.data.toISOString(),
  }));
  const metasSer = metas.map(m => ({
    ...m,
    valor: Number(m.valor),
    valorAtual: Number(m.valorAtual),
    dataAlvo: m.dataAlvo?.toISOString() ?? null,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  }));

  return { contas: contasSer, categorias, transacoes: transacoesSer, metas: metasSer, totalSaldo, entradas, saidas, pendentes };
}

export default async function FinanceiroPage() {
  const session = await getServerSession(authOptions);
  const data = await getFinanceiroData(session!.user.id);

  return (
    <div className="flex flex-col h-full">
      <Header title="Financeiro" subtitle="Controle completo das suas finanças" />
      <FinanceiroContent data={data} />
    </div>
  );
}
