import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const schema = z.object({
  nome: z.string().min(1),
  valor: z.number().positive(),
  valorAtual: z.number().min(0).optional().default(0),
  dataAlvo: z.string().optional().nullable(),
  cor: z.string().optional().default("#F97316"),
  icone: z.string().optional().nullable(),
  descricao: z.string().optional().nullable(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const metas = await prisma.metaFinanceira.findMany({
    where: { userId: session.user.id },
    orderBy: [{ concluida: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json(metas);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });

  const { dataAlvo, ...rest } = parsed.data;
  const meta = await prisma.metaFinanceira.create({
    data: {
      ...rest,
      dataAlvo: dataAlvo ? new Date(dataAlvo) : null,
      userId: session.user.id,
    },
  });
  return NextResponse.json(meta, { status: 201 });
}
