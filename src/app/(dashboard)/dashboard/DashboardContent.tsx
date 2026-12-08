"use client";

import { formatCurrency, formatDateTime, statusLabel, statusColor, cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Wallet, AlertCircle, CheckSquare, Briefcase, Calendar, Video, ArrowUpRight, ArrowDownRight } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

interface DashboardContentProps {
  data: {
    totalSaldo: number;
    entradas: number;
    saidas: number;
    contasPendentes: number;
    contas: any[];
    transacoesRecentes: any[];
    tarefasHoje: any[];
    projetosAtivos: any[];
    proximosEventos: any[];
    livesProximas: any[];
    tarefasPendentes: number;
    habitos: any[];
    graficoDados: any[];
  };
}

const CUSTOM_TOOLTIP = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-surface-2 border border-border rounded-lg p-3 text-xs">
        <p className="font-medium text-foreground mb-1">{label}</p>
        {payload.map((p: any) => (
          <p key={p.name} style={{ color: p.color }}>
            {p.name === "entradas" ? "Entradas" : "Saídas"}: {formatCurrency(p.value)}
          </p>
        ))}
      </div>
    );
  }
  return null;
};

export function DashboardContent({ data }: DashboardContentProps) {
  const { totalSaldo, entradas, saidas, contasPendentes, contas, transacoesRecentes, tarefasHoje, projetosAtivos, proximosEventos, livesProximas, tarefasPendentes, habitos, graficoDados } = data;

  const stats = [
    {
      label: "Saldo Total",
      value: formatCurrency(totalSaldo),
      icon: Wallet,
      color: "text-primary",
      bg: "bg-primary/10",
      trend: totalSaldo >= 0 ? "up" : "down",
    },
    {
      label: "Entradas do Mês",
      value: formatCurrency(entradas),
      icon: TrendingUp,
      color: "text-success",
      bg: "bg-success/10",
      trend: "up",
    },
    {
      label: "Saídas do Mês",
      value: formatCurrency(saidas),
      icon: TrendingDown,
      color: "text-danger",
      bg: "bg-danger/10",
      trend: "down",
    },
    {
      label: "Contas Pendentes",
      value: contasPendentes.toString(),
      icon: AlertCircle,
      color: "text-warning",
      bg: "bg-warning/10",
      trend: contasPendentes > 0 ? "down" : "up",
    },
  ];

  return (
    <div className="p-6 space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="glass-card p-5">
            <div className="flex items-start justify-between mb-3">
              <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center", stat.bg)}>
                <stat.icon className={cn("w-4 h-4", stat.color)} />
              </div>
              {stat.trend === "up" ? (
                <ArrowUpRight className="w-4 h-4 text-success" />
              ) : (
                <ArrowDownRight className="w-4 h-4 text-danger" />
              )}
            </div>
            <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
            <p className="text-xl font-bold text-foreground">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Financial Chart */}
        <div className="glass-card p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Fluxo Financeiro</h3>
              <p className="text-xs text-muted-foreground">Últimos 6 meses</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={graficoDados} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <defs>
                <linearGradient id="colorEntradas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorSaidas" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" vertical={false} />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#9ca3af" }} axisLine={false} tickLine={false} tickFormatter={(v) => `R$${v >= 1000 ? (v / 1000).toFixed(0) + "k" : v}`} />
              <Tooltip content={<CUSTOM_TOOLTIP />} />
              <Area type="monotone" dataKey="entradas" stroke="#22c55e" strokeWidth={2} fillOpacity={1} fill="url(#colorEntradas)" />
              <Area type="monotone" dataKey="saidas" stroke="#ef4444" strokeWidth={2} fillOpacity={1} fill="url(#colorSaidas)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Contas */}
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold text-foreground mb-4">Contas</h3>
          {contas.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nenhuma conta cadastrada</p>
          ) : (
            <div className="space-y-3">
              {contas.map((conta) => (
                <div key={conta.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: conta.cor }} />
                    <span className="text-xs text-foreground truncate max-w-[100px]">{conta.nome}</span>
                  </div>
                  <span className={cn("text-xs font-semibold", Number(conta.saldo) >= 0 ? "text-success" : "text-danger")}>
                    {formatCurrency(Number(conta.saldo))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Tarefas de Hoje */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Tarefas de Hoje</h3>
              <p className="text-xs text-muted-foreground">{tarefasPendentes} pendentes no total</p>
            </div>
            <CheckSquare className="w-4 h-4 text-muted-foreground" />
          </div>
          {tarefasHoje.length === 0 ? (
            <div className="text-center py-4">
              <CheckSquare className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">Nenhuma tarefa para hoje</p>
            </div>
          ) : (
            <div className="space-y-2">
              {tarefasHoje.slice(0, 5).map((t) => (
                <div key={t.id} className="flex items-center gap-2 group">
                  <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", {
                    "bg-danger": t.prioridade === "URGENTE",
                    "bg-warning": t.prioridade === "ALTA",
                    "bg-info": t.prioridade === "MEDIA",
                    "bg-muted-foreground": t.prioridade === "BAIXA",
                  })} />
                  <span className={cn("text-xs text-foreground truncate", t.concluida && "line-through text-muted-foreground")}>
                    {t.titulo}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Projetos Ativos */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Projetos Ativos</h3>
            </div>
            <Briefcase className="w-4 h-4 text-muted-foreground" />
          </div>
          {projetosAtivos.length === 0 ? (
            <div className="text-center py-4">
              <Briefcase className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">Nenhum projeto ativo</p>
            </div>
          ) : (
            <div className="space-y-3">
              {projetosAtivos.slice(0, 4).map((p) => {
                const total = p.tarefas.length;
                const feitas = p.tarefas.filter((t: any) => t.status === "CONCLUIDA").length;
                const pct = total > 0 ? Math.round((feitas / total) * 100) : 0;
                return (
                  <div key={p.id} className="space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-xs text-foreground truncate">{p.nome}</span>
                      <span className="text-xs text-muted-foreground">{pct}%</span>
                    </div>
                    <div className="w-full bg-surface-3 rounded-full h-1">
                      <div
                        className="h-1 rounded-full transition-all"
                        style={{ width: `${pct}%`, backgroundColor: p.cor }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Próximos Eventos / Lives */}
        <div className="glass-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-foreground">Agenda</h3>
            </div>
            <Calendar className="w-4 h-4 text-muted-foreground" />
          </div>
          {proximosEventos.length === 0 && livesProximas.length === 0 ? (
            <div className="text-center py-4">
              <Calendar className="w-8 h-8 text-muted-foreground/30 mx-auto mb-2" />
              <p className="text-xs text-muted-foreground">Nada agendado</p>
            </div>
          ) : (
            <div className="space-y-2">
              {livesProximas.map((live) => (
                <div key={live.id} className="flex items-start gap-2">
                  <Video className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-foreground truncate">{live.titulo}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(live.dataHora)}</p>
                  </div>
                </div>
              ))}
              {proximosEventos.map((ev) => (
                <div key={ev.id} className="flex items-start gap-2">
                  <Calendar className="w-3.5 h-3.5 text-info mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs text-foreground truncate">{ev.titulo}</p>
                    <p className="text-xs text-muted-foreground">{formatDateTime(ev.dataInicio)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Transações Recentes */}
      <div className="glass-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-foreground">Transações Recentes</h3>
          <a href="/financeiro" className="text-xs text-primary hover:underline">Ver todas</a>
        </div>
        {transacoesRecentes.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">Nenhuma transação este mês</p>
        ) : (
          <div className="space-y-1">
            {transacoesRecentes.map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center shrink-0", t.tipo === "ENTRADA" ? "bg-success/10" : "bg-danger/10")}>
                    {t.tipo === "ENTRADA" ? (
                      <TrendingUp className="w-3.5 h-3.5 text-success" />
                    ) : (
                      <TrendingDown className="w-3.5 h-3.5 text-danger" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-foreground truncate">{t.descricao}</p>
                    <p className="text-xs text-muted-foreground">{t.categoria?.nome ?? t.conta?.nome}</p>
                  </div>
                </div>
                <div className="text-right shrink-0 ml-4">
                  <p className={cn("text-sm font-semibold", t.tipo === "ENTRADA" ? "text-success" : "text-danger")}>
                    {t.tipo === "ENTRADA" ? "+" : "-"}{formatCurrency(Number(t.valor))}
                  </p>
                  <p className="text-xs text-muted-foreground">{new Date(t.data).toLocaleDateString("pt-BR")}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
