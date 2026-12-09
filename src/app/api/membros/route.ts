import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const membros = await prisma.user.findMany({
    select: {
      id: true, name: true, email: true, role: true, active: true, avatar: true, createdAt: true,
      bio: true, youtube: true, tiktok: true, instagram: true,
      kwai: true, twitter: true, twitch: true, facebook: true,
      _count: { select: { tarefas: true, projetos: true, lives: true, videos: true } },
      logsAcesso: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true } },
    },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(membros.map(m => ({
    id: m.id, name: m.name, email: m.email, role: m.role, active: m.active, avatar: m.avatar,
    bio: m.bio, youtube: m.youtube, tiktok: m.tiktok, instagram: m.instagram,
    kwai: m.kwai, twitter: m.twitter, twitch: m.twitch, facebook: m.facebook,
    createdAt: m.createdAt.toISOString(),
    ultimoAcesso: m.logsAcesso[0]?.createdAt.toISOString() ?? null,
    totalTarefas: m._count.tarefas,
    totalProjetos: m._count.projetos,
    totalLives: m._count.lives,
    totalVideos: m._count.videos,
  })));
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!["ADMIN_PRINCIPAL", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }

  const { name, email, password, role } = await request.json();
  if (!name?.trim() || !email?.trim() || !password?.trim()) {
    return NextResponse.json({ error: "Nome, email e senha são obrigatórios" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: "Email já está em uso" }, { status: 409 });

  const hashed = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({
    data: { name: name.trim(), email: email.trim().toLowerCase(), password: hashed, role: role ?? "COLABORADOR" },
    select: {
      id: true, name: true, email: true, role: true, active: true, createdAt: true,
      bio: true, youtube: true, tiktok: true, instagram: true,
      kwai: true, twitter: true, twitch: true, facebook: true,
    },
  });

  return NextResponse.json({ ...user, createdAt: user.createdAt.toISOString() }, { status: 201 });
}
