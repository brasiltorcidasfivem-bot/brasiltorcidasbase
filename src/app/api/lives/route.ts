import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const { titulo, plataforma, dataHora, status, link } = body;
  if (!titulo || !dataHora) return NextResponse.json({ error: "Dados obrigatórios" }, { status: 400 });
  const live = await prisma.live.create({
    data: { titulo, plataforma: plataforma || "YouTube", dataHora: new Date(dataHora), status: status || "PLANEJADA", link: link || null, userId: session.user.id },
  });
  return NextResponse.json(live, { status: 201 });
}
