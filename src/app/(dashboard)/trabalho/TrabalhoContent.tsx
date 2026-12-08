"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Users, Briefcase, CheckSquare, Pencil, Trash2, Shield, UserCheck, Clock, ChevronDown } from "lucide-react";
import { cn, formatDate, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

type Membro = { id: string; name: string; email: string; role: string; active: boolean; avatar?: string | null; createdAt: string; ultimoAcesso?: string | null; totalTarefas: number };
type Projeto = { id: string; nome: string; status: string; cor: string; dataInicio?: string | null; dataFim?: string | null; tarefas: any[]; membros: { user: { id: string; name: string; avatar?: string | null } }[] };
type Tarefa = { id: string; titulo: string; status: string; prioridade: string; dataVencimento?: string | null; responsavel: { id: string; name: string; avatar?: string | null } };

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  ADMIN_PRINCIPAL: { label: "Admin Principal", color: "text-primary" },
  ADMIN: { label: "Admin", color: "text-warning" },
  COLABORADOR: { label: "Colaborador", color: "text-info" },
  VISUALIZADOR: { label: "Visualizador", color: "text-muted-foreground" },
};
const PRIORIDADE_COLOR: Record<string, string> = { URGENTE: "text-danger", ALTA: "text-warning", MEDIA: "text-info", BAIXA: "text-muted-foreground" };
const STATUS_PROJETO_BADGE: Record<string, any> = { PLANEJAMENTO: "secondary", EM_ANDAMENTO: "info", PAUSADO: "warning", CONCLUIDO: "success", CANCELADO: "secondary" };

