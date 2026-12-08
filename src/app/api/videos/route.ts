import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const body = await request.json();
  const { titulo, plataforma, tipo, status, link } = body;
  if (!titulo) return NextResponse.json({ error: "Título obrigatório" }, { status: 400 });
  const video = await prisma.video.create({
    data: { titulo, plataforma: plataforma || "YouTube", tipo: tipo || "VIDEO", status: status || "IDEIA", link: link || null, userId: session.user.id },
  });
  return NextResponse.json(video, { status: 201 });
}
