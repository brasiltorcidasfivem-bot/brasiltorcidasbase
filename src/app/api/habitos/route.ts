import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const { nome, frequencia, meta, cor } = body;
  if (!nome) return NextResponse.json({ error: "Nome obrigatório" }, { status: 400 });
  const habito = await prisma.habito.create({
    data: { nome, frequencia: frequencia || "diario", meta: meta || 1, cor: cor || "#F97316", userId: session.user.id },
  });
  return NextResponse.json(habito, { status: 201 });
}
