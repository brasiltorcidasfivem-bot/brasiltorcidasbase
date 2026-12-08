import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Prioridade } from "@prisma/client";

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const servicoId = searchParams.get("servicoId");

  const where = servicoId
    ? { servicoId, servico: { userId: session.user.id } }
    : { servico: { userId: session.user.id } };

  const bugs = await prisma.bug.findMany({ where, orderBy: [{ status: "asc" }, { prioridade: "desc" }, { createdAt: "desc" }] });
  return NextResponse.json(bugs);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const { titulo, descricao, status, prioridade, servicoId } = await request.json();
  if (!titulo || !servicoId) return NextResponse.json({ error: "Campos obrigatórios" }, { status: 400 });

  const servico = await prisma.servico.findFirst({ where: { id: servicoId, userId: session.user.id } });
  if (!servico) return NextResponse.json({ error: "Serviço não encontrado" }, { status: 404 });

  const bug = await prisma.bug.create({
    data: { titulo, descricao: descricao || null, status: status || "aberto", prioridade: (prioridade as Prioridade) || Prioridade.MEDIA, servicoId },
  });
  return NextResponse.json(bug, { status: 201 });
}
