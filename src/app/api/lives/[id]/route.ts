import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusLive } from "@prisma/client";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const live = await prisma.live.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!live) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const { dataHora, status, receita, ...rest } = await request.json();
  const updated = await prisma.live.update({
    where: { id: params.id },
    data: {
      ...rest,
      status: status as StatusLive ?? undefined,
      dataHora: dataHora ? new Date(dataHora) : undefined,
      receita: receita != null ? Number(receita) : undefined,
    },
  });
  return NextResponse.json({ ...updated, dataHora: updated.dataHora.toISOString(), receita: updated.receita ? Number(updated.receita) : null });
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  await prisma.live.deleteMany({ where: { id: params.id, userId: session.user.id } });
  return NextResponse.json({ ok: true });
}
