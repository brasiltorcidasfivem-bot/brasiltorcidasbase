import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const existing = await prisma.habito.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!existing) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });
  const body = await request.json();
  const { nome, frequencia, meta, cor, ativo } = body;
  const updated = await prisma.habito.update({
    where: { id: params.id },
    data: { nome, frequencia, meta: meta ? parseInt(meta) : undefined, cor, ativo },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  await prisma.registroHabito.deleteMany({ where: { habitoId: params.id } });
  await prisma.habito.deleteMany({ where: { id: params.id, userId: session.user.id } });
  return NextResponse.json({ ok: true });
}
