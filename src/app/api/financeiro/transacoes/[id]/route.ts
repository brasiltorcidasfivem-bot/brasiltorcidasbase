import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  descricao: z.string().min(1).optional(),
  valor: z.number().positive().optional(),
  tipo: z.enum(["ENTRADA", "SAIDA", "TRANSFERENCIA"]).optional(),
  data: z.string().optional(),
  status: z.enum(["PENDENTE", "PAGO", "CANCELADO", "AGENDADO"]).optional(),
  contaId: z.string().optional(),
  categoriaId: z.string().nullable().optional(),
  observacoes: z.string().nullable().optional(),
});

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const existing = await prisma.transacao.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const updated = await prisma.transacao.update({
    where: { id: params.id },
    data: {
      ...parsed.data,
      data: parsed.data.data ? new Date(parsed.data.data) : undefined,
    },
    include: { categoria: true, conta: true },
  });

  return NextResponse.json(updated);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const existing = await prisma.transacao.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  // Reverter saldo se estava PAGO
  if (existing.status === "PAGO") {
    const delta = existing.tipo === "ENTRADA" ? -Number(existing.valor) : Number(existing.valor);
    await prisma.contaBancaria.update({
      where: { id: existing.contaId },
      data: { saldo: { increment: delta } },
    });
  }

  await prisma.transacao.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
