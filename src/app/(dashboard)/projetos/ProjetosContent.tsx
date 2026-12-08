"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Briefcase, CheckSquare, ChevronDown, ChevronRight, Check, DollarSign, TrendingUp } from "lucide-react";
import { cn, formatDate, statusLabel } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

type Tarefa = { id: string; titulo: string; status: string; prioridade: string; dataVencimento?: string | null; concluida: boolean; projetoId?: string | null };
type Projeto = { id: string; nome: string; descricao?: string | null; categoria?: string | null; status: string; cor: string; dataInicio?: string | null; dataFim?: string | null; orcamento?: number | null; investimento?: number | null; receita?: number | null; tarefas: Tarefa[]; membros: any[] };
type Usuario = { id: string; name: string; email: string };

const STATUS_PROJETO: Record<string, { label: string; variant: any }> = {
  PLANEJAMENTO: { label: "Planejamento", variant: "info" },
  EM_ANDAMENTO: { label: "Em Andamento", variant: "default" },
  PAUSADO: { label: "Pausado", variant: "warning" },
  CONCLUIDO: { label: "Concluído", variant: "success" },
  CANCELADO: { label: "Cancelado", variant: "secondary" },
};
const PRIORIDADE_COLOR: Record<string, string> = { URGENTE: "text-danger", ALTA: "text-warning", MEDIA: "text-info", BAIXA: "text-muted-foreground" };

