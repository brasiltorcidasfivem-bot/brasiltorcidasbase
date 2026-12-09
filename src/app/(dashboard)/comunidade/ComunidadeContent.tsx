"use client";

import { useState, useMemo } from "react";
import { toast } from "sonner";
import {
  Users, Shield, UserCheck, UserPlus, Pencil, Trash2, Search,
  LayoutGrid, List, Clock, Briefcase, CheckSquare, Video, ChevronDown,
  X, Eye, EyeOff, Star, TrendingUp, Calendar,
} from "lucide-react";
import { cn, formatDate, getInitials } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

type Projeto = { nome: string; status: string; cor: string };
type Membro = {
  id: string; name: string; email: string; role: string; active: boolean; avatar?: string | null;
  createdAt: string; ultimoAcesso?: string | null;
  totalTarefas: number; totalProjetos: number; totalLives: number; totalVideos: number;
  projetos: Projeto[];
};

const ROLE_META: Record<string, { label: string; color: string; bg: string; badge: any }> = {
  ADMIN_PRINCIPAL: { label: "Admin Principal", color: "text-primary",    bg: "bg-primary/10",  badge: "default" },
  ADMIN:           { label: "Admin",           color: "text-warning",    bg: "bg-warning/10",  badge: "warning" },
  COLABORADOR:     { label: "Colaborador",     color: "text-info",       bg: "bg-info/10",     badge: "info" },
  VISUALIZADOR:    { label: "Visualizador",    color: "text-muted-foreground", bg: "bg-surface-3", badge: "secondary" },
};

function isOnline(ultimoAcesso?: string | null) {
  if (!ultimoAcesso) return false;
  return new Date().getTime() - new Date(ultimoAcesso).getTime() < 15 * 60 * 1000;
}

