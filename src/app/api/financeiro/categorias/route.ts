import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  nome: z.string().min(1),
  tipo: z.enum(["ENTRADA", "SAIDA", "TRANSFERENCIA"]),
  cor: z.string().default("#F97316"),
  icone: z.string().optional().nullable(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const categorias = await prisma.categoriaFinanceira.findMany({
    where: { userId: session.user.id },
    orderBy: [{ tipo: "asc" }, { nome: "asc" }],
  });
  return NextResponse.json(categorias);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const cat = await prisma.categoriaFinanceira.create({
    data: { ...parsed.data, userId: session.user.id },
  });
  return NextResponse.json(cat, { status: 201 });
}
