import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });

  const isAdmin = ["ADMIN_PRINCIPAL", "ADMIN"].includes(session.user.role);
  const isSelf = session.user.id === params.id;

  // Admins can edit anyone; users can only update their own social/bio fields
  if (!isAdmin && !isSelf) {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }

  const body = await request.json();

  const data: Record<string, unknown> = {};

  // Admin-only fields
  if (isAdmin) {
    if (body.role !== undefined) data.role = body.role as UserRole;
    if (body.active !== undefined) data.active = body.active;
    if (body.name !== undefined) data.name = body.name;
  }

  // Self or admin can update social/bio
  if (isAdmin || isSelf) {
    if (body.bio !== undefined)       data.bio       = body.bio       || null;
    if (body.youtube !== undefined)   data.youtube   = body.youtube   || null;
    if (body.tiktok !== undefined)    data.tiktok    = body.tiktok    || null;
    if (body.instagram !== undefined) data.instagram = body.instagram || null;
    if (body.kwai !== undefined)      data.kwai      = body.kwai      || null;
    if (body.twitter !== undefined)   data.twitter   = body.twitter   || null;
    if (body.twitch !== undefined)    data.twitch    = body.twitch    || null;
    if (body.facebook !== undefined)  data.facebook  = body.facebook  || null;
  }

  const updated = await prisma.user.update({
    where: { id: params.id },
    data,
    select: {
      id: true, name: true, email: true, role: true, active: true,
      bio: true, youtube: true, tiktok: true, instagram: true,
      kwai: true, twitter: true, twitch: true, facebook: true,
    },
  });

  return NextResponse.json(updated);
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (session.user.role !== "ADMIN_PRINCIPAL") {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }
  if (params.id === session.user.id) {
    return NextResponse.json({ error: "Não pode excluir a si mesmo" }, { status: 400 });
  }
  await prisma.user.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
