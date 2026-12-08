import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Header } from "@/components/layout/Header";
import { ConfiguracoesContent } from "./ConfiguracoesContent";

async function getData() {
  const [settings, modulos] = await Promise.all([
    prisma.systemSetting.findMany({ orderBy: [{ grupo: "asc" }, { key: "asc" }] }),
    prisma.moduloConfig.findMany({ orderBy: { ordem: "asc" } }),
  ]);
  return { settings, modulos };
}

export default async function ConfiguracoesPage() {
  const session = await getServerSession(authOptions);
  const data = await getData();
  return (
    <div className="flex flex-col h-full">
      <Header title="Configurações" subtitle="Personalize o LIFE OS pelo painel" />
      <ConfiguracoesContent data={data} userRole={session!.user.role} />
    </div>
  );
}
