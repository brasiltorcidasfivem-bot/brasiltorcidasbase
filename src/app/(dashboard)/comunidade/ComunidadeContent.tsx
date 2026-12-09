"use client";

import { useState, useMemo } from "react";
import { toast } from "sonner";
import {
  Users, Shield, UserCheck, UserPlus, Pencil, Trash2, Search,
  LayoutGrid, List, Clock, Briefcase, CheckSquare, Video, Eye, EyeOff,
  Star, TrendingUp, Calendar, ExternalLink, Link2,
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
  bio?: string | null;
  youtube?: string | null; tiktok?: string | null; instagram?: string | null;
  kwai?: string | null; twitter?: string | null; twitch?: string | null; facebook?: string | null;
  totalTarefas: number; totalProjetos: number; totalLives: number; totalVideos: number;
  projetos: Projeto[];
};

const ROLE_META: Record<string, { label: string; color: string; bg: string; badge: any }> = {
  ADMIN_PRINCIPAL: { label: "Admin Principal", color: "text-primary",         bg: "bg-primary/10",  badge: "default" },
  ADMIN:           { label: "Admin",           color: "text-warning",         bg: "bg-warning/10",  badge: "warning" },
  COLABORADOR:     { label: "Colaborador",     color: "text-info",            bg: "bg-info/10",     badge: "info" },
  VISUALIZADOR:    { label: "Visualizador",    color: "text-muted-foreground",bg: "bg-surface-3",   badge: "secondary" },
};

type SocialKey = "youtube" | "tiktok" | "instagram" | "kwai" | "twitter" | "twitch" | "facebook";

const SOCIAIS: { key: SocialKey; label: string; color: string; placeholder: string; prefix: string }[] = [
  { key: "youtube",   label: "YouTube",   color: "#FF0000", placeholder: "https://youtube.com/@canal",  prefix: "https://youtube.com/@" },
  { key: "tiktok",    label: "TikTok",    color: "#000000", placeholder: "https://tiktok.com/@usuario", prefix: "https://tiktok.com/@" },
  { key: "instagram", label: "Instagram", color: "#E1306C", placeholder: "https://instagram.com/user",  prefix: "https://instagram.com/" },
  { key: "kwai",      label: "Kwai",      color: "#FF6900", placeholder: "https://kwai.com/@usuario",   prefix: "https://kwai.com/@" },
  { key: "twitter",   label: "X / Twitter", color: "#1DA1F2", placeholder: "https://x.com/usuario",    prefix: "https://x.com/" },
  { key: "twitch",    label: "Twitch",    color: "#9146FF", placeholder: "https://twitch.tv/canal",     prefix: "https://twitch.tv/" },
  { key: "facebook",  label: "Facebook",  color: "#1877F2", placeholder: "https://facebook.com/perfil",prefix: "https://facebook.com/" },
];

