import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const membros = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, role: true, active: true, avatar: true, createdAt: true,
      _count: { select: { tarefas: true, projetos: true } },
      logsAcesso: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(membros.map(m => ({
    ...m,
    createdAt: m.createdAt.toISOString(),
    ultimoAcesso: m.logsAcesso[0]?.createdAt.toISOString() ?? null,
    totalTarefas: m._count.tarefas,
    totalProjetos: m._count.projetos,
  })));
}
