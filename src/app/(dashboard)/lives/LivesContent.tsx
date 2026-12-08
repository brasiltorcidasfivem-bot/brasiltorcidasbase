"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Video, Tv2, Lightbulb, Pencil, Trash2, ExternalLink, BarChart3, Eye, DollarSign } from "lucide-react";
import { cn, formatDateTime, statusLabel } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";

type Live = { id: string; titulo: string; plataforma: string; dataHora: string; status: string; visualizacoes?: number | null; receita?: number | null; link?: string | null };
type VideoItem = { id: string; titulo: string; plataforma: string; tipo: string; status: string; link?: string | null };
type Ideia = { id: string; titulo: string; descricao?: string | null; categoria?: string | null };

const PLATAFORMAS = ["YouTube", "TikTok", "Kwai", "Twitch", "Instagram"];
const STATUS_LIVE_BADGE: Record<string, any> = { PLANEJADA: "info", AO_VIVO: "danger", CONCLUIDA: "success", CANCELADA: "secondary" };
const STATUS_VIDEO_BADGE: Record<string, any> = { IDEIA: "secondary", PLANEJADO: "info", GRAVANDO: "warning", EDITANDO: "warning", AGUARDANDO_PUBLICACAO: "default", PUBLICADO: "success", CANCELADO: "secondary" };

const PLT_COLORS: Record<string, string> = {
  YouTube: "bg-red-500/20 text-red-400", TikTok: "bg-pink-500/20 text-pink-400",
  Kwai: "bg-orange-500/20 text-orange-400", Twitch: "bg-purple-500/20 text-purple-400",
  Instagram: "bg-gradient-to-r from-purple-500/20 to-orange-500/20 text-pink-400",
};