export function TrabalhoContent({ data, currentUserId, currentUserRole }: {
  data: { membros: Membro[]; projetos: Projeto[]; tarefas: Tarefa[]; totalMembros: number; totalProjetos: number; totalTarefas: number };
  currentUserId: string;
  currentUserRole: string;
}) {
  const [membros, setMembros] = useState<Membro[]>(data.membros);
  const [projetos] = useState<Projeto[]>(data.projetos);
  const [tarefas] = useState<Tarefa[]>(data.tarefas);
  const [aba, setAba] = useState("membros");

  const [editingM, setEditingM] = useState<Membro | null>(null);
  const [formM, setFormM] = useState({ name: "", role: "COLABORADOR", active: true });
  const [savingM, setSavingM] = useState(false);
  const [deletingMId, setDeletingMId] = useState<string | null>(null);

  const isAdmin = currentUserRole === "ADMIN_PRINCIPAL" || currentUserRole === "ADMIN";

  function openEditMembro(m: Membro) {
    setEditingM(m);
    setFormM({ name: m.name, role: m.role, active: m.active });
  }

  async function saveMembro() {
    if (!editingM) return;
    setSavingM(true);
    try {
      const res = await fetch(`/api/membros/${editingM.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formM) });
      if (!res.ok) throw new Error();
      const updated = await res.json();
      setMembros(prev => prev.map(m => m.id === editingM.id ? { ...m, ...updated } : m));
      setEditingM(null);
      toast.success("Membro atualizado");
    } catch { toast.error("Erro ao salvar"); }
    finally { setSavingM(false); }
  }

  async function deleteMembro(id: string) {
    try {
      const res = await fetch(`/api/membros/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      setMembros(prev => prev.filter(m => m.id !== id));
      toast.success("Membro removido");
    } catch (e: any) { toast.error(e.message || "Erro ao remover"); }
    finally { setDeletingMId(null); }
  }

  const TABS = [
    { key: "membros", label: "Membros", icon: Users },
    { key: "projetos", label: "Projetos", icon: Briefcase },
    { key: "tarefas", label: "Tarefas da Equipe", icon: CheckSquare },
  ];

  return (
    <div className="p-6 space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Membros", value: data.totalMembros, icon: Users, color: "text-primary", bg: "bg-primary/10" },
          { label: "Projetos Ativos", value: projetos.filter(p => p.status === "EM_ANDAMENTO").length, icon: Briefcase, color: "text-info", bg: "bg-info/10" },
          { label: "Tarefas Abertas", value: data.totalTarefas, icon: CheckSquare, color: "text-warning", bg: "bg-warning/10" },
        ].map(s => (
          <div key={s.label} className="glass-card p-4">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", s.bg)}>
              <s.icon className={cn("w-4 h-4", s.color)} />
            </div>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="glass-card">
        <div className="flex border-b border-border overflow-x-auto no-scrollbar">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setAba(t.key)}
              className={cn("px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5",
                aba === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
              <t.icon className="w-3.5 h-3.5" />{t.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {/* ─── MEMBROS ─── */}
          {aba === "membros" && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Usuários registrados no sistema. Para adicionar novos membros, utilize a aba Configurações → Usuários.</p>
              <div className="space-y-2">
                {membros.map(m => (
                  <div key={m.id} className="flex items-center gap-3 p-3 bg-surface-2 border border-border rounded-xl">
                    {/* Avatar */}
                    <div className={cn("w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0", m.active ? "bg-primary/20 text-primary" : "bg-surface-3 text-muted-foreground")}>
                      {getInitials(m.name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-foreground">{m.name}</span>
                        {m.id === currentUserId && <Badge variant="secondary" className="text-[10px]">você</Badge>}
                        {!m.active && <Badge variant="secondary" className="text-[10px]">inativo</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                    </div>
                    <div className="hidden md:flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><CheckSquare className="w-3 h-3" />{m.totalTarefas} tarefas</span>
                      {m.ultimoAcesso && <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Visto {formatDate(m.ultimoAcesso)}</span>}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1">
                        <Shield className={cn("w-3.5 h-3.5", ROLE_LABELS[m.role]?.color ?? "text-muted-foreground")} />
                        <span className={cn("text-xs font-medium", ROLE_LABELS[m.role]?.color ?? "text-muted-foreground")}>{ROLE_LABELS[m.role]?.label ?? m.role}</span>
                      </div>
                      {isAdmin && m.id !== currentUserId && (
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditMembro(m)}><Pencil className="w-3.5 h-3.5" /></Button>
                          {currentUserRole === "ADMIN_PRINCIPAL" && (
                            <Button variant="ghost" size="icon-sm" onClick={() => setDeletingMId(m.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ─── PROJETOS ─── */}
          {aba === "projetos" && (
            <div className="space-y-3">
              {projetos.length === 0 ? (
                <div className="text-center py-12">
                  <Briefcase className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhum projeto criado. Crie projetos no módulo Projetos & Negócios.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {projetos.map(p => {
                    const concluidas = p.tarefas.filter((t: any) => t.concluida).length;
                    const pct = p.tarefas.length > 0 ? (concluidas / p.tarefas.length) * 100 : 0;
                    return (
                      <div key={p.id} className="bg-surface-2 border border-border rounded-xl p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: p.cor }} />
                            <span className="text-sm font-semibold text-foreground">{p.nome}</span>
                          </div>
                          <Badge variant={STATUS_PROJETO_BADGE[p.status] ?? "secondary"}>{p.status.replace(/_/g, " ")}</Badge>
                        </div>
                        {p.tarefas.length > 0 && (
                          <div>
                            <div className="flex justify-between text-xs text-muted-foreground mb-1">
                              <span>Progresso</span>
                              <span>{concluidas}/{p.tarefas.length} tarefas</span>
                            </div>
                            <div className="w-full h-1.5 bg-surface-3 rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        )}
                        {p.membros.length > 0 && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-muted-foreground">Equipe:</span>
                            <div className="flex -space-x-1.5">
                              {p.membros.slice(0, 5).map(mb => (
                                <div key={mb.user.id} title={mb.user.name} className="w-6 h-6 rounded-full bg-primary/20 border border-surface-2 flex items-center justify-center text-[10px] font-semibold text-primary">
                                  {getInitials(mb.user.name)}
                                </div>
                              ))}
                              {p.membros.length > 5 && <div className="w-6 h-6 rounded-full bg-surface-3 border border-surface-2 flex items-center justify-center text-[10px] text-muted-foreground">+{p.membros.length - 5}</div>}
                            </div>
                          </div>
                        )}
                        {(p.dataInicio || p.dataFim) && (
                          <p className="text-xs text-muted-foreground">{p.dataInicio ? formatDate(p.dataInicio) : "?"} → {p.dataFim ? formatDate(p.dataFim) : "Em aberto"}</p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─── TAREFAS DA EQUIPE ─── */}
          {aba === "tarefas" && (
            <div className="space-y-3">
              {tarefas.length === 0 ? (
                <div className="text-center py-12">
                  <CheckSquare className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhuma tarefa aberta no sistema</p>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {tarefas.map(t => (
                    <div key={t.id} className="flex items-center gap-3 p-3 bg-surface-2 border border-border rounded-lg">
                      <div className={cn("w-1.5 h-8 rounded-full shrink-0", PRIORIDADE_COLOR[t.prioridade] === "text-danger" ? "bg-danger" : PRIORIDADE_COLOR[t.prioridade] === "text-warning" ? "bg-warning" : PRIORIDADE_COLOR[t.prioridade] === "text-info" ? "bg-info" : "bg-muted")} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{t.titulo}</p>
                        <p className="text-xs text-muted-foreground">{t.status.replace(/_/g, " ")} {t.dataVencimento ? `· Vence ${formatDate(t.dataVencimento)}` : ""}</p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="w-6 h-6 rounded-full bg-primary/20 flex items-center justify-center text-[10px] font-semibold text-primary" title={t.responsavel.name}>
                          {getInitials(t.responsavel.name)}
                        </div>
                        <span className="text-xs text-muted-foreground hidden sm:block">{t.responsavel.name}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─── MODAL EDITAR MEMBRO ─── */}
      <Dialog open={!!editingM} onOpenChange={() => setEditingM(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Editar Membro</DialogTitle><DialogDescription>Altere o papel e status do usuário</DialogDescription></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome</Label><Input value={formM.name} onChange={e => setFormM(p => ({ ...p, name: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>Papel</Label>
              <Select value={formM.role} onValueChange={v => setFormM(p => ({ ...p, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {currentUserRole === "ADMIN_PRINCIPAL" && <SelectItem value="ADMIN_PRINCIPAL">Admin Principal</SelectItem>}
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="COLABORADOR">Colaborador</SelectItem>
                  <SelectItem value="VISUALIZADOR">Visualizador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="active" checked={formM.active} onChange={e => setFormM(p => ({ ...p, active: e.target.checked }))} className="w-4 h-4 accent-primary" />
              <Label htmlFor="active" className="cursor-pointer">Conta ativa</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setEditingM(null)}>Cancelar</Button>
            <Button onClick={saveMembro} disabled={savingM}>{savingM ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── CONFIRM DELETE ─── */}
      <AlertDialog open={!!deletingMId} onOpenChange={() => setDeletingMId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover membro?</AlertDialogTitle>
            <AlertDialogDescription>Todos os dados deste usuário serão excluídos permanentemente. Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingMId && deleteMembro(deletingMId)}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
