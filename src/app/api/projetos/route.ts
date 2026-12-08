import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { StatusProjeto } from "@prisma/client";
import { z } from "zod";

const schema = z.object({
  nome: z.string().min(1),
  descricao: z.string().optional().nullable(),
  categoria: z.string().optional().nullable(),
  status: z.string().default("PLANEJAMENTO"),
  cor: z.string().default("#F97316"),
  orcamento: z.number().optional().nullable(),
  dataInicio: z.string().optional().nullable(),
  dataFim: z.string().optional().nullable(),
});

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const projetos = await prisma.projeto.findMany({
    where: { responsavelId: session.user.id },
    include: { tarefas: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(projetos);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { dataInicio, dataFim, ...rest } = parsed.data;
  const projeto = await prisma.projeto.create({
    data: {
      ...rest,
      status: (rest.status as StatusProjeto) ?? StatusProjeto.PLANEJAMENTO,
      dataInicio: dataInicio ? new Date(dataInicio) : null,
      dataFim: dataFim ? new Date(dataFim) : null,
      responsavelId: session.user.id,
    },
    include: { tarefas: true, membros: true },
  });
  return NextResponse.json(projeto, { status: 201 });
}
