"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Code2, Server, Bug, ExternalLink, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

type BugItem = { id: string; titulo: string; descricao?: string | null; status: string; prioridade: string; servicoId: string; servico?: { id: string; nome: string }; criadoEm?: string | null };
type Servico = { id: string; nome: string; descricao?: string | null; status: string; tecnologias: string[]; versao?: string | null; repositorio?: string | null; urlProducao?: string | null; bugs: BugItem[] };
type Servidor = { id: string; nome: string; endereco?: string | null; sistemaOperacional?: string | null; finalidade?: string | null; status: string; linkGerenciamento?: string | null };

const STATUS_COLOR: Record<string, string> = {
  em_desenvolvimento: "text-warning", producao: "text-success", pausado: "text-muted-foreground",
  ativo: "text-success", inativo: "text-danger", manutencao: "text-warning",
};
const BUG_PRIO_COLOR: Record<string, string> = { critico: "text-danger", alto: "text-warning", medio: "text-info", baixo: "text-muted-foreground" };
const BUG_STATUS_BADGE: Record<string, any> = { aberto: "danger", em_andamento: "warning", resolvido: "success", fechado: "secondary" };

export function ProgramacaoContent({ data }: { data: { servicos: Servico[]; servidores: Servidor[]; bugs: BugItem[] } }) {
  const [servicos, setServicos] = useState<Servico[]>(data.servicos);
  const [servidores, setServidores] = useState<Servidor[]>(data.servidores);
  const [bugs, setBugs] = useState<BugItem[]>(data.bugs);
  const [aba, setAba] = useState("servicos");

  // --- Serviço ---
  const [modalS, setModalS] = useState(false);
  const [editingS, setEditingS] = useState<Servico | null>(null);
  const [formS, setFormS] = useState({ nome: "", descricao: "", status: "em_desenvolvimento", tecnologias: "", versao: "", repositorio: "", urlProducao: "" });
  const [savingS, setSavingS] = useState(false);
  const [deletingS, setDeletingS] = useState<string | null>(null);

  // --- Servidor ---
  const [modalSv, setModalSv] = useState(false);
  const [editingSv, setEditingSv] = useState<Servidor | null>(null);
  const [formSv, setFormSv] = useState({ nome: "", endereco: "", sistemaOperacional: "", finalidade: "", status: "ativo", linkGerenciamento: "" });
  const [savingSv, setSavingSv] = useState(false);
  const [deletingSv, setDeletingSv] = useState<string | null>(null);

  // --- Bug ---
  const [modalB, setModalB] = useState(false);
  const [editingB, setEditingB] = useState<BugItem | null>(null);
  const [formB, setFormB] = useState({ titulo: "", descricao: "", status: "aberto", prioridade: "medio", servicoId: "" });
  const [savingB, setSavingB] = useState(false);
  const [deletingB, setDeletingB] = useState<string | null>(null);
  const [filterServico, setFilterServico] = useState("todos");

  function openNewServico() { setEditingS(null); setFormS({ nome: "", descricao: "", status: "em_desenvolvimento", tecnologias: "", versao: "", repositorio: "", urlProducao: "" }); setModalS(true); }
  function openEditServico(s: Servico) { setEditingS(s); setFormS({ nome: s.nome, descricao: s.descricao ?? "", status: s.status, tecnologias: s.tecnologias.join(", "), versao: s.versao ?? "", repositorio: s.repositorio ?? "", urlProducao: s.urlProducao ?? "" }); setModalS(true); }

  async function saveServico() {
    if (!formS.nome) { toast.error("Informe o nome"); return; }
    setSavingS(true);
    try {
      const payload = { ...formS, tecnologias: formS.tecnologias ? formS.tecnologias.split(",").map(t => t.trim()) : [], descricao: formS.descricao || null, versao: formS.versao || null, repositorio: formS.repositorio || null, urlProducao: formS.urlProducao || null };
      let res: Response;
      if (editingS) {
        res = await fetch(`/api/servicos/${editingS.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      } else {
        res = await fetch("/api/servicos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      }
      if (!res.ok) throw new Error();
      const saved = await res.json();
      if (editingS) {
        setServicos(prev => prev.map(s => s.id === editingS.id ? { ...saved, bugs: s.bugs } : s));
      } else {
        setServicos(prev => [{ ...saved, bugs: [] }, ...prev]);
      }
      toast.success(editingS ? "Serviço atualizado" : "Serviço criado");
      setModalS(false);
    } catch { toast.error("Erro ao salvar"); }
    finally { setSavingS(false); }
  }

  async function deleteServico(id: string) {
    try {
      const res = await fetch(`/api/servicos/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setServicos(prev => prev.filter(s => s.id !== id));
      setBugs(prev => prev.filter(b => b.servicoId !== id));
      toast.success("Serviço removido");
    } catch { toast.error("Erro ao remover"); }
    finally { setDeletingS(null); }
  }

  function openNewServidor() { setEditingSv(null); setFormSv({ nome: "", endereco: "", sistemaOperacional: "", finalidade: "", status: "ativo", linkGerenciamento: "" }); setModalSv(true); }
  function openEditServidor(sv: Servidor) { setEditingSv(sv); setFormSv({ nome: sv.nome, endereco: sv.endereco ?? "", sistemaOperacional: sv.sistemaOperacional ?? "", finalidade: sv.finalidade ?? "", status: sv.status, linkGerenciamento: sv.linkGerenciamento ?? "" }); setModalSv(true); }

  async function saveServidor() {
    if (!formSv.nome) { toast.error("Informe o nome"); return; }
    setSavingSv(true);
    try {
      let res: Response;
      if (editingSv) {
        res = await fetch(`/api/servidores/${editingSv.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formSv) });
      } else {
        res = await fetch("/api/servidores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formSv) });
      }
      if (!res.ok) throw new Error();
      const saved = await res.json();
      if (editingSv) {
        setServidores(prev => prev.map(sv => sv.id === editingSv.id ? saved : sv));
      } else {
        setServidores(prev => [...prev, saved]);
      }
      toast.success(editingSv ? "Servidor atualizado" : "Servidor cadastrado");
      setModalSv(false);
    } catch { toast.error("Erro ao salvar"); }
    finally { setSavingSv(false); }
  }

  async function deleteServidor(id: string) {
    try {
      const res = await fetch(`/api/servidores/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setServidores(prev => prev.filter(sv => sv.id !== id));
      toast.success("Servidor removido");
    } catch { toast.error("Erro ao remover"); }
    finally { setDeletingSv(null); }
  }

  function openNewBug() { setEditingB(null); setFormB({ titulo: "", descricao: "", status: "aberto", prioridade: "medio", servicoId: servicos[0]?.id ?? "" }); setModalB(true); }
  function openEditBug(b: BugItem) { setEditingB(b); setFormB({ titulo: b.titulo, descricao: b.descricao ?? "", status: b.status, prioridade: b.prioridade, servicoId: b.servicoId }); setModalB(true); }

  async function saveBug() {
    if (!formB.titulo) { toast.error("Informe o título"); return; }
    if (!formB.servicoId) { toast.error("Selecione um serviço"); return; }
    setSavingB(true);
    try {
      const payload = { ...formB, descricao: formB.descricao || null };
      let res: Response;
      if (editingB) {
        res = await fetch(`/api/bugs/${editingB.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      } else {
        res = await fetch("/api/bugs", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      }
      if (!res.ok) throw new Error();
      const saved = await res.json();
      const withServico = { ...saved, servico: servicos.find(s => s.id === saved.servicoId) ? { id: saved.servicoId, nome: servicos.find(s => s.id === saved.servicoId)!.nome } : undefined };
      if (editingB) {
        setBugs(prev => prev.map(b => b.id === editingB.id ? withServico : b));
        setServicos(prev => prev.map(s => s.id === withServico.servicoId ? { ...s, bugs: s.bugs.map(b => b.id === editingB.id ? withServico : b) } : s));
      } else {
        setBugs(prev => [withServico, ...prev]);
        setServicos(prev => prev.map(s => s.id === withServico.servicoId ? { ...s, bugs: [withServico, ...s.bugs] } : s));
      }
      toast.success(editingB ? "Bug atualizado" : "Bug registrado");
      setModalB(false);
    } catch { toast.error("Erro ao salvar"); }
    finally { setSavingB(false); }
  }

  async function deleteBug(id: string, servicoId: string) {
    try {
      const res = await fetch(`/api/bugs/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setBugs(prev => prev.filter(b => b.id !== id));
      setServicos(prev => prev.map(s => s.id === servicoId ? { ...s, bugs: s.bugs.filter(b => b.id !== id) } : s));
      toast.success("Bug removido");
    } catch { toast.error("Erro ao remover"); }
    finally { setDeletingB(null); }
  }

  const bugsFiltered = filterServico === "todos" ? bugs : bugs.filter(b => b.servicoId === filterServico);
  const bugsAbertos = bugs.filter(b => b.status === "aberto").length;

  const TABS = [
    { key: "servicos", label: "Serviços", icon: Code2 },
    { key: "servidores", label: "Servidores", icon: Server },
    { key: "bugs", label: `Bugs (${bugsAbertos})`, icon: Bug },
  ];

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[{ label: "Serviços", v: servicos.length, icon: Code2, color: "text-primary", bg: "bg-primary/10" },
          { label: "Servidores", v: servidores.length, icon: Server, color: "text-info", bg: "bg-info/10" },
          { label: "Bugs Abertos", v: bugsAbertos, icon: Bug, color: "text-danger", bg: "bg-danger/10" }].map(s => (
          <div key={s.label} className="glass-card p-4">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", s.bg)}>
              <s.icon className={cn("w-4 h-4", s.color)} />
            </div>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-2xl font-bold text-foreground">{s.v}</p>
          </div>
        ))}
      </div>

      <div className="glass-card">
        <div className="flex border-b border-border overflow-x-auto">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setAba(t.key)}
              className={cn("px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5",
                aba === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
              <t.icon className="w-3.5 h-3.5" />{t.label}
            </button>
          ))}
        </div>
        <div className="p-5">

          {/* ─── SERVIÇOS ─── */}
          {aba === "servicos" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={openNewServico}><Plus className="w-4 h-4" /> Novo Serviço</Button></div>
              {servicos.length === 0 ? (
                <div className="text-center py-10"><Code2 className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum serviço cadastrado</p></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {servicos.map(s => (
                    <div key={s.id} className="bg-surface-2 border border-border rounded-xl p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground">{s.nome}</p>
                          {s.descricao && <p className="text-xs text-muted-foreground line-clamp-1">{s.descricao}</p>}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className={cn("text-xs font-medium", STATUS_COLOR[s.status] ?? "text-muted-foreground")}>{s.status.replace(/_/g, " ")}</span>
                          {s.urlProducao && <a href={s.urlProducao} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3 h-3 text-muted-foreground" /></a>}
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditServico(s)}><Pencil className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeletingS(s.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                      {s.tecnologias.length > 0 && (
                        <div className="flex flex-wrap gap-1">{s.tecnologias.map(t => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}</div>
                      )}
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {s.versao && <span>v{s.versao}</span>}
                        <button onClick={() => { setAba("bugs"); setFilterServico(s.id); }} className={cn("hover:underline", s.bugs.filter(b => b.status === "aberto").length > 0 ? "text-danger" : "")}>
                          {s.bugs.filter(b => b.status === "aberto").length} bug{s.bugs.filter(b => b.status === "aberto").length !== 1 ? "s" : ""}
                        </button>
                        {s.repositorio && <a href={s.repositorio} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Repo</a>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── SERVIDORES ─── */}
          {aba === "servidores" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={openNewServidor}><Plus className="w-4 h-4" /> Novo Servidor</Button></div>
              {servidores.length === 0 ? (
                <div className="text-center py-10"><Server className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum servidor cadastrado</p></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {servidores.map(sv => (
                    <div key={sv.id} className="bg-surface-2 border border-border rounded-xl p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <p className="text-sm font-semibold text-foreground">{sv.nome}</p>
                        <div className="flex items-center gap-1">
                          <span className={cn("text-xs font-medium", STATUS_COLOR[sv.status] ?? "text-muted-foreground")}>{sv.status}</span>
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditServidor(sv)}><Pencil className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeletingSv(sv.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                      {sv.endereco && <p className="font-mono text-xs text-muted-foreground">{sv.endereco}</p>}
                      {sv.sistemaOperacional && <Badge variant="secondary">{sv.sistemaOperacional}</Badge>}
                      {sv.finalidade && <p className="text-xs text-muted-foreground">{sv.finalidade}</p>}
                      {sv.linkGerenciamento && <a href={sv.linkGerenciamento} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline flex items-center gap-1"><ExternalLink className="w-3 h-3" />Gerenciar</a>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── BUGS ─── */}
          {aba === "bugs" && (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Select value={filterServico} onValueChange={setFilterServico}>
                  <SelectTrigger className="w-48"><SelectValue placeholder="Todos os serviços" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos os serviços</SelectItem>
                    {servicos.map(s => <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="flex-1" />
                <Button size="sm" onClick={openNewBug} disabled={servicos.length === 0}><Plus className="w-4 h-4" /> Novo Bug</Button>
              </div>
              {bugsFiltered.length === 0 ? (
                <div className="text-center py-10"><Bug className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">{bugs.length === 0 ? "Nenhum bug registrado" : "Nenhum bug neste serviço"}</p></div>
              ) : (
                <div className="space-y-2">
                  {bugsFiltered.map(b => (
                    <div key={b.id} className="flex items-start gap-3 p-3 bg-surface-2 border border-border rounded-lg">
                      <div className={cn("w-1.5 mt-1.5 h-5 rounded-full shrink-0",
                        b.prioridade === "critico" ? "bg-danger" : b.prioridade === "alto" ? "bg-warning" : b.prioridade === "medio" ? "bg-info" : "bg-muted")} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <span className="text-sm font-medium text-foreground">{b.titulo}</span>
                          <Badge variant={BUG_STATUS_BADGE[b.status] ?? "secondary"}>{b.status.replace(/_/g, " ")}</Badge>
                          {b.servico && <span className="text-xs text-muted-foreground">· {b.servico.nome}</span>}
                        </div>
                        {b.descricao && <p className="text-xs text-muted-foreground line-clamp-2">{b.descricao}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <span className={cn("text-xs font-medium", BUG_PRIO_COLOR[b.prioridade] ?? "text-muted-foreground")}>{b.prioridade}</span>
                        <Button variant="ghost" size="icon-sm" onClick={() => openEditBug(b)}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => setDeletingB(b.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─── MODAL SERVIÇO ─── */}
      <Dialog open={modalS} onOpenChange={setModalS}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{editingS ? "Editar Serviço" : "Novo Serviço"}</DialogTitle><DialogDescription>Cadastrar projeto de software</DialogDescription></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={formS.nome} onChange={e => setFormS(p => ({ ...p, nome: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>Descrição</Label><Input value={formS.descricao} onChange={e => setFormS(p => ({ ...p, descricao: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={formS.status} onValueChange={v => setFormS(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="em_desenvolvimento">Em Desenvolvimento</SelectItem>
                    <SelectItem value="producao">Produção</SelectItem>
                    <SelectItem value="pausado">Pausado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Versão</Label><Input value={formS.versao} onChange={e => setFormS(p => ({ ...p, versao: e.target.value }))} placeholder="1.0.0" /></div>
            </div>
            <div className="space-y-1.5"><Label>Tecnologias (separadas por vírgula)</Label><Input value={formS.tecnologias} onChange={e => setFormS(p => ({ ...p, tecnologias: e.target.value }))} placeholder="Next.js, TypeScript, PostgreSQL" /></div>
            <div className="space-y-1.5"><Label>Repositório</Label><Input value={formS.repositorio} onChange={e => setFormS(p => ({ ...p, repositorio: e.target.value }))} placeholder="https://github.com/..." /></div>
            <div className="space-y-1.5"><Label>URL Produção</Label><Input value={formS.urlProducao} onChange={e => setFormS(p => ({ ...p, urlProducao: e.target.value }))} placeholder="https://..." /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalS(false)}>Cancelar</Button>
            <Button onClick={saveServico} disabled={savingS}>{savingS ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL SERVIDOR ─── */}
      <Dialog open={modalSv} onOpenChange={setModalSv}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingSv ? "Editar Servidor" : "Novo Servidor"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={formSv.nome} onChange={e => setFormSv(p => ({ ...p, nome: e.target.value }))} placeholder="VPS Principal, Servidor FiveM..." /></div>
            <div className="space-y-1.5"><Label>Endereço / IP</Label><Input value={formSv.endereco} onChange={e => setFormSv(p => ({ ...p, endereco: e.target.value }))} placeholder="192.168.1.1 ou dominio.com" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Sistema Operacional</Label><Input value={formSv.sistemaOperacional} onChange={e => setFormSv(p => ({ ...p, sistemaOperacional: e.target.value }))} placeholder="Ubuntu 22.04" /></div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={formSv.status} onValueChange={v => setFormSv(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                    <SelectItem value="manutencao">Manutenção</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5"><Label>Finalidade</Label><Input value={formSv.finalidade} onChange={e => setFormSv(p => ({ ...p, finalidade: e.target.value }))} placeholder="Hospedagem LIFE OS, FiveM..." /></div>
            <div className="space-y-1.5"><Label>Link de Gerenciamento</Label><Input value={formSv.linkGerenciamento} onChange={e => setFormSv(p => ({ ...p, linkGerenciamento: e.target.value }))} placeholder="https://painel..." /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalSv(false)}>Cancelar</Button>
            <Button onClick={saveServidor} disabled={savingSv}>{savingSv ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL BUG ─── */}
      <Dialog open={modalB} onOpenChange={setModalB}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingB ? "Editar Bug" : "Novo Bug"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formB.titulo} onChange={e => setFormB(p => ({ ...p, titulo: e.target.value }))} placeholder="Descrição breve do bug..." /></div>
            <div className="space-y-1.5"><Label>Serviço *</Label>
              <Select value={formB.servicoId} onValueChange={v => setFormB(p => ({ ...p, servicoId: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione o serviço" /></SelectTrigger>
                <SelectContent>{servicos.map(s => <SelectItem key={s.id} value={s.id}>{s.nome}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Prioridade</Label>
                <Select value={formB.prioridade} onValueChange={v => setFormB(p => ({ ...p, prioridade: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="critico">Crítico</SelectItem>
                    <SelectItem value="alto">Alto</SelectItem>
                    <SelectItem value="medio">Médio</SelectItem>
                    <SelectItem value="baixo">Baixo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={formB.status} onValueChange={v => setFormB(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="aberto">Aberto</SelectItem>
                    <SelectItem value="em_andamento">Em Andamento</SelectItem>
                    <SelectItem value="resolvido">Resolvido</SelectItem>
                    <SelectItem value="fechado">Fechado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5"><Label>Descrição</Label><Input value={formB.descricao} onChange={e => setFormB(p => ({ ...p, descricao: e.target.value }))} placeholder="Passos para reproduzir..." /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalB(false)}>Cancelar</Button>
            <Button onClick={saveBug} disabled={savingB}>{savingB ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── CONFIRM DELETES ─── */}
      <AlertDialog open={!!deletingS} onOpenChange={() => setDeletingS(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remover serviço?</AlertDialogTitle><AlertDialogDescription>Todos os bugs vinculados também serão removidos.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingS && deleteServico(deletingS)}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deletingSv} onOpenChange={() => setDeletingSv(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remover servidor?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingSv && deleteServidor(deletingSv)}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deletingB} onOpenChange={() => setDeletingB(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remover bug?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { const b = bugs.find(x => x.id === deletingB); if (b) deleteBug(b.id, b.servicoId); }}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