export function LivesContent({ data }: { data: { lives: Live[]; videos: VideoItem[]; ideias: Ideia[] } }) {
  const [lives, setLives] = useState<Live[]>(data.lives);
  const [videos, setVideos] = useState<VideoItem[]>(data.videos);
  const [ideias, setIdeias] = useState<Ideia[]>(data.ideias);
  const [aba, setAba] = useState("lives");

  // Live modal
  const [modalL, setModalL] = useState(false);
  const [editingL, setEditingL] = useState<Live | null>(null);
  const [formL, setFormL] = useState({ titulo: "", plataforma: "YouTube", dataHora: "", status: "PLANEJADA", visualizacoes: "", receita: "", link: "" });
  const [savingL, setSavingL] = useState(false);
  const [deletingL, setDeletingL] = useState<string | null>(null);

  // Video modal
  const [modalV, setModalV] = useState(false);
  const [editingV, setEditingV] = useState<VideoItem | null>(null);
  const [formV, setFormV] = useState({ titulo: "", plataforma: "YouTube", tipo: "VIDEO", status: "IDEIA", link: "" });
  const [savingV, setSavingV] = useState(false);
  const [deletingV, setDeletingV] = useState<string | null>(null);

  // Ideia modal
  const [modalI, setModalI] = useState(false);
  const [editingI, setEditingI] = useState<Ideia | null>(null);
  const [formI, setFormI] = useState({ titulo: "", descricao: "", categoria: "" });
  const [savingI, setSavingI] = useState(false);
  const [deletingI, setDeletingI] = useState<string | null>(null);

  function openNewLive() { setEditingL(null); setFormL({ titulo: "", plataforma: "YouTube", dataHora: "", status: "PLANEJADA", visualizacoes: "", receita: "", link: "" }); setModalL(true); }
  function openEditLive(l: Live) {
    setEditingL(l);
    const dt = l.dataHora ? new Date(l.dataHora) : new Date();
    const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setFormL({ titulo: l.titulo, plataforma: l.plataforma, dataHora: local, status: l.status, visualizacoes: l.visualizacoes?.toString() ?? "", receita: l.receita?.toString() ?? "", link: l.link ?? "" });
    setModalL(true);
  }

  async function saveLive() {
    if (!formL.titulo || !formL.dataHora) { toast.error("Informe título e data"); return; }
    setSavingL(true);
    try {
      const payload = { ...formL, link: formL.link || null, visualizacoes: formL.visualizacoes ? parseInt(formL.visualizacoes) : null, receita: formL.receita ? parseFloat(formL.receita) : null };
      let res: Response;
      if (editingL) {
        res = await fetch(`/api/lives/${editingL.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      } else {
        res = await fetch("/api/lives", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      }
      if (!res.ok) throw new Error();
      const saved = await res.json();
      if (editingL) {
        setLives(prev => prev.map(l => l.id === editingL.id ? saved : l));
      } else {
        setLives(prev => [saved, ...prev]);
      }
      toast.success(editingL ? "Live atualizada!" : "Live agendada!");
      setModalL(false);
    } catch { toast.error("Erro ao salvar live"); }
    finally { setSavingL(false); }
  }

  async function deleteLive(id: string) {
    try {
      const res = await fetch(`/api/lives/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setLives(prev => prev.filter(l => l.id !== id));
      toast.success("Live removida");
    } catch { toast.error("Erro ao remover"); }
    finally { setDeletingL(null); }
  }

  function openNewVideo() { setEditingV(null); setFormV({ titulo: "", plataforma: "YouTube", tipo: "VIDEO", status: "IDEIA", link: "" }); setModalV(true); }
  function openEditVideo(v: VideoItem) { setEditingV(v); setFormV({ titulo: v.titulo, plataforma: v.plataforma, tipo: v.tipo, status: v.status, link: v.link ?? "" }); setModalV(true); }

  async function saveVideo() {
    if (!formV.titulo) { toast.error("Informe o título"); return; }
    setSavingV(true);
    try {
      let res: Response;
      if (editingV) {
        res = await fetch(`/api/videos/${editingV.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formV, link: formV.link || null }) });
      } else {
        res = await fetch("/api/videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formV, link: formV.link || null }) });
      }
      if (!res.ok) throw new Error();
      const saved = await res.json();
      if (editingV) {
        setVideos(prev => prev.map(v => v.id === editingV.id ? saved : v));
      } else {
        setVideos(prev => [saved, ...prev]);
      }
      toast.success(editingV ? "Vídeo atualizado!" : "Vídeo cadastrado!");
      setModalV(false);
    } catch { toast.error("Erro ao salvar vídeo"); }
    finally { setSavingV(false); }
  }

  async function deleteVideo(id: string) {
    try {
      const res = await fetch(`/api/videos/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setVideos(prev => prev.filter(v => v.id !== id));
      toast.success("Vídeo removido");
    } catch { toast.error("Erro ao remover"); }
    finally { setDeletingV(null); }
  }

  function openNewIdeia() { setEditingI(null); setFormI({ titulo: "", descricao: "", categoria: "" }); setModalI(true); }
  function openEditIdeia(i: Ideia) { setEditingI(i); setFormI({ titulo: i.titulo, descricao: i.descricao ?? "", categoria: i.categoria ?? "" }); setModalI(true); }

  async function saveIdeia() {
    if (!formI.titulo) { toast.error("Informe o título"); return; }
    setSavingI(true);
    try {
      let res: Response;
      if (editingI) {
        res = await fetch(`/api/ideias/${editingI.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formI, descricao: formI.descricao || null, categoria: formI.categoria || null }) });
      } else {
        res = await fetch("/api/ideias", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formI, descricao: formI.descricao || null, categoria: formI.categoria || null }) });
      }
      if (!res.ok) throw new Error();
      const saved = await res.json();
      if (editingI) {
        setIdeias(prev => prev.map(i => i.id === editingI.id ? saved : i));
      } else {
        setIdeias(prev => [saved, ...prev]);
      }
      toast.success(editingI ? "Ideia atualizada!" : "Ideia registrada!");
      setModalI(false);
    } catch { toast.error("Erro ao salvar ideia"); }
    finally { setSavingI(false); }
  }

  async function deleteIdeia(id: string) {
    try {
      const res = await fetch(`/api/ideias/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setIdeias(prev => prev.filter(i => i.id !== id));
      toast.success("Ideia removida");
    } catch { toast.error("Erro ao remover"); }
    finally { setDeletingI(null); }
  }

  // Stats computed values
  const totalViews = lives.reduce((s, l) => s + (l.visualizacoes ?? 0), 0);
  const totalReceita = lives.reduce((s, l) => s + (l.receita ?? 0), 0);
  const livesConcluidas = lives.filter(l => l.status === "CONCLUIDA").length;
  const videosPub = videos.filter(v => v.status === "PUBLICADO").length;

  const viewsPorPlataforma: Record<string, number> = {};
  for (const l of lives) { viewsPorPlataforma[l.plataforma] = (viewsPorPlataforma[l.plataforma] ?? 0) + (l.visualizacoes ?? 0); }
  const topPlatformas = Object.entries(viewsPorPlataforma).sort((a, b) => b[1] - a[1]);
  const maxViews = topPlatformas[0]?.[1] ?? 1;

  const TABS = [
    { key: "lives", label: "Lives", icon: Tv2 },
    { key: "videos", label: "Vídeos", icon: Video },
    { key: "ideias", label: "Banco de Ideias", icon: Lightbulb },
    { key: "stats", label: "Estatísticas", icon: BarChart3 },
  ];

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[{ label: "Lives", v: lives.length, icon: Tv2, c: "text-primary", bg: "bg-primary/10" },
          { label: "Vídeos Publicados", v: videosPub, icon: Video, c: "text-success", bg: "bg-success/10" },
          { label: "Total de Views", v: totalViews.toLocaleString("pt-BR"), icon: Eye, c: "text-info", bg: "bg-info/10" },
          { label: "Receita Total", v: `R$ ${totalReceita.toFixed(2)}`, icon: DollarSign, c: "text-warning", bg: "bg-warning/10" }].map(s => (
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

          {/* ─── LIVES ─── */}
          {aba === "lives" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={openNewLive}><Plus className="w-4 h-4" /> Agendar Live</Button></div>
              {lives.length === 0 ? (
                <div className="text-center py-10"><Tv2 className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhuma live cadastrada</p></div>
              ) : (
                <div className="space-y-2">
                  {lives.map(l => (
                    <div key={l.id} className="flex items-center gap-3 p-3 bg-surface-2 border border-border rounded-lg">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-sm font-medium text-foreground truncate">{l.titulo}</span>
                          <span className={cn("text-[11px] px-2 py-0.5 rounded-full font-medium", PLT_COLORS[l.plataforma] ?? "bg-secondary text-muted-foreground")}>{l.plataforma}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{formatDateTime(l.dataHora)}</span>
                          {l.visualizacoes != null && <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{l.visualizacoes.toLocaleString("pt-BR")}</span>}
                          {l.receita != null && l.receita > 0 && <span className="flex items-center gap-1 text-success"><DollarSign className="w-3 h-3" />R$ {l.receita.toFixed(2)}</span>}
                        </div>
                      </div>
                      <Badge variant={STATUS_LIVE_BADGE[l.status]}>{statusLabel(l.status)}</Badge>
                      {l.link && <a href={l.link} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4 text-muted-foreground" /></a>}
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon-sm" onClick={() => openEditLive(l)}><Pencil className="w-3.5 h-3.5" /></Button>
                        <Button variant="ghost" size="icon-sm" onClick={() => setDeletingL(l.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── VÍDEOS ─── */}
          {aba === "videos" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={openNewVideo}><Plus className="w-4 h-4" /> Novo Vídeo</Button></div>
              {videos.length === 0 ? (
                <div className="text-center py-10"><Video className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum vídeo cadastrado</p></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {videos.map(v => (
                    <div key={v.id} className="bg-surface-2 border border-border rounded-lg p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-sm font-medium text-foreground line-clamp-2">{v.titulo}</span>
                        <div className="flex gap-1 shrink-0">
                          {v.link && <a href={v.link} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3.5 h-3.5 text-muted-foreground" /></a>}
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditVideo(v)}><Pencil className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeletingV(v.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium", PLT_COLORS[v.plataforma] ?? "bg-secondary text-muted-foreground")}>{v.plataforma}</span>
                        <Badge variant="secondary" className="text-[10px]">{v.tipo}</Badge>
                        <Badge variant={STATUS_VIDEO_BADGE[v.status]}>{statusLabel(v.status)}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── IDEIAS ─── */}
          {aba === "ideias" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={openNewIdeia}><Plus className="w-4 h-4" /> Nova Ideia</Button></div>
              {ideias.length === 0 ? (
                <div className="text-center py-10"><Lightbulb className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Banco de ideias vazio</p></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ideias.map(i => (
                    <div key={i.id} className="bg-surface-2 border border-border rounded-lg p-3">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <p className="text-sm font-medium text-foreground">{i.titulo}</p>
                        <div className="flex gap-1 shrink-0">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditIdeia(i)}><Pencil className="w-3.5 h-3.5" /></Button>
                          <Button variant="ghost" size="icon-sm" onClick={() => setDeletingI(i.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                      {i.categoria && <Badge variant="secondary" className="text-[10px] mb-1">{i.categoria}</Badge>}
                      {i.descricao && <p className="text-xs text-muted-foreground line-clamp-2">{i.descricao}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── STATS ─── */}
          {aba === "stats" && (
            <div className="space-y-5">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: "Lives Realizadas", v: livesConcluidas },
                  { label: "Total de Lives", v: lives.length },
                  { label: "Total de Vídeos", v: videos.length },
                  { label: "Ideias no Banco", v: ideias.length },
                ].map(s => (
                  <div key={s.label} className="bg-surface-2 border border-border rounded-xl p-3 text-center">
                    <p className="text-2xl font-bold text-foreground">{s.v}</p>
                    <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
                  </div>
                ))}
              </div>

              {topPlatformas.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Views por Plataforma</h3>
                  <div className="space-y-2">
                    {topPlatformas.map(([plt, views]) => (
                      <div key={plt} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-foreground font-medium">{plt}</span>
                          <span className="text-muted-foreground">{views.toLocaleString("pt-BR")} views</span>
                        </div>
                        <div className="w-full h-2 bg-surface-3 rounded-full overflow-hidden">
                          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${(views / maxViews) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {lives.some(l => l.receita && l.receita > 0) && (
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-3">Top 5 Lives por Receita</h3>
                  <div className="space-y-2">
                    {lives.filter(l => l.receita && l.receita > 0).sort((a, b) => (b.receita ?? 0) - (a.receita ?? 0)).slice(0, 5).map(l => (
                      <div key={l.id} className="flex items-center justify-between p-2.5 bg-surface-2 border border-border rounded-lg">
                        <span className="text-sm text-foreground truncate max-w-[200px]">{l.titulo}</span>
                        <span className="text-sm font-semibold text-success">R$ {(l.receita ?? 0).toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {lives.length === 0 && videos.length === 0 && (
                <div className="text-center py-10"><BarChart3 className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" /><p className="text-sm text-muted-foreground">Cadastre lives e vídeos para ver as estatísticas</p></div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ─── MODAL LIVE ─── */}
      <Dialog open={modalL} onOpenChange={setModalL}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingL ? "Editar Live" : "Agendar Live"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formL.titulo} onChange={e => setFormL(p => ({ ...p, titulo: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Plataforma</Label>
                <Select value={formL.plataforma} onValueChange={v => setFormL(p => ({ ...p, plataforma: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PLATAFORMAS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Status</Label>
                <Select value={formL.status} onValueChange={v => setFormL(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PLANEJADA">Planejada</SelectItem>
                    <SelectItem value="AO_VIVO">Ao Vivo</SelectItem>
                    <SelectItem value="CONCLUIDA">Concluída</SelectItem>
                    <SelectItem value="CANCELADA">Cancelada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5"><Label>Data/Hora *</Label><Input type="datetime-local" value={formL.dataHora} onChange={e => setFormL(p => ({ ...p, dataHora: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Visualizações</Label><Input type="number" value={formL.visualizacoes} onChange={e => setFormL(p => ({ ...p, visualizacoes: e.target.value }))} placeholder="0" /></div>
              <div className="space-y-1.5"><Label>Receita (R$)</Label><Input type="number" step="0.01" value={formL.receita} onChange={e => setFormL(p => ({ ...p, receita: e.target.value }))} placeholder="0.00" /></div>
            </div>
            <div className="space-y-1.5"><Label>Link</Label><Input value={formL.link} onChange={e => setFormL(p => ({ ...p, link: e.target.value }))} placeholder="https://..." /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalL(false)}>Cancelar</Button>
            <Button onClick={saveLive} disabled={savingL}>{savingL ? "Salvando..." : editingL ? "Atualizar" : "Agendar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL VIDEO ─── */}
      <Dialog open={modalV} onOpenChange={setModalV}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingV ? "Editar Vídeo" : "Novo Vídeo"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formV.titulo} onChange={e => setFormV(p => ({ ...p, titulo: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Plataforma</Label>
                <Select value={formV.plataforma} onValueChange={v => setFormV(p => ({ ...p, plataforma: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PLATAFORMAS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Tipo</Label>
                <Select value={formV.tipo} onValueChange={v => setFormV(p => ({ ...p, tipo: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="VIDEO">Vídeo</SelectItem>
                    <SelectItem value="SHORT">Short</SelectItem>
                    <SelectItem value="CORTE">Corte</SelectItem>
                    <SelectItem value="REACT">React</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5"><Label>Status</Label>
              <Select value={formV.status} onValueChange={v => setFormV(p => ({ ...p, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="IDEIA">Ideia</SelectItem>
                  <SelectItem value="PLANEJADO">Planejado</SelectItem>
                  <SelectItem value="GRAVANDO">Gravando</SelectItem>
                  <SelectItem value="EDITANDO">Editando</SelectItem>
                  <SelectItem value="AGUARDANDO_PUBLICACAO">Aguardando</SelectItem>
                  <SelectItem value="PUBLICADO">Publicado</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Link</Label><Input value={formV.link} onChange={e => setFormV(p => ({ ...p, link: e.target.value }))} placeholder="https://..." /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalV(false)}>Cancelar</Button>
            <Button onClick={saveVideo} disabled={savingV}>{savingV ? "Salvando..." : editingV ? "Atualizar" : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL IDEIA ─── */}
      <Dialog open={modalI} onOpenChange={setModalI}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{editingI ? "Editar Ideia" : "Nova Ideia"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formI.titulo} onChange={e => setFormI(p => ({ ...p, titulo: e.target.value }))} placeholder="Ideia de conteúdo..." /></div>
            <div className="space-y-1.5"><Label>Descrição</Label><Input value={formI.descricao} onChange={e => setFormI(p => ({ ...p, descricao: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>Categoria</Label><Input value={formI.categoria} onChange={e => setFormI(p => ({ ...p, categoria: e.target.value }))} placeholder="GTA, FC, React..." /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalI(false)}>Cancelar</Button>
            <Button onClick={saveIdeia} disabled={savingI}>{savingI ? "Salvando..." : editingI ? "Atualizar" : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── CONFIRM DELETES ─── */}
      <AlertDialog open={!!deletingL} onOpenChange={() => setDeletingL(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remover live?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deletingL && deleteLive(deletingL)}>Remover</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!deletingV} onOpenChange={() => setDeletingV(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remover vídeo?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deletingV && deleteVideo(deletingV)}>Remover</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!deletingI} onOpenChange={() => setDeletingI(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Remover ideia?</AlertDialogTitle><AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={() => deletingI && deleteIdeia(deletingI)}>Remover</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