function timeAgo(iso?: string | null) {
  if (!iso) return "Nunca";
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Agora";
  if (mins < 60) return `${mins}m atrás`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h atrás`;
  return formatDate(iso);
}

export function ComunidadeContent({ data, currentUserId, currentUserRole }: {
  data: { membros: Membro[]; stats: { total: number; ativos: number; admins: number; novosMes: number } };
  currentUserId: string;
  currentUserRole: string;
}) {
  const [membros, setMembros] = useState<Membro[]>(data.membros);
  const [view, setView] = useState<"grid" | "list">("grid");
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("TODOS");
  const [filterStatus, setFilterStatus] = useState("TODOS");

  // Profile modal
  const [profileM, setProfileM] = useState<Membro | null>(null);

  // Edit modal
  const [editingM, setEditingM] = useState<Membro | null>(null);
  const [formM, setFormM] = useState({ name: "", role: "COLABORADOR", active: true });
  const [savingM, setSavingM] = useState(false);

  // Invite modal
  const [showInvite, setShowInvite] = useState(false);
  const [invite, setInvite] = useState({ name: "", email: "", password: "", role: "COLABORADOR" });
  const [showPwd, setShowPwd] = useState(false);
  const [savingInvite, setSavingInvite] = useState(false);

  // Delete
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isAdmin = ["ADMIN_PRINCIPAL", "ADMIN"].includes(currentUserRole);

  const filtered = useMemo(() => {
    let list = membros;
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(m => m.name.toLowerCase().includes(q) || m.email.toLowerCase().includes(q));
    }
    if (filterRole !== "TODOS") list = list.filter(m => m.role === filterRole);
    if (filterStatus === "ATIVO") list = list.filter(m => m.active);
    if (filterStatus === "INATIVO") list = list.filter(m => !m.active);
    return list;
  }, [membros, search, filterRole, filterStatus]);

  async function saveEdit() {
    if (!editingM) return;
    setSavingM(true);
    try {
      const res = await fetch(`/api/membros/${editingM.id}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formM),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const updated = await res.json();
      setMembros(prev => prev.map(m => m.id === editingM.id ? { ...m, ...updated } : m));
      if (profileM?.id === editingM.id) setProfileM(prev => prev ? { ...prev, ...updated } : null);
      setEditingM(null);
      toast.success("Membro atualizado");
    } catch (e: any) { toast.error(e.message || "Erro ao salvar"); }
    finally { setSavingM(false); }
  }

  async function saveInvite() {
    if (!invite.name.trim() || !invite.email.trim() || !invite.password.trim()) {
      toast.error("Preencha nome, email e senha"); return;
    }
    setSavingInvite(true);
    try {
      const res = await fetch("/api/membros", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(invite),
      });
      if (!res.ok) throw new Error((await res.json()).error);
      const created = await res.json();
      setMembros(prev => [...prev, { ...created, totalTarefas: 0, totalProjetos: 0, totalLives: 0, totalVideos: 0, projetos: [] }]);
      setShowInvite(false);
      setInvite({ name: "", email: "", password: "", role: "COLABORADOR" });
      toast.success(`${created.name} adicionado à equipe!`);
    } catch (e: any) { toast.error(e.message || "Erro ao criar membro"); }
    finally { setSavingInvite(false); }
  }

  async function deleteMembro(id: string) {
    try {
      const res = await fetch(`/api/membros/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error((await res.json()).error);
      setMembros(prev => prev.filter(m => m.id !== id));
      if (profileM?.id === id) setProfileM(null);
      toast.success("Membro removido");
    } catch (e: any) { toast.error(e.message || "Erro ao remover"); }
    finally { setDeletingId(null); }
  }

  function openEdit(m: Membro) {
    setEditingM(m);
    setFormM({ name: m.name, role: m.role, active: m.active });
  }

  const stats = [
    { label: "Total de Membros", value: data.stats.total, icon: Users, color: "text-primary", bg: "bg-primary/10" },
    { label: "Membros Ativos", value: data.stats.ativos, icon: UserCheck, color: "text-success", bg: "bg-success/10" },
    { label: "Administradores", value: data.stats.admins, icon: Shield, color: "text-warning", bg: "bg-warning/10" },
    { label: "Novos este mês", value: data.stats.novosMes, icon: TrendingUp, color: "text-info", bg: "bg-info/10" },
  ];

  return (
    <div className="p-6 space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(s => (
          <div key={s.label} className="glass-card p-4">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", s.bg)}>
              <s.icon className={cn("w-4 h-4", s.color)} />
            </div>
            <p className="text-xs text-muted-foreground leading-tight">{s.label}</p>
            <p className="text-2xl font-bold text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="glass-card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Buscar por nome ou email..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-2 flex-wrap">
            <Select value={filterRole} onValueChange={setFilterRole}>
              <SelectTrigger className="w-40 h-9">
                <Shield className="w-3.5 h-3.5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos os papéis</SelectItem>
                <SelectItem value="ADMIN_PRINCIPAL">Admin Principal</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="COLABORADOR">Colaborador</SelectItem>
                <SelectItem value="VISUALIZADOR">Visualizador</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-32 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos</SelectItem>
                <SelectItem value="ATIVO">Ativos</SelectItem>
                <SelectItem value="INATIVO">Inativos</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex border border-border rounded-lg overflow-hidden">
              <button onClick={() => setView("grid")} className={cn("px-2.5 py-2 transition-colors", view === "grid" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}>
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button onClick={() => setView("list")} className={cn("px-2.5 py-2 transition-colors", view === "list" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}>
                <List className="w-4 h-4" />
              </button>
            </div>
            {isAdmin && (
              <Button onClick={() => setShowInvite(true)} size="sm">
                <UserPlus className="w-4 h-4" /> Adicionar Membro
              </Button>
            )}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{filtered.length} de {membros.length} membros</p>
      </div>

      {/* Grid view */}
      {view === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(m => {
            const online = isOnline(m.ultimoAcesso);
            const rm = ROLE_META[m.role] ?? ROLE_META.VISUALIZADOR;
            return (
              <div key={m.id} onClick={() => setProfileM(m)}
                className={cn("glass-card p-5 cursor-pointer transition-all hover:border-primary/40 hover:shadow-lg group relative", !m.active && "opacity-60")}>
                {/* Top actions */}
                {isAdmin && m.id !== currentUserId && (
                  <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={e => { e.stopPropagation(); openEdit(m); }} className="w-7 h-7 rounded-lg bg-surface-3 hover:bg-primary/20 flex items-center justify-center transition-colors">
                      <Pencil className="w-3 h-3 text-muted-foreground hover:text-primary" />
                    </button>
                    {currentUserRole === "ADMIN_PRINCIPAL" && (
                      <button onClick={e => { e.stopPropagation(); setDeletingId(m.id); }} className="w-7 h-7 rounded-lg bg-surface-3 hover:bg-danger/10 flex items-center justify-center transition-colors">
                        <Trash2 className="w-3 h-3 text-muted-foreground hover:text-danger" />
                      </button>
                    )}
                  </div>
                )}

                {/* Avatar */}
                <div className="flex flex-col items-center text-center mb-4">
                  <div className="relative mb-3">
                    <div className={cn("w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold", rm.bg, rm.color)}>
                      {getInitials(m.name)}
                    </div>
                    <span className={cn("absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-2 border-surface-1", online ? "bg-success" : "bg-surface-3")} />
                  </div>
                  <h3 className="font-semibold text-foreground leading-tight">{m.name}</h3>
                  {m.id === currentUserId && <span className="text-[10px] text-primary font-medium">você</span>}
                  <p className="text-xs text-muted-foreground truncate max-w-full mt-0.5">{m.email}</p>
                </div>

                {/* Role badge */}
                <div className="flex justify-center mb-3">
                  <Badge variant={rm.badge as any} className="text-xs">{rm.label}</Badge>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { icon: CheckSquare, val: m.totalTarefas, label: "tarefas" },
                    { icon: Briefcase,   val: m.totalProjetos, label: "projetos" },
                  ].map(s => (
                    <div key={s.label} className="bg-surface-2 rounded-lg p-2 text-center">
                      <s.icon className="w-3.5 h-3.5 text-muted-foreground mx-auto mb-1" />
                      <p className="text-sm font-bold text-foreground">{s.val}</p>
                      <p className="text-[10px] text-muted-foreground">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* Last seen */}
                <div className="flex items-center justify-center gap-1 mt-3">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">{online ? "Online agora" : timeAgo(m.ultimoAcesso)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List view */}
      {view === "list" && (
        <div className="glass-card divide-y divide-border">
          {filtered.map(m => {
            const online = isOnline(m.ultimoAcesso);
            const rm = ROLE_META[m.role] ?? ROLE_META.VISUALIZADOR;
            return (
              <div key={m.id} onClick={() => setProfileM(m)}
                className={cn("flex items-center gap-4 px-5 py-3.5 hover:bg-surface-2/50 cursor-pointer transition-colors group", !m.active && "opacity-60")}>
                <div className="relative shrink-0">
                  <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold", rm.bg, rm.color)}>
                    {getInitials(m.name)}
                  </div>
                  <span className={cn("absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface-1", online ? "bg-success" : "bg-surface-3")} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-sm text-foreground">{m.name}</span>
                    {m.id === currentUserId && <span className="text-[10px] text-primary font-semibold">você</span>}
                    {!m.active && <Badge variant="secondary" className="text-[10px]">inativo</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                </div>
                <div className="hidden md:flex items-center gap-6 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><CheckSquare className="w-3 h-3" />{m.totalTarefas}</span>
                  <span className="flex items-center gap-1"><Briefcase className="w-3 h-3" />{m.totalProjetos}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{online ? <span className="text-success font-medium">Online</span> : timeAgo(m.ultimoAcesso)}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge variant={rm.badge as any} className="hidden sm:flex text-xs">{rm.label}</Badge>
                  {isAdmin && m.id !== currentUserId && (
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button variant="ghost" size="icon-sm" onClick={e => { e.stopPropagation(); openEdit(m); }}><Pencil className="w-3.5 h-3.5" /></Button>
                      {currentUserRole === "ADMIN_PRINCIPAL" && (
                        <Button variant="ghost" size="icon-sm" onClick={e => { e.stopPropagation(); setDeletingId(m.id); }} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filtered.length === 0 && (
        <div className="text-center py-16">
          <Users className="w-14 h-14 text-muted-foreground/20 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Nenhum membro encontrado</p>
          {(search || filterRole !== "TODOS" || filterStatus !== "TODOS") && (
            <button onClick={() => { setSearch(""); setFilterRole("TODOS"); setFilterStatus("TODOS"); }} className="text-xs text-primary mt-2 hover:underline">Limpar filtros</button>
          )}
        </div>
      )}

      {/* ─── PROFILE MODAL ─── */}
      <Dialog open={!!profileM} onOpenChange={() => setProfileM(null)}>
        <DialogContent className="max-w-md">
          {profileM && (() => {
            const rm = ROLE_META[profileM.role] ?? ROLE_META.VISUALIZADOR;
            const online = isOnline(profileM.ultimoAcesso);
            return (
              <>
                <DialogHeader>
                  <DialogTitle>Perfil do Membro</DialogTitle>
                  <DialogDescription>Informações e atividade de {profileM.name}</DialogDescription>
                </DialogHeader>
                <div className="p-6 pt-2 space-y-5">
                  {/* Header */}
                  <div className="flex items-start gap-4">
                    <div className="relative">
                      <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold", rm.bg, rm.color)}>
                        {getInitials(profileM.name)}
                      </div>
                      <span className={cn("absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-surface-1", online ? "bg-success" : "bg-surface-3")} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-foreground">{profileM.name}</h3>
                      <p className="text-sm text-muted-foreground">{profileM.email}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <Badge variant={rm.badge as any}>{rm.label}</Badge>
                        {!profileM.active && <Badge variant="secondary">inativo</Badge>}
                        {profileM.id === currentUserId && <Badge variant="default">você</Badge>}
                      </div>
                    </div>
                  </div>

                  {/* Stats grid */}
                  <div className="grid grid-cols-4 gap-2">
                    {[
                      { icon: CheckSquare, val: profileM.totalTarefas, label: "Tarefas", color: "text-warning" },
                      { icon: Briefcase,   val: profileM.totalProjetos, label: "Projetos", color: "text-info" },
                      { icon: Video,       val: profileM.totalLives + profileM.totalVideos, label: "Conteúdo", color: "text-primary" },
                      { icon: Star,        val: profileM.projetos.length, label: "Equipes", color: "text-success" },
                    ].map(s => (
                      <div key={s.label} className="bg-surface-2 rounded-xl p-3 text-center">
                        <s.icon className={cn("w-4 h-4 mx-auto mb-1", s.color)} />
                        <p className="text-lg font-bold text-foreground">{s.val}</p>
                        <p className="text-[10px] text-muted-foreground">{s.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Info rows */}
                  <div className="space-y-2">
                    {[
                      { icon: Calendar, label: "Membro desde", value: formatDate(profileM.createdAt) },
                      { icon: Clock, label: "Último acesso", value: online ? "Online agora" : timeAgo(profileM.ultimoAcesso) },
                    ].map(r => (
                      <div key={r.label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <r.icon className="w-3.5 h-3.5" />
                          <span className="text-sm">{r.label}</span>
                        </div>
                        <span className={cn("text-sm font-medium", online && r.label === "Último acesso" ? "text-success" : "text-foreground")}>{r.value}</span>
                      </div>
                    ))}
                  </div>

                  {/* Projetos */}
                  {profileM.projetos.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Projetos da equipe</p>
                      <div className="space-y-1.5">
                        {profileM.projetos.slice(0, 3).map((p, i) => (
                          <div key={i} className="flex items-center gap-2 text-sm">
                            <div className="w-2 h-2 rounded-full" style={{ backgroundColor: p.cor }} />
                            <span className="text-foreground truncate flex-1">{p.nome}</span>
                            <span className="text-xs text-muted-foreground shrink-0">{p.status.replace(/_/g, " ")}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                {isAdmin && profileM.id !== currentUserId && (
                  <DialogFooter className="px-6 pb-6 pt-0">
                    <Button variant="secondary" size="sm" onClick={() => { setProfileM(null); openEdit(profileM); }}>
                      <Pencil className="w-3.5 h-3.5" /> Editar Membro
                    </Button>
                    {currentUserRole === "ADMIN_PRINCIPAL" && (
                      <Button variant="ghost" size="sm" className="text-danger hover:bg-danger/10" onClick={() => { setProfileM(null); setDeletingId(profileM.id); }}>
                        <Trash2 className="w-3.5 h-3.5" /> Remover
                      </Button>
                    )}
                  </DialogFooter>
                )}
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ─── EDIT MODAL ─── */}
      <Dialog open={!!editingM} onOpenChange={() => setEditingM(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Editar Membro</DialogTitle><DialogDescription>Altere nome, papel e status</DialogDescription></DialogHeader>
          <div className="p-6 pt-4 space-y-4">
            <div className="space-y-1.5"><Label>Nome</Label>
              <Input value={formM.name} onChange={e => setFormM(p => ({ ...p, name: e.target.value }))} />
            </div>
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
            <div className="flex items-center gap-2 pt-1">
              <input type="checkbox" id="active-edit" checked={formM.active} onChange={e => setFormM(p => ({ ...p, active: e.target.checked }))} className="w-4 h-4 accent-primary" />
              <Label htmlFor="active-edit" className="cursor-pointer">Conta ativa</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setEditingM(null)}>Cancelar</Button>
            <Button onClick={saveEdit} disabled={savingM}>{savingM ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── INVITE MODAL ─── */}
      <Dialog open={showInvite} onOpenChange={v => { setShowInvite(v); if (!v) setInvite({ name: "", email: "", password: "", role: "COLABORADOR" }); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Adicionar Membro</DialogTitle><DialogDescription>Crie uma conta para o novo membro da equipe</DialogDescription></DialogHeader>
          <div className="p-6 pt-4 space-y-4">
            <div className="space-y-1.5"><Label>Nome completo *</Label>
              <Input placeholder="João Silva" value={invite.name} onChange={e => setInvite(p => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5"><Label>Email *</Label>
              <Input type="email" placeholder="joao@email.com" value={invite.email} onChange={e => setInvite(p => ({ ...p, email: e.target.value }))} />
            </div>
            <div className="space-y-1.5"><Label>Senha temporária *</Label>
              <div className="relative">
                <Input type={showPwd ? "text" : "password"} placeholder="Mínimo 6 caracteres" value={invite.password} onChange={e => setInvite(p => ({ ...p, password: e.target.value }))} className="pr-10" />
                <button onClick={() => setShowPwd(x => !x)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="space-y-1.5"><Label>Papel</Label>
              <Select value={invite.role} onValueChange={v => setInvite(p => ({ ...p, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {currentUserRole === "ADMIN_PRINCIPAL" && <SelectItem value="ADMIN_PRINCIPAL">Admin Principal</SelectItem>}
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="COLABORADOR">Colaborador</SelectItem>
                  <SelectItem value="VISUALIZADOR">Visualizador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">O membro poderá alterar a senha no primeiro acesso.</p>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setShowInvite(false)}>Cancelar</Button>
            <Button onClick={saveInvite} disabled={savingInvite}><UserPlus className="w-4 h-4" />{savingInvite ? "Criando..." : "Criar Conta"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── DELETE CONFIRM ─── */}
      <AlertDialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover membro?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação é irreversível. Todos os dados do usuário serão excluídos permanentemente.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingId && deleteMembro(deletingId)}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
