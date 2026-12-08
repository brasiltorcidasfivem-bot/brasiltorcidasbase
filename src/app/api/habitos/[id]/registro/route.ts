import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const registro = await prisma.registroHabito.upsert({
    where: { habitoId_data: { habitoId: params.id, data: today } },
    update: { completo: true },
    create: { habitoId: params.id, data: today, completo: true },
  });
  return NextResponse.json(registro, { status: 201 });
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  await prisma.registroHabito.deleteMany({ where: { habitoId: params.id, data: today } });
  return NextResponse.json({ ok: true });
}
