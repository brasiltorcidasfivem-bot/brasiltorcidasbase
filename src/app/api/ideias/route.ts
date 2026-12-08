import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const { titulo, descricao, categoria } = body;
  if (!titulo) return NextResponse.json({ error: "Título obrigatório" }, { status: 400 });
  const ideia = await prisma.ideia.create({
    data: { titulo, descricao: descricao || null, categoria: categoria || null, userId: session.user.id },
  });
  return NextResponse.json(ideia, { status: 201 });
}