// SVG icons for each platform
const SocialIcon = ({ platform, size = 16 }: { platform: SocialKey; size?: number }) => {
  const icons: Record<SocialKey, React.ReactNode> = {
    youtube: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1C24 15.9 24 12 24 12s0-3.9-.5-5.8zM9.75 15.5v-7l6.5 3.5-6.5 3.5z"/>
      </svg>
    ),
    tiktok: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M19.6 3.3A4.9 4.9 0 0 1 14.8 0h-3.5v16.5a2.9 2.9 0 1 1-2.1-2.8V10a6.4 6.4 0 1 0 5.6 6.5V8.3a8.3 8.3 0 0 0 4.8 1.5V6.4a4.9 4.9 0 0 1-3-3.1z"/>
      </svg>
    ),
    instagram: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8 0 3.2 0 3.6-.1 4.8-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1-3.2 0-3.6 0-4.8-.1-3.2-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12c0-3.2 0-3.6.1-4.8C2.4 3.9 4 2.3 7.2 2.3c1.2-.1 1.6-.1 4.8-.1zm0-2.2C8.7 0 8.3 0 7.1.1 2.7.3.3 2.7.1 7.1 0 8.3 0 8.7 0 12c0 3.3 0 3.7.1 4.9.2 4.4 2.6 6.8 7 7C8.3 24 8.7 24 12 24s3.7 0 4.9-.1c4.4-.2 6.8-2.6 7-7 .1-1.2.1-1.6.1-4.9 0-3.3 0-3.7-.1-4.9-.2-4.4-2.6-6.8-7-7C15.7 0 15.3 0 12 0zm0 5.8a6.2 6.2 0 1 0 0 12.4A6.2 6.2 0 0 0 12 5.8zm0 10.2a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.4-11.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8z"/>
      </svg>
    ),
    kwai: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.6 0 12 0zm4.5 15.8-3-2.1v2.1H8V8.2h5.5v2.1l3-2.1v7.6z"/>
      </svg>
    ),
    twitter: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.2 2h3.5l-7.6 8.7L23 22h-7l-5.5-7.2L4.1 22H.6l8.1-9.3L1 2h7.1l4.9 6.5L18.2 2zM17 20h2L7.1 4H5L17 20z"/>
      </svg>
    ),
    twitch: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M11.6 6H13v4.5h-1.4V6zm3.8 0h1.4v4.5h-1.4V6zM2.1 0L0 4.5v17.1h5.7V24h3.2l2.4-2.4h4L21 16V0H2.1zm17.4 15L16 18.5h-4.8L9 20.7v-2.2H3.8V1.6h15.7V15z"/>
      </svg>
    ),
    facebook: (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor">
        <path d="M24 12.1C24 5.4 18.6 0 12 0S0 5.4 0 12.1C0 18.1 4.4 23 10.1 24v-8.4H7.1v-3.5h3V9.4c0-3 1.8-4.6 4.5-4.6 1.3 0 2.7.2 2.7.2V8h-1.5c-1.5 0-1.9.9-1.9 1.9v2.3h3.3l-.5 3.5H14v8.4C19.6 23 24 18.1 24 12.1z"/>
      </svg>
    ),
  };
  return <>{icons[platform]}</>;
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

function countSociais(m: Membro) {
  return SOCIAIS.filter(s => !!m[s.key]).length;
}

type FormSocial = { name: string; role: string; active: boolean; bio: string } & Record<SocialKey, string>;

