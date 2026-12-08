import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const ano = parseInt(searchParams.get("ano") ?? String(new Date().getFullYear()));

  const inicio = new Date(ano, 0, 1);
  const fim = new Date(ano, 11, 31, 23, 59, 59);

  const transacoes = await prisma.transacao.findMany({
    where: { userId: session.user.id, data: { gte: inicio, lte: fim }, status: "PAGO" },
    include: { categoria: true },
    orderBy: { data: "asc" },
  });

  // Mensal: entradas e saídas por mês
  const meses = Array.from({ length: 12 }, (_, i) => ({
    mes: i + 1,
    nome: new Date(ano, i, 1).toLocaleString("pt-BR", { month: "short" }),
    entradas: 0,
    saidas: 0,
  }));

  for (const t of transacoes) {
    const mes = new Date(t.data).getMonth();
    if (t.tipo === "ENTRADA") meses[mes].entradas += Number(t.valor);
    if (t.tipo === "SAIDA") meses[mes].saidas += Number(t.valor);
  }

  // Por categoria (saídas)
  const catMap: Record<string, { nome: string; cor: string; total: number }> = {};
  for (const t of transacoes) {
    if (t.tipo !== "SAIDA") continue;
    const key = t.categoriaId ?? "sem-categoria";
    if (!catMap[key]) {
      catMap[key] = {
        nome: t.categoria?.nome ?? "Sem categoria",
        cor: t.categoria?.cor ?? "#6b7280",
        total: 0,
      };
    }
    catMap[key].total += Number(t.valor);
  }
  const porCategoria = Object.values(catMap).sort((a, b) => b.total - a.total).slice(0, 10);

  // Totais do ano
  const totalEntradas = transacoes.filter(t => t.tipo === "ENTRADA").reduce((a, t) => a + Number(t.valor), 0);
  const totalSaidas = transacoes.filter(t => t.tipo === "SAIDA").reduce((a, t) => a + Number(t.valor), 0);
  const saldoLiquido = totalEntradas - totalSaidas;

  return NextResponse.json({ meses, porCategoria, totalEntradas, totalSaidas, saldoLiquido, ano });
}
