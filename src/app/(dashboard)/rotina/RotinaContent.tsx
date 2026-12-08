"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, CheckSquare, Calendar, BookOpen, Target, Check, Pencil, Trash2 } from "lucide-react";
import { cn, formatDate, formatDateTime } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

type Tarefa = { id: string; titulo: string; descricao?: string | null; status: string; prioridade: string; dataVencimento?: string | null; concluida: boolean };
type Evento = { id: string; titulo: string; descricao?: string | null; dataInicio: string; dataFim?: string | null; local?: string | null; tipo?: string | null };
type Habito = { id: string; nome: string; frequencia: string; meta: number; cor: string; ativo: boolean; registros: any[] };
type Nota = { id: string; titulo: string; conteudo: string; fixada: boolean; tags: string[]; updatedAt: string };

const PRIORIDADE_COLOR: Record<string, string> = { URGENTE: "text-danger", ALTA: "text-warning", MEDIA: "text-info", BAIXA: "text-muted-foreground" };
const PRIORIDADE_BAR: Record<string, string> = { URGENTE: "bg-danger", ALTA: "bg-warning", MEDIA: "bg-info", BAIXA: "bg-muted" };

export function RotinaContent({ data }: { data: { tarefas: Tarefa[]; eventos: Evento[]; habitos: Habito[]; notas: Nota[] } }) {
  const [tarefas, setTarefas] = useState<Tarefa[]>(data.tarefas);
  const [eventos, setEventos] = useState<Evento[]>(data.eventos);
  const [habitos, setHabitos] = useState<Habito[]>(data.habitos);
  const [notas, setNotas] = useState<Nota[]>(data.notas);
  const [aba, setAba] = useState("tarefas");

  // Tarefa
  const [modalT, setModalT] = useState(false);
  const [editingT, setEditingT] = useState<Tarefa | null>(null);
  const [formT, setFormT] = useState({ titulo: "", descricao: "", prioridade: "MEDIA", dataVencimento: "" });
  const [savingT, setSavingT] = useState(false);
  const [deletingT, setDeletingT] = useState<string | null>(null);

  // Evento
  const [modalE, setModalE] = useState(false);
  const [editingE, setEditingE] = useState<Evento | null>(null);
  const [formE, setFormE] = useState({ titulo: "", descricao: "", dataInicio: "", dataFim: "", local: "", tipo: "" });
  const [savingE, setSavingE] = useState(false);
  const [deletingE, setDeletingE] = useState<string | null>(null);

  // Habito
  const [modalH, setModalH] = useState(false);
  const [editingH, setEditingH] = useState<Habito | null>(null);
  const [formH, setFormH] = useState({ nome: "", frequencia: "diario", meta: "1", cor: "#F97316" });
  const [savingH, setSavingH] = useState(false);
  const [deletingH, setDeletingH] = useState<string | null>(null);

  // Nota
  const [modalN, setModalN] = useState(false);
  const [editingN, setEditingN] = useState<Nota | null>(null);
  const [formN, setFormN] = useState({ titulo: "", conteudo: "" });
  const [savingN, setSavingN] = useState(false);
  const [deletingN, setDeletingN] = useState<string | null>(null);

  // ─── TAREFAS ───
  function openNewTarefa() { setEditingT(null); setFormT({ titulo: "", descricao: "", prioridade: "MEDIA", dataVencimento: "" }); setModalT(true); }
  function openEditTarefa(t: Tarefa) { setEditingT(t); setFormT({ titulo: t.titulo, descricao: t.descricao ?? "", prioridade: t.prioridade, dataVencimento: t.dataVencimento ? new Date(t.dataVencimento).toISOString().slice(0, 10) : "" }); setModalT(true); }

  async function saveTarefa() {
    if (!formT.titulo) { toast.error("Informe o título"); return; }
    setSavingT(true);
    try {
      if (editingT) {
        const res = await fetch(`/api/tarefas/${editingT.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formT, dataVencimento: formT.dataVencimento || null }) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setTarefas(prev => prev.map(t => t.id === editingT.id ? { ...t, ...updated, dataVencimento: updated.dataVencimento ?? null } : t));
        toast.success("Tarefa atualizada");
      } else {
        const res = await fetch("/api/tarefas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formT, dataVencimento: formT.dataVencimento || null }) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setTarefas(prev => [created, ...prev]);
        toast.success("Tarefa criada");
      }
      setModalT(false);
    } catch { toast.error("Erro ao salvar tarefa"); }
    finally { setSavingT(false); }
  }

  async function toggleTarefa(t: Tarefa) {
    try {
      const newStatus = t.concluida ? "PENDENTE" : "CONCLUIDA";
      await fetch(`/api/tarefas/${t.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: newStatus, concluida: !t.concluida }) });
      setTarefas(prev => prev.map(x => x.id === t.id ? { ...x, concluida: !t.concluida, status: newStatus } : x));
    } catch { toast.error("Erro"); }
  }

  async function deleteTarefa(id: string) {
    try {
      await fetch(`/api/tarefas/${id}`, { method: "DELETE" });
      setTarefas(prev => prev.filter(t => t.id !== id));
      toast.success("Tarefa removida");
    } catch { toast.error("Erro"); }
    finally { setDeletingT(null); }
  }

  // ─── EVENTOS ───
  function openNewEvento() { setEditingE(null); setFormE({ titulo: "", descricao: "", dataInicio: "", dataFim: "", local: "", tipo: "" }); setModalE(true); }
  function openEditEvento(e: Evento) {
    setEditingE(e);
    const toLocal = (iso: string) => { const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
    setFormE({ titulo: e.titulo, descricao: e.descricao ?? "", dataInicio: toLocal(e.dataInicio), dataFim: e.dataFim ? toLocal(e.dataFim) : "", local: e.local ?? "", tipo: e.tipo ?? "" });
    setModalE(true);
  }

  async function saveEvento() {
    if (!formE.titulo || !formE.dataInicio) { toast.error("Informe título e data"); return; }
    setSavingE(true);
    try {
      const payload = { ...formE, dataFim: formE.dataFim || null, local: formE.local || null, tipo: formE.tipo || null, descricao: formE.descricao || null };
      let saved: Evento;
      if (editingE) {
        const res = await fetch(`/api/eventos/${editingE.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        saved = await res.json();
        setEventos(prev => prev.map(e => e.id === editingE.id ? saved : e).sort((a, b) => new Date(a.dataInicio).getTime() - new Date(b.dataInicio).getTime()));
        toast.success("Evento atualizado");
      } else {
        const res = await fetch("/api/eventos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        saved = await res.json();
        setEventos(prev => [saved, ...prev].sort((a, b) => new Date(a.dataInicio).getTime() - new Date(b.dataInicio).getTime()));
        toast.success("Evento criado");
      }
      setModalE(false);
    } catch { toast.error("Erro ao salvar evento"); }
    finally { setSavingE(false); }
  }

  async function deleteEvento(id: string) {
    try {
      await fetch(`/api/eventos/${id}`, { method: "DELETE" });
      setEventos(prev => prev.filter(e => e.id !== id));
      toast.success("Evento removido");
    } catch { toast.error("Erro"); }
    finally { setDeletingE(null); }
  }

  // ─── HÁBITOS ───
  function openNewHabito() { setEditingH(null); setFormH({ nome: "", frequencia: "diario", meta: "1", cor: "#F97316" }); setModalH(true); }
  function openEditHabito(h: Habito) { setEditingH(h); setFormH({ nome: h.nome, frequencia: h.frequencia, meta: h.meta.toString(), cor: h.cor }); setModalH(true); }

  async function saveHabito() {
    if (!formH.nome) { toast.error("Informe o nome do hábito"); return; }
    setSavingH(true);
    try {
      if (editingH) {
        const res = await fetch(`/api/habitos/${editingH.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formH, meta: parseInt(formH.meta) }) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setHabitos(prev => prev.map(h => h.id === editingH.id ? { ...h, ...updated } : h));
        toast.success("Hábito atualizado");
      } else {
        const res = await fetch("/api/habitos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formH, meta: parseInt(formH.meta) }) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setHabitos(prev => [...prev, { ...created, registros: [] }]);
        toast.success("Hábito criado");
      }
      setModalH(false);
    } catch { toast.error("Erro ao salvar hábito"); }
    finally { setSavingH(false); }
  }

  async function toggleHabito(h: Habito) {
    const done = h.registros.length > 0;
    try {
      if (done) {
        await fetch(`/api/habitos/${h.id}/registro`, { method: "DELETE" });
        setHabitos(prev => prev.map(x => x.id === h.id ? { ...x, registros: [] } : x));
      } else {
        const res = await fetch(`/api/habitos/${h.id}/registro`, { method: "POST" });
        if (!res.ok) throw new Error();
        const reg = await res.json();
        setHabitos(prev => prev.map(x => x.id === h.id ? { ...x, registros: [reg] } : x));
      }
    } catch { toast.error("Erro"); }
  }

  async function deleteHabito(id: string) {
    try {
      await fetch(`/api/habitos/${id}`, { method: "DELETE" });
      setHabitos(prev => prev.filter(h => h.id !== id));
      toast.success("Hábito removido");
    } catch { toast.error("Erro"); }
    finally { setDeletingH(null); }
  }

  // ─── NOTAS ───
  function openNewNota() { setEditingN(null); setFormN({ titulo: "", conteudo: "" }); setModalN(true); }
  function openEditNota(n: Nota) { setEditingN(n); setFormN({ titulo: n.titulo, conteudo: n.conteudo }); setModalN(true); }

  async function saveNota() {
    if (!formN.titulo || !formN.conteudo) { toast.error("Preencha título e conteúdo"); return; }
    setSavingN(true);
    try {
      if (editingN) {
        const res = await fetch(`/api/notas/${editingN.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formN) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setNotas(prev => prev.map(n => n.id === editingN.id ? updated : n));
        toast.success("Nota atualizada");
      } else {
        const res = await fetch("/api/notas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formN) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setNotas(prev => [created, ...prev]);
        toast.success("Nota criada");
      }
      setModalN(false);
    } catch { toast.error("Erro ao salvar nota"); }
    finally { setSavingN(false); }
  }

  async function deleteNota(id: string) {
    try {
      await fetch(`/api/notas/${id}`, { method: "DELETE" });
      setNotas(prev => prev.filter(n => n.id !== id));
      toast.success("Nota removida");
    } catch { toast.error("Erro"); }
    finally { setDeletingN(null); }
  }

  const pendentes = tarefas.filter(t => !t.concluida);
  const concluidas = tarefas.filter(t => t.concluida);
  const habitosConcluidos = habitos.filter(h => h.registros.length > 0);

  const TABS = [
    { key: "tarefas", label: `Tarefas (${pendentes.length})`, icon: CheckSquare },
    { key: "eventos", label: "Agenda", icon: Calendar },
    { key: "habitos", label: "Hábitos", icon: Target },
    { key: "notas", label: "Notas", icon: BookOpen },
  ];

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Tarefas Pendentes", v: pendentes.length, icon: CheckSquare, c: "text-warning", bg: "bg-warning/10" },
          { label: "Concluídas", v: concluidas.length, icon: Check, c: "text-success", bg: "bg-success/10" },
          { label: "Próximos Eventos", v: eventos.length, icon: Calendar, c: "text-info", bg: "bg-info/10" },
          { label: "Hábitos Hoje", v: `${habitosConcluidos.length}/${habitos.length}`, icon: Target, c: "text-primary", bg: "bg-primary/10" },
        ].map(s => (
          <div key={s.label} className="glass-card p-4">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", s.bg)}>
              <s.icon className={cn("w-4 h-4", s.c)} />
            </div>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-xl font-bold text-foreground">{s.v}</p>
          </div>
        ))}
      </div>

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
          {/* ─── TAREFAS ─── */}
          {aba === "tarefas" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button size="sm" onClick={openNewTarefa}><Plus className="w-4 h-4" /> Nova Tarefa</Button>
              </div>
              {pendentes.length === 0 && concluidas.length === 0 ? (
                <div className="text-center py-10"><CheckSquare className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhuma tarefa</p></div>
              ) : (
                <div className="space-y-1.5">
                  {pendentes.map(t => (
                    <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-surface-2 group border border-transparent hover:border-border">
                      <button onClick={() => toggleTarefa(t)} className="w-5 h-5 rounded border-2 border-border hover:border-primary flex-shrink-0 flex items-center justify-center transition-colors" />
                      <div className={cn("w-1 h-5 rounded-full shrink-0", PRIORIDADE_BAR[t.prioridade] ?? "bg-muted")} />
                      <div className="flex-1 min-w-0">
                        <span className="text-sm text-foreground">{t.titulo}</span>
                        {t.dataVencimento && <p className="text-xs text-muted-foreground">{formatDate(t.dataVencimento)}</p>}
                      </div>
                      <span className={cn("text-xs font-medium shrink-0", PRIORIDADE_COLOR[t.prioridade])}>{t.prioridade}</span>
                      <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
                        <Button variant="ghost" size="icon-sm" onClick={() => openEditTarefa(t)}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => setDeletingT(t.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                  ))}
                  {concluidas.length > 0 && (
                    <>
                      <p className="text-xs text-muted-foreground pt-2">Concluídas ({concluidas.length})</p>
                      {concluidas.map(t => (
                        <div key={t.id} className="flex items-center gap-3 p-2.5 rounded-lg opacity-50 group">
                          <button onClick={() => toggleTarefa(t)} className="w-5 h-5 rounded border-2 border-primary bg-primary flex-shrink-0 flex items-center justify-center">
                            <Check className="w-3 h-3 text-white" />
                          </button>
                          <span className="flex-1 text-sm text-muted-foreground line-through">{t.titulo}</span>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeletingT(t.id)} className="opacity-0 group-hover:opacity-100 text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ─── EVENTOS ─── */}
          {aba === "eventos" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button size="sm" onClick={openNewEvento}><Plus className="w-4 h-4" /> Novo Evento</Button>
              </div>
              {eventos.length === 0 ? (
                <div className="text-center py-10"><Calendar className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum evento agendado</p></div>
              ) : (
                <div className="space-y-2">
                  {eventos.map(e => (
                    <div key={e.id} className="flex gap-3 p-3 bg-surface-2 rounded-lg border border-border group">
                      <div className="w-1 rounded-full bg-primary shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground">{e.titulo}</p>
                        <p className="text-xs text-muted-foreground">{formatDateTime(e.dataInicio)}{e.local ? ` · ${e.local}` : ""}</p>
                        {e.tipo && <Badge variant="secondary" className="text-[10px] mt-1">{e.tipo}</Badge>}
                      </div>
                      <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity shrink-0">
                        <Button variant="ghost" size="icon-sm" onClick={() => openEditEvento(e)}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => setDeletingE(e.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── HÁBITOS ─── */}
          {aba === "habitos" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button size="sm" onClick={openNewHabito}><Plus className="w-4 h-4" /> Novo Hábito</Button>
              </div>
              {habitos.length === 0 ? (
                <div className="text-center py-10"><Target className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum hábito cadastrado</p></div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {habitos.map(h => {
                    const done = h.registros.length > 0;
                    return (
                      <div key={h.id} className={cn("flex items-center gap-3 p-3 rounded-lg border transition-colors group", done ? "bg-success/5 border-success/20" : "bg-surface-2 border-border")}>
                        <button onClick={() => toggleHabito(h)} className={cn("w-8 h-8 rounded-lg flex items-center justify-center transition-colors shrink-0", done ? "bg-success text-white" : "bg-surface-3 text-muted-foreground hover:bg-primary/20 hover:text-primary")}>
                          <Check className="w-4 h-4" />
                        </button>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-foreground">{h.nome}</p>
                          <p className="text-xs text-muted-foreground capitalize">{h.frequencia} · meta: {h.meta}x</p>
                        </div>
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: h.cor }} />
                        <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditHabito(h)}><Pencil className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeletingH(h.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─── NOTAS ─── */}
          {aba === "notas" && (
            <div className="space-y-3">
              <div className="flex justify-end">
                <Button size="sm" onClick={openNewNota}><Plus className="w-4 h-4" /> Nova Nota</Button>
              </div>
              {notas.length === 0 ? (
                <div className="text-center py-10"><BookOpen className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhuma nota</p></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {notas.map(n => (
                    <div key={n.id} className="bg-surface-2 border border-border rounded-lg p-4 space-y-2 group">
                      <div className="flex items-start justify-between">
                        <p className="text-sm font-medium text-foreground line-clamp-1">{n.titulo}</p>
                        <div className="opacity-0 group-hover:opacity-100 flex gap-1 transition-opacity shrink-0">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditNota(n)}><Pencil className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeletingN(n.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground line-clamp-3">{n.conteudo}</p>
                      {n.tags && n.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1">{n.tags.map(tag => <Badge key={tag} variant="secondary" className="text-[10px]">{tag}</Badge>)}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─── MODAL TAREFA ─── */}
      <Dialog open={modalT} onOpenChange={setModalT}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingT ? "Editar Tarefa" : "Nova Tarefa"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formT.titulo} onChange={e => setFormT(p => ({ ...p, titulo: e.target.value }))} placeholder="O que fazer?" /></div>
            <div className="space-y-1.5"><Label>Descrição</Label><Input value={formT.descricao} onChange={e => setFormT(p => ({ ...p, descricao: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Prioridade</Label>
                <Select value={formT.prioridade} onValueChange={v => setFormT(p => ({ ...p, prioridade: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="URGENTE">Urgente</SelectItem>
                    <SelectItem value="ALTA">Alta</SelectItem>
                    <SelectItem value="MEDIA">Média</SelectItem>
                    <SelectItem value="BAIXA">Baixa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Vencimento</Label><Input type="date" value={formT.dataVencimento} onChange={e => setFormT(p => ({ ...p, dataVencimento: e.target.value }))} /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalT(false)}>Cancelar</Button>
            <Button onClick={saveTarefa} disabled={savingT}>{savingT ? "Salvando..." : editingT ? "Atualizar" : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL EVENTO ─── */}
      <Dialog open={modalE} onOpenChange={setModalE}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingE ? "Editar Evento" : "Novo Evento"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formE.titulo} onChange={e => setFormE(p => ({ ...p, titulo: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Data/Hora *</Label><Input type="datetime-local" value={formE.dataInicio} onChange={e => setFormE(p => ({ ...p, dataInicio: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Fim</Label><Input type="datetime-local" value={formE.dataFim} onChange={e => setFormE(p => ({ ...p, dataFim: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Local</Label><Input value={formE.local} onChange={e => setFormE(p => ({ ...p, local: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Tipo</Label><Input value={formE.tipo} onChange={e => setFormE(p => ({ ...p, tipo: e.target.value }))} placeholder="Reunião, Consulta..." /></div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalE(false)}>Cancelar</Button>
            <Button onClick={saveEvento} disabled={savingE}>{savingE ? "Salvando..." : editingE ? "Atualizar" : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL HÁBITO ─── */}
      <Dialog open={modalH} onOpenChange={setModalH}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editingH ? "Editar Hábito" : "Novo Hábito"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={formH.nome} onChange={e => setFormH(p => ({ ...p, nome: e.target.value }))} placeholder="Ex: Meditar, Exercitar..." /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Frequência</Label>
                <Select value={formH.frequencia} onValueChange={v => setFormH(p => ({ ...p, frequencia: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="diario">Diário</SelectItem>
                    <SelectItem value="semanal">Semanal</SelectItem>
                    <SelectItem value="mensal">Mensal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Meta (vezes)</Label><Input type="number" min="1" value={formH.meta} onChange={e => setFormH(p => ({ ...p, meta: e.target.value }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>Cor</Label><Input type="color" value={formH.cor} onChange={e => setFormH(p => ({ ...p, cor: e.target.value }))} className="h-9 cursor-pointer" /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalH(false)}>Cancelar</Button>
            <Button onClick={saveHabito} disabled={savingH}>{savingH ? "Salvando..." : editingH ? "Atualizar" : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL NOTA ─── */}
      <Dialog open={modalN} onOpenChange={setModalN}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingN ? "Editar Nota" : "Nova Nota"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formN.titulo} onChange={e => setFormN(p => ({ ...p, titulo: e.target.value }))} /></div>
            <div className="space-y-1.5">
              <Label>Conteúdo *</Label>
              <textarea value={formN.conteudo} onChange={e => setFormN(p => ({ ...p, conteudo: e.target.value }))}
                className="input-field min-h-[140px] resize-none" placeholder="Escreva aqui..." />
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalN(false)}>Cancelar</Button>
            <Button onClick={saveNota} disabled={savingN}>{savingN ? "Salvando..." : editingN ? "Atualizar" : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── CONFIRM DELETES ─── */}
      <AlertDialog open={!!deletingT} onOpenChange={() => setDeletingT(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover tarefa?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deletingT && deleteTarefa(deletingT)}>Remover</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!deletingE} onOpenChange={() => setDeletingE(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover evento?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deletingE && deleteEvento(deletingE)}>Remover</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!deletingH} onOpenChange={() => setDeletingH(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover hábito?</AlertDialogTitle><AlertDialogDescription>Todos os registros deste hábito também serão removidos.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deletingH && deleteHabito(deletingH)}>Remover</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!deletingN} onOpenChange={() => setDeletingN(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Remover nota?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deletingN && deleteNota(deletingN)}>Remover</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
