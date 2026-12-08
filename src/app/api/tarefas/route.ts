import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const tarefas = await prisma.tarefa.findMany({
    where: { responsavelId: session.user.id },
    orderBy: [{ prioridade: "desc" }, { dataVencimento: "asc" }],
  });
  return NextResponse.json(tarefas);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const { titulo, descricao, prioridade, dataVencimento, projetoId } = body;
  if (!titulo) return NextResponse.json({ error: "Título obrigatório" }, { status: 400 });
  const tarefa = await prisma.tarefa.create({
    data: {
      titulo,
      descricao: descricao || null,
      prioridade: prioridade || "MEDIA",
      dataVencimento: dataVencimento ? new Date(dataVencimento) : null,
      projetoId: projetoId || null,
      responsavelId: session.user.id,
    },
  });
  return NextResponse.json(tarefa, { status: 201 });
}
