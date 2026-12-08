import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const { titulo, descricao, dataInicio, dataFim, local, tipo } = body;
  if (!titulo || !dataInicio) return NextResponse.json({ error: "Dados obrigatórios" }, { status: 400 });
  const evento = await prisma.evento.create({
    data: { titulo, descricao: descricao || null, dataInicio: new Date(dataInicio), dataFim: dataFim ? new Date(dataFim) : null, local: local || null, tipo: tipo || null, userId: session.user.id },
  });
  return NextResponse.json(evento, { status: 201 });
}
