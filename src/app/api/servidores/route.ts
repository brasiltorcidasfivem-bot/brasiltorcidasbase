import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const { nome, endereco, sistemaOperacional, finalidade, status, linkGerenciamento } = body;
  if (!nome) return NextResponse.json({ error: "Nome obrigatório" }, { status: 400 });
  const servidor = await prisma.servidor.create({
    data: {
      nome, endereco: endereco || null, sistemaOperacional: sistemaOperacional || null,
      finalidade: finalidade || null, status: status || "ativo",
      linkGerenciamento: linkGerenciamento || null, userId: session.user.id,
    },
  });
  return NextResponse.json(servidor, { status: 201 });
}
