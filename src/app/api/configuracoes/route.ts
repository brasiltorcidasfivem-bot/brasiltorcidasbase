import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const settings = await prisma.systemSetting.findMany({ orderBy: [{ grupo: "asc" }, { key: "asc" }] });
  const modulos = await prisma.moduloConfig.findMany({ orderBy: { ordem: "asc" } });
  return NextResponse.json({ settings, modulos });
}

export async function PUT(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!["ADMIN_PRINCIPAL", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }
  const body = await request.json();
  const { settings } = body as { settings: { key: string; value: string }[] };
  for (const s of settings) {
    await prisma.systemSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }
  return NextResponse.json({ ok: true });
}
