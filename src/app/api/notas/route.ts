import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { titulo, conteudo } = await request.json();
  if (!titulo || !conteudo) return NextResponse.json({ error: "Dados obrigatórios" }, { status: 400 });
  const nota = await prisma.nota.create({ data: { titulo, conteudo, userId: session.user.id } });
  return NextResponse.json(nota, { status: 201 });
}
