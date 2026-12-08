"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, Briefcase, CheckSquare } from "lucide-react";
import { cn, formatDate, statusLabel } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

type Projeto = { id: string; nome: string; descricao?: string | null; categoria?: string | null; status: string; cor: string; dataInicio?: string | null; dataFim?: string | null; tarefas: any[]; membros: any[] };

const STATUS_PROJETO = { PLANEJAMENTO: { label: "Planejamento", variant: "info" as const }, EM_ANDAMENTO: { label: "Em Andamento", variant: "default" as const }, PAUSADO: { label: "Pausado", variant: "warning" as const }, CONCLUIDO: { label: "Concluído", variant: "success" as const }, CANCELADO: { label: "Cancelado", variant: "secondary" as const } };

export function ProjetosContent({ data, userId }: { data: { projetos: any[] }; userId: string }) {
  const [projetos, setProjetos] = useState<Projeto[]>(data.projetos);
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<Projeto | null>(null);
  const [form, setForm] = useState({ nome: "", descricao: "", categoria: "", status: "PLANEJAMENTO", cor: "#F97316", dataInicio: "", dataFim: "" });
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function openAdd() {
    setEditing(null);
    setForm({ nome: "", descricao: "", categoria: "", status: "PLANEJAMENTO", cor: "#F97316", dataInicio: "", dataFim: "" });
    setModal(true);
  }
  function openEdit(p: Projeto) {
    setEditing(p);
    setForm({ nome: p.nome, descricao: p.descricao ?? "", categoria: p.categoria ?? "", status: p.status, cor: p.cor, dataInicio: p.dataInicio ? new Date(p.dataInicio).toISOString().slice(0, 10) : "", dataFim: p.dataFim ? new Date(p.dataFim).toISOString().slice(0, 10) : "" });
    setModal(true);
  }
  async function save() {
    if (!form.nome) { toast.error("Informe o nome do projeto"); return; }
    setSaving(true);
    try {
      const payload = { ...form, dataInicio: form.dataInicio || null, dataFim: form.dataFim || null };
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
        setProjetos(prev => [created, ...prev]);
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

  const stats = {
    total: projetos.length,
    ativos: projetos.filter(p => p.status === "EM_ANDAMENTO").length,
    concluidos: projetos.filter(p => p.status === "CONCLUIDO").length,
    tarefas: projetos.reduce((a, p) => a + (p.tarefas?.length ?? 0), 0),
  };

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[{ label: "Total", v: stats.total }, { label: "Ativos", v: stats.ativos }, { label: "Concluídos", v: stats.concluidos }, { label: "Tarefas", v: stats.tarefas }].map(s => (
          <div key={s.label} className="glass-card p-4">
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-2xl font-bold text-foreground">{s.v}</p>
          </div>
        ))}
      </div>

      <div className="glass-card p-5">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-sm font-semibold">Projetos</h3>
          <Button size="sm" onClick={openAdd}><Plus className="w-4 h-4" /> Novo Projeto</Button>
        </div>
        {projetos.length === 0 ? (
          <div className="text-center py-12">
            <Briefcase className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">Nenhum projeto cadastrado</p>
            <Button size="sm" className="mt-3" onClick={openAdd}><Plus className="w-3.5 h-3.5" /> Criar Projeto</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {projetos.map(p => {
              const total = p.tarefas?.length ?? 0;
              const feitas = p.tarefas?.filter((t: any) => t.status === "CONCLUIDA").length ?? 0;
              const pct = total > 0 ? Math.round((feitas / total) * 100) : 0;
              const st = STATUS_PROJETO[p.status as keyof typeof STATUS_PROJETO] ?? { label: p.status, variant: "secondary" as const };
              return (
                <div key={p.id} className="bg-surface-2 border border-border rounded-xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: p.cor }} />
                      <span className="text-sm font-semibold text-foreground truncate">{p.nome}</span>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Button variant="ghost" size="icon-sm" onClick={() => openEdit(p)}><Pencil className="w-3 h-3" /></Button>
                      <Button variant="ghost" size="icon-sm" onClick={() => setDeletingId(p.id)} className="text-danger hover:text-danger"><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                  {p.descricao && <p className="text-xs text-muted-foreground line-clamp-2">{p.descricao}</p>}
                  <div className="flex items-center justify-between">
                    <Badge variant={st.variant}>{st.label}</Badge>
                    <span className="text-xs text-muted-foreground flex items-center gap-1"><CheckSquare className="w-3 h-3" />{feitas}/{total}</span>
                  </div>
                  {total > 0 && (
                    <div className="w-full bg-surface-3 rounded-full h-1.5">
                      <div className="h-1.5 rounded-full" style={{ width: `${pct}%`, backgroundColor: p.cor }} />
                    </div>
                  )}
                  {(p.dataInicio || p.dataFim) && (
                    <p className="text-xs text-muted-foreground">{p.dataInicio ? formatDate(p.dataInicio) : "—"} → {p.dataFim ? formatDate(p.dataFim) : "Sem prazo"}</p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={modal} onOpenChange={setModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Editar Projeto" : "Novo Projeto"}</DialogTitle>
            <DialogDescription>Dados do projeto</DialogDescription>
          </DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={form.nome} onChange={e => setForm(p => ({ ...p, nome: e.target.value }))} placeholder="Nome do projeto" /></div>
            <div className="space-y-1.5"><Label>Descrição</Label><Input value={form.descricao} onChange={e => setForm(p => ({ ...p, descricao: e.target.value }))} placeholder="Breve descrição" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Categoria</Label><Input value={form.categoria} onChange={e => setForm(p => ({ ...p, categoria: e.target.value }))} placeholder="Ex: Software, Loja..." /></div>
              <div className="space-y-1.5">
                <Label>Status</Label>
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
              <div className="space-y-1.5 col-span-2"><Label>Cor</Label><Input type="color" value={form.cor} onChange={e => setForm(p => ({ ...p, cor: e.target.value }))} className="h-9 cursor-pointer" /></div>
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
            <AlertDialogDescription>Todas as tarefas associadas serão excluídas.</AlertDialogDescription>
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
