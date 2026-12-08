import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prioridade } from "@prisma/client";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const bug = await prisma.bug.findFirst({ where: { id: params.id, servico: { userId: session.user.id } } });
  if (!bug) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const { titulo, descricao, status, prioridade } = await request.json();
  const updated = await prisma.bug.update({
    where: { id: params.id },
    data: { titulo: titulo ?? undefined, descricao: descricao ?? undefined, status: status ?? undefined, prioridade: (prioridade as Prioridade) ?? undefined },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  await prisma.bug.deleteMany({ where: { id: params.id, servico: { userId: session.user.id } } });
  return NextResponse.json({ ok: true });
}
