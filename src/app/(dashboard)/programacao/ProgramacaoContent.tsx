"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Code2, Server, Bug, ExternalLink, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";

type Servico = { id: string; nome: string; descricao?: string | null; status: string; tecnologias: string[]; versao?: string | null; repositorio?: string | null; urlProducao?: string | null; bugs: any[] };
type Servidor = { id: string; nome: string; endereco?: string | null; sistemaOperacional?: string | null; finalidade?: string | null; status: string; linkGerenciamento?: string | null };

const STATUS_COLOR: Record<string, string> = {
  em_desenvolvimento: "text-warning",
  producao: "text-success",
  pausado: "text-muted-foreground",
  ativo: "text-success",
  inativo: "text-danger",
};

export function ProgramacaoContent({ data }: { data: { servicos: Servico[]; servidores: Servidor[] } }) {
  const [servicos, setServicos] = useState<Servico[]>(data.servicos);
  const [servidores, setServidores] = useState<Servidor[]>(data.servidores);
  const [aba, setAba] = useState("servicos");

  const [modalS, setModalS] = useState(false);
  const [formS, setFormS] = useState({ nome: "", descricao: "", status: "em_desenvolvimento", tecnologias: "", versao: "", repositorio: "", urlProducao: "" });
  const [savingS, setSavingS] = useState(false);

  const [modalSv, setModalSv] = useState(false);
  const [formSv, setFormSv] = useState({ nome: "", endereco: "", sistemaOperacional: "", finalidade: "", status: "ativo", linkGerenciamento: "" });
  const [savingSv, setSavingSv] = useState(false);

  async function saveServico() {
    if (!formS.nome) { toast.error("Informe o nome"); return; }
    setSavingS(true);
    try {
      const payload = { ...formS, tecnologias: formS.tecnologias ? formS.tecnologias.split(",").map(t => t.trim()) : [] };
      const res = await fetch("/api/servicos", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setServicos(prev => [{ ...created, bugs: [] }, ...prev]);
      toast.success("Serviço criado");
      setModalS(false);
    } catch { toast.error("Erro ao salvar"); }
    finally { setSavingS(false); }
  }

  async function saveServidor() {
    if (!formSv.nome) { toast.error("Informe o nome"); return; }
    setSavingSv(true);
    try {
      const res = await fetch("/api/servidores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formSv) });
      if (!res.ok) throw new Error();
      const created = await res.json();
      setServidores(prev => [...prev, created]);
      toast.success("Servidor cadastrado");
      setModalSv(false);
    } catch { toast.error("Erro ao salvar"); }
    finally { setSavingSv(false); }
  }

  return (
    <div className="p-6 space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[{ label: "Serviços", v: servicos.length, icon: Code2 }, { label: "Servidores", v: servidores.length, icon: Server }, { label: "Bugs Abertos", v: servicos.reduce((a, s) => a + s.bugs.filter((b: any) => b.status === "aberto").length, 0), icon: Bug }].map(s => (
          <div key={s.label} className="glass-card p-4">
            <s.icon className="w-5 h-5 text-primary mb-2" />
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-xl font-bold">{s.v}</p>
          </div>
        ))}
      </div>

      <div className="glass-card">
        <div className="flex border-b border-border">
          {[{ key: "servicos", label: "Serviços" }, { key: "servidores", label: "Servidores" }].map(t => (
            <button key={t.key} onClick={() => setAba(t.key)}
              className={cn("px-5 py-3 text-sm font-medium border-b-2 transition-colors", aba === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {t.label}
            </button>
          ))}
        </div>
        <div className="p-5">
          {aba === "servicos" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={() => { setFormS({ nome: "", descricao: "", status: "em_desenvolvimento", tecnologias: "", versao: "", repositorio: "", urlProducao: "" }); setModalS(true); }}><Plus className="w-4 h-4" /> Novo Serviço</Button></div>
              {servicos.length === 0 ? (
                <div className="text-center py-10"><Code2 className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum serviço cadastrado</p></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {servicos.map(s => (
                    <div key={s.id} className="bg-surface-2 border border-border rounded-xl p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="text-sm font-semibold text-foreground">{s.nome}</p>
                          {s.descricao && <p className="text-xs text-muted-foreground line-clamp-1">{s.descricao}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={cn("text-xs font-medium", STATUS_COLOR[s.status] ?? "text-muted-foreground")}>{s.status.replace(/_/g, " ")}</span>
                          {s.urlProducao && <a href={s.urlProducao} target="_blank" rel="noopener noreferrer"><ExternalLink className="w-3.5 h-3.5 text-muted-foreground" /></a>}
                        </div>
                      </div>
                      {s.tecnologias.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {s.tecnologias.map(t => <Badge key={t} variant="secondary" className="text-[10px]">{t}</Badge>)}
                        </div>
                      )}
                      <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        {s.versao && <span>v{s.versao}</span>}
                        <span className="text-danger">{s.bugs.filter((b: any) => b.status === "aberto").length} bugs</span>
                        {s.repositorio && <a href={s.repositorio} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Repo</a>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {aba === "servidores" && (
            <div className="space-y-3">
              <div className="flex justify-end"><Button size="sm" onClick={() => { setFormSv({ nome: "", endereco: "", sistemaOperacional: "", finalidade: "", status: "ativo", linkGerenciamento: "" }); setModalSv(true); }}><Plus className="w-4 h-4" /> Novo Servidor</Button></div>
              {servidores.length === 0 ? (
                <div className="text-center py-10"><Server className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum servidor cadastrado</p></div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {servidores.map(sv => (
                    <div key={sv.id} className="bg-surface-2 border border-border rounded-xl p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <p className="text-sm font-semibold text-foreground">{sv.nome}</p>
                        <span className={cn("text-xs font-medium", STATUS_COLOR[sv.status] ?? "text-muted-foreground")}>{sv.status}</span>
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
        </div>
      </div>

      <Dialog open={modalS} onOpenChange={setModalS}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Novo Serviço</DialogTitle><DialogDescription>Cadastrar projeto de software</DialogDescription></DialogHeader>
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

      <Dialog open={modalSv} onOpenChange={setModalSv}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Novo Servidor</DialogTitle></DialogHeader>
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
    </div>
  );
}