const emptyForm = (): FormSocial => ({
  name: "", role: "COLABORADOR", active: true, bio: "",
  youtube: "", tiktok: "", instagram: "", kwai: "", twitter: "", twitch: "", facebook: "",
});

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

  const [profileM, setProfileM] = useState<Membro | null>(null);

  const [editingM, setEditingM] = useState<Membro | null>(null);
  const [formM, setFormM] = useState<FormSocial>(emptyForm());
  const [savingM, setSavingM] = useState(false);
  const [editTab, setEditTab] = useState<"info" | "social">("info");

  const [showInvite, setShowInvite] = useState(false);
  const [invite, setInvite] = useState({ name: "", email: "", password: "", role: "COLABORADOR" });
  const [showPwd, setShowPwd] = useState(false);
  const [savingInvite, setSavingInvite] = useState(false);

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
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formM),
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
    setEditTab("info");
    setFormM({
      name: m.name, role: m.role, active: m.active, bio: m.bio ?? "",
      youtube: m.youtube ?? "", tiktok: m.tiktok ?? "", instagram: m.instagram ?? "",
      kwai: m.kwai ?? "", twitter: m.twitter ?? "", twitch: m.twitch ?? "", facebook: m.facebook ?? "",
    });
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
              <SelectTrigger className="w-40 h-9"><Shield className="w-3.5 h-3.5 text-muted-foreground" /><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos os papéis</SelectItem>
                <SelectItem value="ADMIN_PRINCIPAL">Admin Principal</SelectItem>
                <SelectItem value="ADMIN">Admin</SelectItem>
                <SelectItem value="COLABORADOR">Colaborador</SelectItem>
                <SelectItem value="VISUALIZADOR">Visualizador</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="TODOS">Todos</SelectItem>
                <SelectItem value="ATIVO">Ativos</SelectItem>
                <SelectItem value="INATIVO">Inativos</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex border border-border rounded-lg overflow-hidden">
              <button onClick={() => setView("grid")} className={cn("px-2.5 py-2 transition-colors", view === "grid" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}><LayoutGrid className="w-4 h-4" /></button>
              <button onClick={() => setView("list")} className={cn("px-2.5 py-2 transition-colors", view === "list" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground")}><List className="w-4 h-4" /></button>
            </div>
            {isAdmin && <Button onClick={() => setShowInvite(true)} size="sm"><UserPlus className="w-4 h-4" /> Adicionar</Button>}
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-2">{filtered.length} de {membros.length} membros</p>
      </div>

      {/* Grid */}
      {view === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map(m => {
            const online = isOnline(m.ultimoAcesso);
            const rm = ROLE_META[m.role] ?? ROLE_META.VISUALIZADOR;
            const socialCount = countSociais(m);
            return (
              <div key={m.id} onClick={() => setProfileM(m)}
                className={cn("glass-card p-5 cursor-pointer transition-all hover:border-primary/40 hover:shadow-lg group relative", !m.active && "opacity-60")}>
                {isAdmin && m.id !== currentUserId && (
                  <div className="absolute top-3 right-3 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={e => { e.stopPropagation(); openEdit(m); }} className="w-7 h-7 rounded-lg bg-surface-3 hover:bg-primary/20 flex items-center justify-center transition-colors"><Pencil className="w-3 h-3" /></button>
                    {currentUserRole === "ADMIN_PRINCIPAL" && (
                      <button onClick={e => { e.stopPropagation(); setDeletingId(m.id); }} className="w-7 h-7 rounded-lg bg-surface-3 hover:bg-danger/10 flex items-center justify-center transition-colors"><Trash2 className="w-3 h-3 text-danger" /></button>
                    )}
                  </div>
                )}
                <div className="flex flex-col items-center text-center mb-4">
                  <div className="relative mb-3">
                    <div className={cn("w-16 h-16 rounded-full flex items-center justify-center text-xl font-bold", rm.bg, rm.color)}>{getInitials(m.name)}</div>
                    <span className={cn("absolute bottom-0.5 right-0.5 w-3.5 h-3.5 rounded-full border-2 border-surface-1", online ? "bg-success" : "bg-surface-3")} />
                  </div>
                  <h3 className="font-semibold text-foreground leading-tight">{m.name}</h3>
                  {m.id === currentUserId && <span className="text-[10px] text-primary font-medium">você</span>}
                  <p className="text-xs text-muted-foreground truncate max-w-full mt-0.5">{m.email}</p>
                </div>
                <div className="flex justify-center mb-3">
                  <Badge variant={rm.badge as any} className="text-xs">{rm.label}</Badge>
                </div>
                {/* Social icons preview */}
                {socialCount > 0 && (
                  <div className="flex justify-center gap-1.5 mb-3 flex-wrap">
                    {SOCIAIS.filter(s => !!m[s.key]).slice(0, 5).map(s => (
                      <a key={s.key} href={m[s.key]!} target="_blank" rel="noopener noreferrer"
                        onClick={e => e.stopPropagation()}
                        className="w-6 h-6 rounded-full flex items-center justify-center transition-opacity hover:opacity-80"
                        style={{ backgroundColor: s.color + "22", color: s.color }}
                        title={s.label}>
                        <SocialIcon platform={s.key} size={12} />
                      </a>
                    ))}
                    {socialCount > 5 && <span className="text-[10px] text-muted-foreground self-center">+{socialCount - 5}</span>}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  {[{ icon: CheckSquare, val: m.totalTarefas, label: "tarefas" }, { icon: Briefcase, val: m.totalProjetos, label: "projetos" }].map(s => (
                    <div key={s.label} className="bg-surface-2 rounded-lg p-2 text-center">
                      <s.icon className="w-3.5 h-3.5 text-muted-foreground mx-auto mb-1" />
                      <p className="text-sm font-bold text-foreground">{s.val}</p>
                      <p className="text-[10px] text-muted-foreground">{s.label}</p>
                    </div>
                  ))}
                </div>
                <div className="flex items-center justify-center gap-1 mt-3">
                  <Clock className="w-3 h-3 text-muted-foreground" />
                  <span className={cn("text-[10px]", online ? "text-success font-medium" : "text-muted-foreground")}>{online ? "Online agora" : timeAgo(m.ultimoAcesso)}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List */}
      {view === "list" && (
        <div className="glass-card divide-y divide-border">
          {filtered.map(m => {
            const online = isOnline(m.ultimoAcesso);
            const rm = ROLE_META[m.role] ?? ROLE_META.VISUALIZADOR;
            return (
              <div key={m.id} onClick={() => setProfileM(m)}
                className={cn("flex items-center gap-4 px-5 py-3.5 hover:bg-surface-2/50 cursor-pointer transition-colors group", !m.active && "opacity-60")}>
                <div className="relative shrink-0">
                  <div className={cn("w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold", rm.bg, rm.color)}>{getInitials(m.name)}</div>
                  <span className={cn("absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-surface-1", online ? "bg-success" : "bg-surface-3")} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-sm text-foreground">{m.name}</span>
                    {m.id === currentUserId && <span className="text-[10px] text-primary font-semibold">você</span>}
                    {!m.active && <Badge variant="secondary" className="text-[10px]">inativo</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                </div>
                {/* Social pills */}
                <div className="hidden lg:flex items-center gap-1">
                  {SOCIAIS.filter(s => !!m[s.key]).slice(0, 4).map(s => (
                    <a key={s.key} href={m[s.key]!} target="_blank" rel="noopener noreferrer"
                      onClick={e => e.stopPropagation()}
                      className="w-6 h-6 rounded-full flex items-center justify-center hover:opacity-80 transition-opacity"
                      style={{ backgroundColor: s.color + "22", color: s.color }} title={s.label}>
                      <SocialIcon platform={s.key} size={11} />
                    </a>
                  ))}
                </div>
                <div className="hidden md:flex items-center gap-5 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><CheckSquare className="w-3 h-3" />{m.totalTarefas}</span>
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
        <DialogContent className="max-w-lg">
          {profileM && (() => {
            const rm = ROLE_META[profileM.role] ?? ROLE_META.VISUALIZADOR;
            const online = isOnline(profileM.ultimoAcesso);
            const sociais = SOCIAIS.filter(s => !!profileM[s.key]);
            return (
              <>
                <DialogHeader>
                  <DialogTitle>Perfil do Membro</DialogTitle>
                  <DialogDescription>Informações e redes sociais de {profileM.name}</DialogDescription>
                </DialogHeader>
                <div className="p-6 pt-2 space-y-5">
                  {/* Header */}
                  <div className="flex items-start gap-4">
                    <div className="relative">
                      <div className={cn("w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-bold", rm.bg, rm.color)}>{getInitials(profileM.name)}</div>
                      <span className={cn("absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 border-surface-1", online ? "bg-success" : "bg-surface-3")} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-bold text-foreground">{profileM.name}</h3>
                      <p className="text-sm text-muted-foreground">{profileM.email}</p>
                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <Badge variant={rm.badge as any}>{rm.label}</Badge>
                        {!profileM.active && <Badge variant="secondary">inativo</Badge>}
                        {profileM.id === currentUserId && <Badge variant="default">você</Badge>}
                      </div>
                    </div>
                  </div>

                  {/* Bio */}
                  {profileM.bio && (
                    <p className="text-sm text-muted-foreground bg-surface-2 rounded-xl px-4 py-3 italic">"{profileM.bio}"</p>
                  )}

                  {/* Stats */}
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

                  {/* Redes Sociais */}
                  {sociais.length > 0 ? (
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Redes Sociais</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {sociais.map(s => (
                          <a key={s.key} href={profileM[s.key]!} target="_blank" rel="noopener noreferrer"
                            className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-border hover:border-primary/30 hover:bg-surface-2 transition-all group/link">
                            <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: s.color + "22", color: s.color }}>
                              <SocialIcon platform={s.key} size={14} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-foreground">{s.label}</p>
                              <p className="text-[10px] text-muted-foreground truncate">{profileM[s.key]}</p>
                            </div>
                            <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover/link:opacity-100 transition-opacity shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 py-3 px-4 bg-surface-2 rounded-xl">
                      <Link2 className="w-4 h-4 text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">Nenhuma rede social cadastrada</p>
                    </div>
                  )}

                  {/* Datas */}
                  <div className="space-y-1">
                    {[
                      { icon: Calendar, label: "Membro desde", value: formatDate(profileM.createdAt) },
                      { icon: Clock,    label: "Último acesso", value: online ? "Online agora" : timeAgo(profileM.ultimoAcesso), highlight: online },
                    ].map(r => (
                      <div key={r.label} className="flex items-center justify-between py-2 border-b border-border last:border-0">
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <r.icon className="w-3.5 h-3.5" /><span className="text-sm">{r.label}</span>
                        </div>
                        <span className={cn("text-sm font-medium", r.highlight ? "text-success" : "text-foreground")}>{r.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                {(isAdmin && profileM.id !== currentUserId) || profileM.id === currentUserId ? (
                  <DialogFooter className="px-6 pb-6 pt-0">
                    <Button variant="secondary" size="sm" onClick={() => { setProfileM(null); openEdit(profileM); }}>
                      <Pencil className="w-3.5 h-3.5" />{profileM.id === currentUserId ? "Editar meu perfil" : "Editar Membro"}
                    </Button>
                    {isAdmin && currentUserRole === "ADMIN_PRINCIPAL" && profileM.id !== currentUserId && (
                      <Button variant="ghost" size="sm" className="text-danger hover:bg-danger/10" onClick={() => { setProfileM(null); setDeletingId(profileM.id); }}>
                        <Trash2 className="w-3.5 h-3.5" /> Remover
                      </Button>
                    )}
                  </DialogFooter>
                ) : null}
              </>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* ─── EDIT MODAL ─── */}
      <Dialog open={!!editingM} onOpenChange={() => setEditingM(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Membro</DialogTitle>
            <DialogDescription>Atualize informações, papel e redes sociais</DialogDescription>
          </DialogHeader>
          <div className="px-6">
            {/* Sub-tabs */}
            <div className="flex border-b border-border mb-4">
              {[{ key: "info", label: "Informações" }, { key: "social", label: "Redes Sociais" }].map(t => (
                <button key={t.key} onClick={() => setEditTab(t.key as any)}
                  className={cn("px-4 py-2 text-sm font-medium border-b-2 transition-colors", editTab === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
                  {t.label}
                </button>
              ))}
            </div>

            {editTab === "info" && (
              <div className="space-y-3 pb-4">
                <div className="space-y-1.5"><Label>Nome</Label>
                  <Input value={formM.name} onChange={e => setFormM(p => ({ ...p, name: e.target.value }))} disabled={!isAdmin} />
                </div>
                <div className="space-y-1.5"><Label>Bio / Descrição</Label>
                  <Input value={formM.bio} onChange={e => setFormM(p => ({ ...p, bio: e.target.value }))} placeholder="Uma frase sobre você..." />
                </div>
                {isAdmin && (
                  <>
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
                  </>
                )}
              </div>
            )}

            {editTab === "social" && (
              <div className="space-y-3 pb-4">
                <p className="text-xs text-muted-foreground">Cole o link completo do perfil em cada rede.</p>
                {SOCIAIS.map(s => (
                  <div key={s.key} className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: s.color + "22", color: s.color }}>
                      <SocialIcon platform={s.key} size={14} />
                    </div>
                    <div className="flex-1">
                      <Input
                        value={formM[s.key]}
                        onChange={e => setFormM(p => ({ ...p, [s.key]: e.target.value }))}
                        placeholder={s.placeholder}
                        className="text-sm"
                      />
                    </div>
                    {formM[s.key] && (
                      <a href={formM[s.key]} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
          <DialogFooter className="px-6 pb-6">
            <Button variant="secondary" onClick={() => setEditingM(null)}>Cancelar</Button>
            <Button onClick={saveEdit} disabled={savingM}>{savingM ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── INVITE MODAL ─── */}
      <Dialog open={showInvite} onOpenChange={v => { setShowInvite(v); if (!v) setInvite({ name: "", email: "", password: "", role: "COLABORADOR" }); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Adicionar Membro</DialogTitle><DialogDescription>Crie uma conta para o novo membro</DialogDescription></DialogHeader>
          <div className="p-6 pt-4 space-y-4">
            <div className="space-y-1.5"><Label>Nome completo *</Label><Input placeholder="João Silva" value={invite.name} onChange={e => setInvite(p => ({ ...p, name: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>Email *</Label><Input type="email" placeholder="joao@email.com" value={invite.email} onChange={e => setInvite(p => ({ ...p, email: e.target.value }))} /></div>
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
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setShowInvite(false)}>Cancelar</Button>
            <Button onClick={saveInvite} disabled={savingInvite}><UserPlus className="w-4 h-4" />{savingInvite ? "Criando..." : "Criar Conta"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── DELETE ─── */}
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
