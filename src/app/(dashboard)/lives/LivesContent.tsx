"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Video, Tv2, Lightbulb, Pencil, Trash2, ExternalLink } from "lucide-react";
import { cn, formatDateTime, statusLabel } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";

type Live = { id: string; titulo: string; plataforma: string; dataHora: string; status: string; visualizacoes?: number | null; receita?: number | null; link?: string | null };
type Video = { id: string; titulo: string; plataforma: string; tipo: string; status: string; link?: string | null };
type Ideia = { id: string; titulo: string; descricao?: string | null; categoria?: string | null };

const PLATAFORMAS = ["YouTube", "TikTok", "Kwai", "Twitch", "Instagram"];
const STATUS_LIVE_BADGE: Record<string, any> = { PLANEJADA: "info", AO_VIVO: "danger", CONCLUIDA: "success", CANCELADA: "secondary" };
const STATUS_VIDEO_BADGE: Record<string, any> = { IDEIA: "secondary", PLANEJADO: "info", GRAVANDO: "warning", EDITANDO: "warning", AGUARDANDO_PUBLICACAO: "default", PUBLICADO: "success", CANCELADO: "secondary" };

export function LivesContent({ data }: { data: { lives: Live[]; videos: Video[]; ideias: Ideia[] } }) {
  const [lives, setLives] = useState<Live[]>(data.lives);
  const [videos, setVideos] = useState<Video[]>(data.videos);
  const [ideias, setIdeias] = useState<Ideia[]>(data.ideias);
  const [aba, setAba] = useState("lives");

  const [modalL, setModalL] = useState(false);
  const [formL, setFormL] = useState({ titulo: "", plataforma: "YouTube", dataHora: "", status: "PLANEJADA", link: "" });
  const [savingL, setSavingL] = useState(false);

  const [modalV, setModalV] = useState(false);
  const [formV, setFormV] = useState({ titulo: "", plataforma: "YouTube", tipo: "VIDEO", status: "IDEIA", link: "" });
  const [savingV, setSavingV] = useState(false);

  const [modalI, setModalI] = useState(false);
  const [formI, setFormI] = useState({ titulo: "", descricao: "", categoria: "" });
  const [savingI, setSavingI] = useState(false);

  async function saveLive() {
    if (!formL.titulo || !formL.dataHora) { toast.error("Informe título e data"); return; }
    setSavingL(true);
    try {
      const res = await fetch("/api/lives", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formL, link: formL.link || null }) });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setLives(prev => [created, ...prev]);
      toast.success("Live agendada!");
      setModalL(false);
    } catch { toast.error("Erro ao salvar live"); }
    finally { setSavingL(false); }
  }

  async function saveVideo() {
    if (!formV.titulo) { toast.error("Informe o título"); return; }
    setSavingV(true);
    try {
      const res = await fetch("/api/videos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formV, link: formV.link || null }) });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setVideos(prev => [created, ...prev]);
      toast.success("Vídeo cadastrado!");
      setModalV(false);
    } catch { toast.error("Erro ao salvar vídeo"); }
    finally { setSavingV(false); }
  }

  async function saveIdeia() {
    if (!formI.titulo) { toast.error("Informe o título"); return; }
    setSavingI(true);
    try {
      const res = await fetch("/api/ideias", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...formI, descricao: formI.descricao || null, categoria: formI.categoria || null }) });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setIdeias(prev => [created, ...prev]);
      toast.success("Ideia registrada!");
      setModalI(false);
    } catch { toast.error("Erro ao salvar ideia"); }
    finally { setSavingI(false); }
  }

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[{ label: "Lives", v: lives.length, icon: Tv2 }, { label: "Vídeos", v: videos.length, icon: Video }, { label: "Ideias", v: ideias.length, icon: Lightbulb }].map(s => (
          <div key={s.label} className="glass-card p-4">
            <s.icon className="w-5 h-5 text-primary mb-2" />
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-xl font-bold">{s.v}</p>
          </div>
        ))}
      </div>

      <div className="glass-card">
        <div className="flex border-b border-border">
          {[{ key: "lives", label: "Lives" }, { key: "videos", label: "Vídeos" }, { key: "ideias", label: "Banco de Ideias" }].map(t => (
            <button key={t.key} onClick={() => setAba(t.key)}
              className={cn("px-5 py-3 text-sm font-medium border-b-2 transition-colors", aba === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-5">
          {aba === "lives" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={() => { setFormL({ titulo: "", plataforma: "YouTube", dataHora: "", status: "PLANEJADA", link: "" }); setModalL(true); }}><Plus className="w-4 h-4" /> Agendar Live</Button></div>
              {lives.length === 0 ? <div className="text-center py-10"><Tv2 className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhuma live cadastrada</p></div> : (
                <div className="space-y-2">
                  {lives.map(l => (
                    <div key={l.id} className="flex items-center gap-3 p-3 bg-surface-2 border border-border rounded-lg">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-medium text-foreground truncate">{l.titulo}</span>
                          <Badge variant="secondary">{l.plataforma}</Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{formatDateTime(l.dataHora)}</p>
                      </div>
                      <Badge variant={STATUS_LIVE_BADGE[l.status]}>{statusLabel(l.status)}</Badge>
                      {l.link && <a href={l.link} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4 text-muted-foreground" /></a>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {aba === "videos" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={() => { setFormV({ titulo: "", plataforma: "YouTube", tipo: "VIDEO", status: "IDEIA", link: "" }); setModalV(true); }}><Plus className="w-4 h-4" /> Novo Vídeo</Button></div>
              {videos.length === 0 ? <div className="text-center py-10"><Video className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum vídeo cadastrado</p></div> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {videos.map(v => (
                    <div key={v.id} className="bg-surface-2 border border-border rounded-lg p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-foreground truncate">{v.titulo}</span>
                        {v.link && <a href={v.link} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3.5 h-3.5 text-muted-foreground" /></a>}
                      </div>
                      <div className="flex gap-1.5 flex-wrap">
                        <Badge variant="secondary">{v.plataforma}</Badge>
                        <Badge variant="secondary">{v.tipo}</Badge>
                        <Badge variant={STATUS_VIDEO_BADGE[v.status]}>{statusLabel(v.status)}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          {aba === "ideias" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={() => { setFormI({ titulo: "", descricao: "", categoria: "" }); setModalI(true); }}><Plus className="w-4 h-4" /> Nova Ideia</Button></div>
              {ideias.length === 0 ? <div className="text-center py-10"><Lightbulb className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Banco de ideias vazio</p></div> : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ideias.map(i => (
                    <div key={i.id} className="bg-surface-2 border border-border rounded-lg p-3">
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <p className="text-sm font-medium text-foreground">{i.titulo}</p>
                        {i.categoria && <Badge variant="secondary">{i.categoria}</Badge>}
                      </div>
                      {i.descricao && <p className="text-xs text-muted-foreground line-clamp-2">{i.descricao}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <Dialog open={modalL} onOpenChange={setModalL}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Agendar Live</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formL.titulo} onChange={e => setFormL(p => ({ ...p, titulo: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Plataforma</Label>
                <Select value={formL.plataforma} onValueChange={v => setFormL(p => ({ ...p, plataforma: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PLATAFORMAS.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5"><Label>Data/Hora *</Label><Input type="datetime-local" value={formL.dataHora} onChange={e => setFormL(p => ({ ...p, dataHora: e.target.value }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>Link</Label><Input value={formL.link} onChange={e => setFormL(p => ({ ...p, link: e.target.value }))} placeholder="https://..." /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalL(false)}>Cancelar</Button>
            <Button onClick={saveLive} disabled={savingL}>{savingL ? "Salvando..." : "Agendar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={modalV} onOpenChange={setModalV}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Novo Vídeo</DialogTitle></DialogHeader>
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
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalV(false)}>Cancelar</Button>
            <Button onClick={saveVideo} disabled={savingV}>{savingV ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={modalI} onOpenChange={setModalI}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Nova Ideia</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Título *</Label><Input value={formI.titulo} onChange={e => setFormI(p => ({ ...p, titulo: e.target.value }))} placeholder="Ideia de conteúdo..." /></div>
            <div className="space-y-1.5"><Label>Descrição</Label><Input value={formI.descricao} onChange={e => setFormI(p => ({ ...p, descricao: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>Categoria</Label><Input value={formI.categoria} onChange={e => setFormI(p => ({ ...p, categoria: e.target.value }))} placeholder="GTA, FC, React..." /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalI(false)}>Cancelar</Button>
            <Button onClick={saveIdeia} disabled={savingI}>{savingI ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
