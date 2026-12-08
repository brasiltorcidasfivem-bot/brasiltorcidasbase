import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const conta = await prisma.contaBancaria.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!conta) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const body = await request.json();
  const updated = await prisma.contaBancaria.update({ where: { id: params.id }, data: body });
  return NextResponse.json(updated);
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const conta = await prisma.contaBancaria.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!conta) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  await prisma.contaBancaria.update({ where: { id: params.id }, data: { ativo: false } });
  return NextResponse.json({ ok: true });
}