export function ProjetosContent({ data, userId }: { data: { projetos: Projeto[]; usuarios: Usuario[] }; userId: string }) {
  const [projetos, setProjetos] = useState<Projeto[]>(data.projetos);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Projeto | null>(null);
  const [form, setForm] = useState({ nome: "", descricao: "", categoria: "", status: "PLANEJAMENTO", cor: "#F97316", dataInicio: "", dataFim: "", orcamento: "", investimento: "", receita: "" });
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  // Task form per project
  const [addingTaskTo, setAddingTaskTo] = useState<string | null>(null);
  const [taskForm, setTaskForm] = useState({ titulo: "", prioridade: "MEDIA", dataVencimento: "" });
  const [savingTask, setSavingTask] = useState(false);

  function openAdd() {
    setEditing(null);
    setForm({ nome: "", descricao: "", categoria: "", status: "PLANEJAMENTO", cor: "#F97316", dataInicio: "", dataFim: "", orcamento: "", investimento: "", receita: "" });
    setModal(true);
  }
  function openEdit(p: Projeto) {
    setEditing(p);
    setForm({
      nome: p.nome, descricao: p.descricao ?? "", categoria: p.categoria ?? "",
      status: p.status, cor: p.cor,
      dataInicio: p.dataInicio ? new Date(p.dataInicio).toISOString().slice(0, 10) : "",
      dataFim: p.dataFim ? new Date(p.dataFim).toISOString().slice(0, 10) : "",
      orcamento: p.orcamento?.toString() ?? "",
      investimento: p.investimento?.toString() ?? "",
      receita: p.receita?.toString() ?? "",
    });
    setModal(true);
  }

  async function save() {
    if (!form.nome) { toast.error("Informe o nome do projeto"); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        dataInicio: form.dataInicio || null,
        dataFim: form.dataFim || null,
        descricao: form.descricao || null,
        categoria: form.categoria || null,
        orcamento: form.orcamento ? parseFloat(form.orcamento) : null,
        investimento: form.investimento ? parseFloat(form.investimento) : null,
        receita: form.receita ? parseFloat(form.receita) : null,
      };
      if (editing) {
        const res = await fetch(`/api/projetos/${editing.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setProjetos(prev => prev.map(p => p.id === editing.id ? { ...p, ...updated } : p));
        toast.success("Projeto atualizado");
      } else {
        const res = await fetch("/api/projetos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setProjetos(prev => [{ ...created, tarefas: [], membros: [] }, ...prev]);
        toast.success("Projeto criado");
      }
      setModal(false);
    } catch { toast.error("Erro ao salvar projeto"); }
    finally { setSaving(false); }
  }

  async function del(id: string) {
    try {
      const res = await fetch(`/api/projetos/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setProjetos(prev => prev.filter(p => p.id !== id));
      toast.success("Projeto excluído");
    } catch { toast.error("Erro ao excluir"); }
    finally { setDeletingId(null); }
  }

  async function addTask(projetoId: string) {
    if (!taskForm.titulo) { toast.error("Informe o título"); return; }
    setSavingTask(true);
    try {
      const res = await fetch("/api/tarefas", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ titulo: taskForm.titulo, prioridade: taskForm.prioridade, dataVencimento: taskForm.dataVencimento || null, projetoId }),
      });
      if (!res.ok) throw new Error();
      const created = await res.json();
      const tar: Tarefa = { ...created, dataVencimento: created.dataVencimento ?? null };
      setProjetos(prev => prev.map(p => p.id === projetoId ? { ...p, tarefas: [...p.tarefas, tar] } : p));
      setTaskForm({ titulo: "", prioridade: "MEDIA", dataVencimento: "" });
      setAddingTaskTo(null);
      toast.success("Tarefa adicionada");
    } catch { toast.error("Erro ao criar tarefa"); }
    finally { setSavingTask(false); }
  }

  async function toggleTask(projetoId: string, t: Tarefa) {
    try {
      const newStatus = t.concluida ? "PENDENTE" : "CONCLUIDA";
      await fetch(`/api/tarefas/${t.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus, concluida: !t.concluida }) });
      setProjetos(prev => prev.map(p => p.id === projetoId ? { ...p, tarefas: p.tarefas.map(x => x.id === t.id ? { ...x, concluida: !t.concluida, status: newStatus } : x) } : p));
    } catch { toast.error("Erro"); }
  }

  async function deleteTask(projetoId: string, taskId: string) {
    try {
      await fetch(`/api/tarefas/${taskId}`, { method: "DELETE" });
      setProjetos(prev => prev.map(p => p.id === projetoId ? { ...p, tarefas: p.tarefas.filter(t => t.id !== taskId) } : p));
      toast.success("Tarefa removida");
    } catch { toast.error("Erro"); }
  }

  const stats = {
    total: projetos.length,
    ativos: projetos.filter(p => p.status === "EM_ANDAMENTO").length,
    concluidos: projetos.filter(p => p.status === "CONCLUIDO").length,
    tarefas: projetos.reduce((a, p) => a + (p.tarefas?.length ?? 0), 0),
  };

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total de Projetos", v: stats.total, icon: Briefcase, c: "text-primary", bg: "bg-primary/10" },
          { label: "Em Andamento", v: stats.ativos, icon: TrendingUp, c: "text-info", bg: "bg-info/10" },
          { label: "Concluídos", v: stats.concluidos, icon: Check, c: "text-success", bg: "bg-success/10" },
          { label: "Total de Tarefas", v: stats.tarefas, icon: CheckSquare, c: "text-warning", bg: "bg-warning/10" },
        ].map(s => (
          <div key={s.label} className="glass-card p-4">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", s.bg)}>
              <s.icon className={cn("w-4 h-4", s.c)} />
            </div>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-2xl font-bold text-foreground">{s.v}</p>
          </div>
        ))}
      </div>

      <div className="glass-card p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold text-foreground">Projetos</h3>
          <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> Novo Projeto</Button>
        </div>
        {projetos.length === 0 ? (
          <div className="text-center py-12">
            <Briefcase className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Nenhum projeto cadastrado</p>
            <Button size="sm" className="mt-3" onClick={openAdd}><Plus className="w-3.5 h-3.5" /> Criar Projeto</Button>
          </div>
        ) : (
          <div className="space-y-2">
            {projetos.map(p => {
              const total = p.tarefas?.length ?? 0;
              const feitas = p.tarefas?.filter(t => t.concluida).length ?? 0;
              const pct = total > 0 ? Math.round((feitas / total) * 100) : 0;
              const st = STATUS_PROJETO[p.status] ?? { label: p.status, variant: "secondary" };
              const isOpen = expanded === p.id;

              return (
                <div key={p.id} className="bg-surface-2 border border-border rounded-xl overflow-hidden">
                  {/* Project Header */}
                  <div className="p-4">
                    <div className="flex items-start gap-3">
                      <button onClick={() => setExpanded(isOpen ? null : p.id)} className="mt-0.5 text-muted-foreground hover:text-foreground transition-colors">
                        {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                      </button>
                      <div className="w-3 h-3 rounded-full mt-1 shrink-0" style={{ backgroundColor: p.cor }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-sm font-semibold text-foreground">{p.nome}</span>
                          <Badge variant={st.variant}>{st.label}</Badge>
                          {p.categoria && <span className="text-xs text-muted-foreground">· {p.categoria}</span>}
                        </div>
                        {p.descricao && <p className="text-xs text-muted-foreground line-clamp-1 mb-2">{p.descricao}</p>}
                        <div className="flex items-center gap-4 text-xs text-muted-foreground flex-wrap">
                          {total > 0 && <span className="flex items-center gap-1"><CheckSquare className="w-3 h-3" />{feitas}/{total} tarefas ({pct}%)</span>}
                          {(p.dataInicio || p.dataFim) && <span>{p.dataInicio ? formatDate(p.dataInicio) : "—"} → {p.dataFim ? formatDate(p.dataFim) : "Sem prazo"}</span>}
                          {p.orcamento && <span className="flex items-center gap-1"><DollarSign className="w-3 h-3" />Orçamento: R$ {p.orcamento.toLocaleString("pt-BR", { minimumFractionDigits: 2 })}</span>}
                        </div>
                        {total > 0 && (
                          <div className="mt-2 w-full bg-surface-3 rounded-full h-1.5">
                            <div className="h-1.5 rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: p.cor }} />
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <Button variant="ghost" size="icon-sm" onClick={() => openEdit(p)}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => setDeletingId(p.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Task View */}
                  {isOpen && (
                    <div className="border-t border-border bg-surface-3/50 p-4 space-y-2">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tarefas</span>
                        <Button variant="ghost" size="sm" onClick={() => { setAddingTaskTo(p.id); setTaskForm({ titulo: "", prioridade: "MEDIA", dataVencimento: "" }); }} className="h-6 text-xs">
                          <Plus className="w-3 h-3" /> Adicionar
                        </Button>
                      </div>

                      {/* Add task inline form */}
                      {addingTaskTo === p.id && (
                        <div className="flex items-center gap-2 p-2 bg-surface-2 border border-border rounded-lg">
                          <Input className="h-7 text-xs flex-1" placeholder="Nova tarefa..." value={taskForm.titulo} onChange={e => setTaskForm(x => ({ ...x, titulo: e.target.value }))} onKeyDown={e => { if (e.key === "Enter") addTask(p.id); if (e.key === "Escape") setAddingTaskTo(null); }} autoFocus />
                          <Select value={taskForm.prioridade} onValueChange={v => setTaskForm(x => ({ ...x, prioridade: v }))}>
                            <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="URGENTE">Urgente</SelectItem>
                              <SelectItem value="ALTA">Alta</SelectItem>
                              <SelectItem value="MEDIA">Média</SelectItem>
                              <SelectItem value="BAIXA">Baixa</SelectItem>
                            </SelectContent>
                          </Select>
                          <Input type="date" className="h-7 text-xs w-32" value={taskForm.dataVencimento} onChange={e => setTaskForm(x => ({ ...x, dataVencimento: e.target.value }))} />
                          <Button size="sm" className="h-7 text-xs" onClick={() => addTask(p.id)} disabled={savingTask}>Ok</Button>
                          <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => setAddingTaskTo(null)}>✕</Button>
                        </div>
                      )}

                      {p.tarefas.length === 0 && addingTaskTo !== p.id && (
                        <p className="text-xs text-muted-foreground text-center py-2">Nenhuma tarefa neste projeto</p>
                      )}

                      {p.tarefas.map(t => (
                        <div key={t.id} className="flex items-center gap-2 group">
                          <button onClick={() => toggleTask(p.id, t)}
                            className={cn("w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-colors",
                              t.concluida ? "bg-primary border-primary" : "border-border hover:border-primary")}>
                            {t.concluida && <Check className="w-2.5 h-2.5 text-white" />}
                          </button>
                          <span className={cn("flex-1 text-xs", t.concluida ? "line-through text-muted-foreground" : "text-foreground")}>{t.titulo}</span>
                          {t.dataVencimento && <span className="text-[10px] text-muted-foreground">{formatDate(t.dataVencimento)}</span>}
                          <span className={cn("text-[10px] font-medium", PRIORIDADE_COLOR[t.prioridade] ?? "text-muted-foreground")}>{t.prioridade}</span>
                          <button onClick={() => deleteTask(p.id, t.id)} className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-danger transition-opacity">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Projeto */}
      <Dialog open={modal} onOpenChange={setModal}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Projeto" : "Novo Projeto"}</DialogTitle>
            <DialogDescription>Dados do projeto</DialogDescription>
          </DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} placeholder="Nome do projeto" /></div>
            <div className="space-y-1.5"><Label>Descrição</Label><Input value={form.descricao} onChange={e => setForm(p => ({ ...p, descricao: e.target.value }))} placeholder="Breve descrição" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Categoria</Label><Input value={form.categoria} onChange={e => setForm(p => ({ ...p, categoria: e.target.value }))} placeholder="Ex: Software, Loja..." /></div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PLANEJAMENTO">Planejamento</SelectItem>
                    <SelectItem value="EM_ANDAMENTO">Em Andamento</SelectItem>
                    <SelectItem value="PAUSADO">Pausado</SelectItem>
                    <SelectItem value="CONCLUIDO">Concluído</SelectItem>
                    <SelectItem value="CANCELADO">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Início</Label><Input type="date" value={form.dataInicio} onChange={e => setForm(p => ({ ...p, dataInicio: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Prazo</Label><Input type="date" value={form.dataFim} onChange={e => setForm(p => ({ ...p, dataFim: e.target.value }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>Cor</Label><Input type="color" value={form.cor} onChange={e => setForm(p => ({ ...p, cor: e.target.value }))} className="h-9 cursor-pointer" /></div>
            <div className="border-t border-border pt-3">
              <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Financeiro (opcional)</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1.5"><Label className="text-xs">Orçamento (R$)</Label><Input type="number" step="0.01" value={form.orcamento} onChange={e => setForm(p => ({ ...p, orcamento: e.target.value }))} placeholder="0.00" /></div>
                <div className="space-y-1.5"><Label className="text-xs">Investido (R$)</Label><Input type="number" step="0.01" value={form.investimento} onChange={e => setForm(p => ({ ...p, investimento: e.target.value }))} placeholder="0.00" /></div>
                <div className="space-y-1.5"><Label className="text-xs">Receita (R$)</Label><Input type="number" step="0.01" value={form.receita} onChange={e => setForm(p => ({ ...p, receita: e.target.value }))} placeholder="0.00" /></div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModal(false)}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir projeto?</AlertDialogTitle>
            <AlertDialogDescription>Todas as tarefas associadas serão excluídas. Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingId && del(deletingId)}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
