import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const { nome, descricao, status, tecnologias, versao, repositorio, urlProducao } = body;
  if (!nome) return NextResponse.json({ error: "Nome obrigatório" }, { status: 400 });
  const servico = await prisma.servico.create({
    data: {
      nome, descricao: descricao || null, status: status || "em_desenvolvimento",
      tecnologias: tecnologias || [], versao: versao || null,
      repositorio: repositorio || null, urlProducao: urlProducao || null,
      userId: session.user.id,
    },
  });
  return NextResponse.json(servico, { status: 201 });
}
