import { PrismaClient, UserRole } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Iniciando seed do banco de dados...");

  // Admin principal
  const adminEmail = process.env.ADMIN_EMAIL || "admin@lifeos.local";
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin@123";
  const adminName = process.env.ADMIN_NAME || "Administrador";

  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });

  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash(adminPassword, 12);
    await prisma.user.create({
      data: {
        name: adminName,
        email: adminEmail,
        password: hashedPassword,
        role: UserRole.ADMIN_PRINCIPAL,
        active: true,
      },
    });
    console.log(`✅ Admin criado: ${adminEmail}`);
  } else {
    console.log(`ℹ️  Admin já existe: ${adminEmail}`);
  }

  // Configurações do sistema
  const settings = [
    { key: "system_name", value: "LIFE OS", tipo: "string", grupo: "geral", label: "Nome do Sistema" },
    { key: "system_subtitle", value: "Central de Controle Pessoal", tipo: "string", grupo: "geral", label: "Subtítulo" },
    { key: "system_logo", value: "", tipo: "string", grupo: "geral", label: "URL do Logo" },
    { key: "primary_color", value: "#F97316", tipo: "string", grupo: "aparencia", label: "Cor Primária" },
    { key: "dark_mode_default", value: "true", tipo: "boolean", grupo: "aparencia", label: "Tema Escuro Padrão" },
    { key: "currency", value: "BRL", tipo: "string", grupo: "financeiro", label: "Moeda Padrão" },
    { key: "currency_symbol", value: "R$", tipo: "string", grupo: "financeiro", label: "Símbolo Monetário" },
    { key: "backup_auto", value: "true", tipo: "boolean", grupo: "sistema", label: "Backup Automático" },
    { key: "backup_frequency", value: "daily", tipo: "string", grupo: "sistema", label: "Frequência de Backup" },
    { key: "notifications_enabled", value: "true", tipo: "boolean", grupo: "sistema", label: "Notificações Ativadas" },
  ];

  for (const setting of settings) {
    await prisma.systemSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }
  console.log("✅ Configurações do sistema criadas");

  // Módulos
  const modulos = [
    { nome: "dashboard", label: "Dashboard", icone: "LayoutDashboard", ativo: true, ordem: 0, caminho: "/dashboard" },
    { nome: "financeiro", label: "Financeiro", icone: "DollarSign", ativo: true, ordem: 1, caminho: "/financeiro" },
    { nome: "trabalho", label: "Trabalho & Família", icone: "Users", ativo: true, ordem: 2, caminho: "/trabalho" },
    { nome: "programacao", label: "Programação", icone: "Code2", ativo: true, ordem: 3, caminho: "/programacao" },
    { nome: "lives", label: "Lives & Conteúdo", icone: "Video", ativo: true, ordem: 4, caminho: "/lives" },
    { nome: "projetos", label: "Projetos & Negócios", icone: "Briefcase", ativo: true, ordem: 5, caminho: "/projetos" },
    { nome: "rotina", label: "Rotina & Produtividade", icone: "Calendar", ativo: true, ordem: 6, caminho: "/rotina" },
    { nome: "configuracoes", label: "Configurações", icone: "Settings", ativo: true, ordem: 99, caminho: "/configuracoes" },
  ];

  for (const modulo of modulos) {
    await prisma.moduloConfig.upsert({
      where: { nome: modulo.nome },
      update: { label: modulo.label, ordem: modulo.ordem },
      create: modulo,
    });
  }
  console.log("✅ Módulos configurados");

  console.log("🎉 Seed concluído com sucesso!");
}

main()
  .catch((e) => {
    console.error("❌ Erro no seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
