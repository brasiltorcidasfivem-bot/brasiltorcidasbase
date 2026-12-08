import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const existing = await prisma.projeto.findFirst({ where: { id: params.id, responsavelId: session.user.id } });
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  const body = await request.json();
  const { dataInicio, dataFim, ...rest } = body;
  const updated = await prisma.projeto.update({
    where: { id: params.id },
    data: {
      ...rest,
      dataInicio: dataInicio ? new Date(dataInicio) : null,
      dataFim: dataFim ? new Date(dataFim) : null,
    },
    include: { tarefas: true },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const existing = await prisma.projeto.findFirst({ where: { id: params.id, responsavelId: session.user.id } });
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  await prisma.tarefa.deleteMany({ where: { projetoId: params.id } });
  await prisma.projeto.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
