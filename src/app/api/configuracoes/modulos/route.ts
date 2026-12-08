import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PUT(request: Request) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  if (!["ADMIN_PRINCIPAL", "ADMIN"].includes(session.user.role)) {
    return NextResponse.json({ error: "Sem permissão" }, { status: 403 });
  }
  const body = await request.json();
  const { id, ativo, label, ordem } = body;
  const updated = await prisma.moduloConfig.update({
    where: { id },
    data: { ativo, label, ordem },
  });
  return NextResponse.json(updated);
}
