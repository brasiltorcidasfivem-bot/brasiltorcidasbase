import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Header } from "@/components/layout/Header";
import { Users, Clock, CheckSquare, Calendar } from "lucide-react";

export default async function TrabalhoPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Trabalho & Família" subtitle="Projetos compartilhados e tarefas familiares" />
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[{ label: "Membros", v: 0, icon: Users }, { label: "Projetos", v: 0, icon: Clock }, { label: "Tarefas Abertas", v: 0, icon: CheckSquare }, { label: "Eventos", v: 0, icon: Calendar }].map(s => (
            <div key={s.label} className="glass-card p-4">
              <s.icon className="w-5 h-5 text-primary mb-2" />
              <p className="text-xs text-muted-foreground">{s.label}</p>
              <p className="text-2xl font-bold">{s.v}</p>
            </div>
          ))}
        </div>
        <div className="glass-card p-8 text-center">
          <Users className="w-12 h-12 text-muted-foreground/20 mx-auto mb-4" />
          <h3 className="text-base font-semibold text-foreground mb-2">Módulo em Desenvolvimento</h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            O módulo de Trabalho & Família com gerenciamento de membros, projetos compartilhados, permissões individuais e histórico estará disponível na <strong>ETAPA 3</strong>.
          </p>
          <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary/10 border border-primary/20 rounded-lg">
            <span className="text-sm text-primary font-medium">ETAPA 3 — Próxima atualização</span>
          </div>
        </div>
      </div>
    </div>
  );
}
