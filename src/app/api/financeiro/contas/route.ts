import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  nome: z.string().min(1),
  tipo: z.string().min(1),
  banco: z.string().optional().nullable(),
  saldo: z.number().default(0),
  cor: z.string().default("#F97316"),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const contas = await prisma.contaBancaria.findMany({
    where: { userId: session.user.id, ativo: true },
    orderBy: { nome: "asc" },
  });
  return NextResponse.json(contas);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const conta = await prisma.contaBancaria.create({
    data: { ...parsed.data, userId: session.user.id },
  });
  return NextResponse.json(conta, { status: 201 });
}
