import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  descricao: z.string().min(1),
  valor: z.number().positive(),
  tipo: z.enum(["ENTRADA", "SAIDA", "TRANSFERENCIA"]),
  data: z.string(),
  status: z.enum(["PENDENTE", "PAGO", "CANCELADO", "AGENDADO"]).optional().default("PAGO"),
  contaId: z.string().min(1),
  categoriaId: z.string().optional().nullable(),
  recorrente: z.boolean().optional().default(false),
  parcelas: z.number().optional().nullable(),
  parcelaAtual: z.number().optional().nullable(),
  observacoes: z.string().optional().nullable(),
});

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const mes = searchParams.get("mes");
  const ano = searchParams.get("ano");
  const tipo = searchParams.get("tipo");
  const page = parseInt(searchParams.get("page") ?? "1");
  const limit = parseInt(searchParams.get("limit") ?? "50");

  const where: any = { userId: session.user.id };

  if (mes && ano) {
    const start = new Date(parseInt(ano), parseInt(mes) - 1, 1);
    const end = new Date(parseInt(ano), parseInt(mes), 0);
    where.data = { gte: start, lte: end };
  }
  if (tipo && tipo !== "TODOS") where.tipo = tipo;

  const [total, transacoes] = await Promise.all([
    prisma.transacao.count({ where }),
    prisma.transacao.findMany({
      where,
      include: { categoria: true, conta: true },
      orderBy: { data: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
  ]);

  return NextResponse.json({ transacoes, total, page, pages: Math.ceil(total / limit) });
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { descricao, valor, tipo, data, status, contaId, categoriaId, recorrente, parcelas, parcelaAtual, observacoes } = parsed.data;

  const conta = await prisma.contaBancaria.findFirst({ where: { id: contaId, userId: session.user.id } });
  if (!conta) return NextResponse.json({ error: "Conta não encontrada" }, { status: 404 });

  const transacao = await prisma.transacao.create({
    data: {
      descricao,
      valor,
      tipo,
      data: new Date(data),
      status: status ?? "PAGO",
      contaId,
      categoriaId: categoriaId || null,
      recorrente: recorrente ?? false,
      parcelas: parcelas || null,
      parcelaAtual: parcelaAtual || null,
      observacoes: observacoes || null,
      userId: session.user.id,
    },
    include: { categoria: true, conta: true },
  });

  // Atualiza saldo da conta
  if (status === "PAGO") {
    const delta = tipo === "ENTRADA" ? valor : -valor;
    await prisma.contaBancaria.update({
      where: { id: contaId },
      data: { saldo: { increment: delta } },
    });
  }

  return NextResponse.json(transacao, { status: 201 });
}
