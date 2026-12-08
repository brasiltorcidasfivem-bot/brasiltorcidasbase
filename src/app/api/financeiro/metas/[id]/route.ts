import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = await request.json();
  const { dataAlvo, ...rest } = body;

  const meta = await prisma.metaFinanceira.findFirst({
    where: { id: params.id, userId: session.user.id },
  });
  if (!meta) return NextResponse.json({ error: "Não encontrada" }, { status: 404 });

  const valorAtual = Number(rest.valorAtual ?? meta.valorAtual);
  const valor = Number(rest.valor ?? meta.valor);

  const updated = await prisma.metaFinanceira.update({
    where: { id: params.id },
    data: {
      ...rest,
      valor: rest.valor ? Number(rest.valor) : undefined,
      valorAtual,
      concluida: valorAtual >= valor,
      dataAlvo: dataAlvo !== undefined ? (dataAlvo ? new Date(dataAlvo) : null) : undefined,
    },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  await prisma.metaFinanceira.deleteMany({
    where: { id: params.id, userId: session.user.id },
  });
  return NextResponse.json({ ok: true });
}
