import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { TipoVideo, StatusVideo } from "@prisma/client";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const video = await prisma.video.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!video) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const { tipo, status, dataPublicacao, ...rest } = await request.json();
  const updated = await prisma.video.update({
    where: { id: params.id },
    data: { ...rest, tipo: tipo as TipoVideo ?? undefined, status: status as StatusVideo ?? undefined, dataPublicacao: dataPublicacao ? new Date(dataPublicacao) : undefined },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  await prisma.video.deleteMany({ where: { id: params.id, userId: session.user.id } });
  return NextResponse.json({ ok: true });
}
