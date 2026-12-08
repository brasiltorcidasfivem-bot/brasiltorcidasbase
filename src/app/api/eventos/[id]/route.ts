import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const existing = await prisma.evento.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  const body = await request.json();
  const { titulo, descricao, dataInicio, dataFim, local, tipo } = body;
  const updated = await prisma.evento.update({
    where: { id: params.id },
    data: {
      titulo,
      descricao: descricao ?? null,
      dataInicio: dataInicio ? new Date(dataInicio) : undefined,
      dataFim: dataFim ? new Date(dataFim) : null,
      local: local ?? null,
      tipo: tipo ?? null,
    },
  });
  return NextResponse.json({ ...updated, dataInicio: updated.dataInicio.toISOString(), dataFim: updated.dataFim?.toISOString() ?? null });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  await prisma.evento.deleteMany({ where: { id: params.id, userId: session.user.id } });
  return NextResponse.json({ ok: true });
}
