import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { ComunidadeContent } from "./ComunidadeContent";

async function getData() {
  const agora = new Date();
  const inicioMes = new Date(agora.getFullYear(), agora.getMonth(), 1);

  const membros = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, role: true, active: true, avatar: true, createdAt: true,
      _count: { select: { tarefas: true, projetos: true, lives: true, videos: true } },
      logsAcesso: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
      membrosEquipe: { select: { projeto: { select: { nome: true, status: true, cor: true } } }, take: 5 },
    },
    orderBy: { name: "asc" },
  });

  const novosMes = membros.filter(m => new Date(m.createdAt) >= inicioMes).length;
  const totalAtivos = membros.filter(m => m.active).length;
  const totalAdmins = membros.filter(m => ["ADMIN_PRINCIPAL", "ADMIN"].includes(m.role)).length;

  return {
    membros: membros.map(m => ({
      id: m.id,
      name: m.name,
      email: m.email,
      role: m.role,
      active: m.active,
      avatar: m.avatar,
      createdAt: m.createdAt.toISOString(),
      ultimoAcesso: m.logsAcesso[0]?.createdAt.toISOString() ?? null,
      totalTarefas: m._count.tarefas,
      totalProjetos: m._count.projetos,
      totalLives: m._count.lives,
      totalVideos: m._count.videos,
      projetos: m.membrosEquipe.map(me => me.projeto),
    })),
    stats: { total: membros.length, ativos: totalAtivos, admins: totalAdmins, novosMes },
  };
}

export default async function ComunidadePage() {
  const session = await getServerSession(authOptions);
  const data = await getData();
  return (
    <div className="flex flex-col h-full">
      <Header title="Comunidade" subtitle="Gerencie membros, papéis e atividade da equipe" />
      <ComunidadeContent data={data} currentUserId={session!.user.id} currentUserRole={session!.user.role} />
    </div>
  );
}
