import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const servico = await prisma.servico.findFirst({ where: { id: params.id, userId: session.user.id } });
  if (!servico) return NextResponse.json({ error: "Não encontrado" }, { status: 404 });

  const body = await request.json();
  const { tecnologias, ...rest } = body;
  const updated = await prisma.servico.update({
    where: { id: params.id },
    data: {
      ...rest,
      tecnologias: tecnologias ? (Array.isArray(tecnologias) ? tecnologias : tecnologias.split(",").map((t: string) => t.trim())) : undefined,
    },
    include: { bugs: true },
  });
  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  await prisma.servico.deleteMany({ where: { id: params.id, userId: session.user.id } });
  return NextResponse.json({ ok: true });
}
