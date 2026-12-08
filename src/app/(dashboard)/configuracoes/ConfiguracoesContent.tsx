"use client";

import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Save, Settings, Palette, LayoutDashboard, Shield, Users, RefreshCw, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn, getInitials } from "@/lib/utils";

type Setting = { id: string; key: string; value: string; tipo: string; grupo?: string | null; label?: string | null };
type Modulo = { id: string; nome: string; label: string; ativo: boolean; ordem: number; caminho: string; icone?: string | null };
type Membro = { id: string; name: string; email: string; role: string; active: boolean; totalTarefas: number; ultimoAcesso?: string | null };

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
  ADMIN_PRINCIPAL: { label: "Admin Principal", color: "text-primary" },
  ADMIN: { label: "Admin", color: "text-warning" },
  COLABORADOR: { label: "Colaborador", color: "text-info" },
  VISUALIZADOR: { label: "Visualizador", color: "text-muted-foreground" },
};

export function ConfiguracoesContent({ data, userRole }: { data: { settings: Setting[]; modulos: Modulo[] }; userRole: string }) {
  const [settings, setSettings] = useState<Setting[]>(data.settings);
  const [modulos, setModulos] = useState<Modulo[]>(data.modulos);
  const [membros, setMembros] = useState<Membro[]>([]);
  const [loadingMembros, setLoadingMembros] = useState(false);
  const [aba, setAba] = useState("geral");
  const [saving, setSaving] = useState(false);
  const isAdmin = ["ADMIN_PRINCIPAL", "ADMIN"].includes(userRole);

  // Edit membro
  const [editingM, setEditingM] = useState<Membro | null>(null);
  const [formM, setFormM] = useState({ name: "", role: "COLABORADOR", active: true });
  const [savingM, setSavingM] = useState(false);

  async function loadMembros() {
    setLoadingMembros(true);
    try {
      const res = await fetch("/api/membros");
      if (!res.ok) throw new Error();
      setMembros(await res.json());
    } catch { toast.error("Erro ao carregar usuários"); }
    finally { setLoadingMembros(false); }
  }

  useEffect(() => { if (aba === "usuarios" && membros.length === 0) loadMembros(); }, [aba]);

  function updateSetting(key: string, value: string) {
    setSettings(prev => prev.map(s => s.key === key ? { ...s, value } : s));
  }

  async function saveSettings() {
    if (!isAdmin) { toast.error("Sem permissão"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/configuracoes", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ settings: settings.map(s => ({ key: s.key, value: s.value })) }) });
      if (!res.ok) throw new Error();
      toast.success("Configurações salvas!");
    } catch { toast.error("Erro ao salvar"); }
    finally { setSaving(false); }
  }

  async function toggleModulo(modulo: Modulo) {
    if (!isAdmin) { toast.error("Sem permissão"); return; }
    if (modulo.nome === "dashboard" || modulo.nome === "configuracoes") { toast.error("Este módulo não pode ser desativado"); return; }
    try {
      const res = await fetch("/api/configuracoes/modulos", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: modulo.id, ativo: !modulo.ativo }) });
      if (!res.ok) throw new Error();
      setModulos(prev => prev.map(m => m.id === modulo.id ? { ...m, ativo: !m.ativo } : m));
      toast.success(`Módulo ${modulo.ativo ? "desativado" : "ativado"}`);
    } catch { toast.error("Erro ao atualizar módulo"); }
  }

  async function updateModuloLabel(modulo: Modulo, newLabel: string) {
    if (!newLabel.trim()) return;
    try {
      const res = await fetch("/api/configuracoes/modulos", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: modulo.id, label: newLabel }) });
      if (!res.ok) throw new Error();
      setModulos(prev => prev.map(m => m.id === modulo.id ? { ...m, label: newLabel } : m));
    } catch { toast.error("Erro ao atualizar módulo"); }
  }

  async function saveMembro() {
    if (!editingM) return;
    setSavingM(true);
    try {
      const res = await fetch(`/api/membros/${editingM.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formM) });
      if (!res.ok) throw new Error((await res.json()).error);
      const updated = await res.json();
      setMembros(prev => prev.map(m => m.id === editingM.id ? { ...m, ...updated } : m));
      setEditingM(null);
      toast.success("Usuário atualizado");
    } catch (e: any) { toast.error(e.message || "Erro ao salvar"); }
    finally { setSavingM(false); }
  }

  const grupoSettings = settings.filter(s => s.grupo === aba);

  const tabs = [
    { key: "geral", label: "Geral", icon: Settings },
    { key: "aparencia", label: "Aparência", icon: Palette },
    { key: "financeiro", label: "Financeiro", icon: LayoutDashboard },
    { key: "sistema", label: "Sistema", icon: Shield },
    { key: "modulos", label: "Módulos", icon: LayoutDashboard },
    { key: "usuarios", label: "Usuários", icon: Users },
  ];

  return (
    <div className="p-6 space-y-5">
      {!isAdmin && (
        <div className="bg-warning/10 border border-warning/20 rounded-xl p-4 flex items-center gap-3">
          <Shield className="w-4 h-4 text-warning shrink-0" />
          <p className="text-sm text-warning">Você está visualizando as configurações em modo somente leitura.</p>
        </div>
      )}

      <div className="glass-card">
        <div className="flex border-b border-border overflow-x-auto no-scrollbar">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setAba(t.key)}
              className={cn("px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5",
                aba === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
              <t.icon className="w-3.5 h-3.5" />{t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Settings groups */}
          {["geral", "aparencia", "financeiro", "sistema"].includes(aba) && (
            <div className="space-y-5">
              {grupoSettings.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma configuração neste grupo.</p>
              ) : (
                grupoSettings.map(s => (
                  <div key={s.key} className="space-y-1.5">
                    <Label>{s.label ?? s.key}</Label>
                    {s.tipo === "boolean" ? (
                      <div className="flex items-center gap-3">
                        <button onClick={() => isAdmin && updateSetting(s.key, s.value === "true" ? "false" : "true")}
                          className={cn("relative inline-flex h-6 w-11 items-center rounded-full transition-colors", s.value === "true" ? "bg-primary" : "bg-surface-3", !isAdmin && "opacity-50 cursor-not-allowed")}>
                          <span className={cn("inline-block h-4 w-4 transform rounded-full bg-white transition-transform", s.value === "true" ? "translate-x-6" : "translate-x-1")} />
                        </button>
                        <span className="text-sm text-muted-foreground">{s.value === "true" ? "Ativado" : "Desativado"}</span>
                      </div>
                    ) : s.key.includes("color") ? (
                      <div className="flex items-center gap-3">
                        <input type="color" value={s.value || "#F97316"} onChange={e => isAdmin && updateSetting(s.key, e.target.value)} disabled={!isAdmin} className="h-9 w-16 rounded-lg border border-border bg-surface-2 cursor-pointer disabled:opacity-50" />
                        <Input value={s.value} onChange={e => isAdmin && updateSetting(s.key, e.target.value)} disabled={!isAdmin} className="max-w-xs" />
                      </div>
                    ) : (
                      <Input value={s.value} onChange={e => isAdmin && updateSetting(s.key, e.target.value)} disabled={!isAdmin} className="max-w-md" placeholder={`Valor de ${s.label ?? s.key}`} />
                    )}
                  </div>
                ))
              )}
              {isAdmin && grupoSettings.length > 0 && (
                <div className="pt-2">
                  <Button onClick={saveSettings} disabled={saving}><Save className="w-4 h-4" />{saving ? "Salvando..." : "Salvar Configurações"}</Button>
                </div>
              )}
            </div>
          )}

          {/* Módulos */}
          {aba === "modulos" && (
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Ative/desative módulos e renomeie rótulos do menu.</p>
              {modulos.map(m => (
                <div key={m.id} className="flex items-center gap-3 p-3 bg-surface-2 rounded-lg border border-border">
                  <button onClick={() => toggleModulo(m)}
                    className={cn("relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0", m.ativo ? "bg-primary" : "bg-surface-3", !isAdmin && "opacity-50 cursor-not-allowed")}>
                    <span className={cn("inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform", m.ativo ? "translate-x-4" : "translate-x-1")} />
                  </button>
                  <div className="flex-1 min-w-0 grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-xs text-muted-foreground">Nome interno</p>
                      <p className="text-sm text-foreground font-medium">{m.nome}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Rótulo no menu</p>
                      {isAdmin ? (
                        <Input value={m.label} onChange={e => setModulos(prev => prev.map(x => x.id === m.id ? { ...x, label: e.target.value } : x))} onBlur={e => updateModuloLabel(m, e.target.value)} className="h-7 text-xs" />
                      ) : (
                        <p className="text-sm text-foreground">{m.label}</p>
                      )}
                    </div>
                  </div>
                  <Badge variant={m.ativo ? "success" : "secondary"}>{m.ativo ? "Ativo" : "Inativo"}</Badge>
                </div>
              ))}
            </div>
          )}

          {/* Usuários */}
          {aba === "usuarios" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Usuários registrados no sistema. Apenas admins podem alterar papéis.</p>
                <Button variant="ghost" size="sm" onClick={loadMembros} disabled={loadingMembros}>
                  <RefreshCw className={cn("w-3.5 h-3.5", loadingMembros && "animate-spin")} /> Atualizar
                </Button>
              </div>
              {loadingMembros && membros.length === 0 ? (
                <div className="text-center py-8"><RefreshCw className="w-6 h-6 text-muted-foreground/30 mx-auto mb-2 animate-spin" /><p className="text-sm text-muted-foreground">Carregando usuários...</p></div>
              ) : (
                <div className="space-y-2">
                  {membros.map(m => (
                    <div key={m.id} className="flex items-center gap-3 p-3 bg-surface-2 border border-border rounded-xl">
                      <div className={cn("w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0", m.active ? "bg-primary/20 text-primary" : "bg-surface-3 text-muted-foreground")}>
                        {getInitials(m.name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-foreground">{m.name}</span>
                          {!m.active && <Badge variant="secondary" className="text-[10px]">inativo</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground truncate">{m.email}</p>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden sm:block text-xs text-muted-foreground">{m.totalTarefas} tarefas</div>
                        <div className="flex items-center gap-1">
                          <Shield className={cn("w-3.5 h-3.5", ROLE_LABELS[m.role]?.color ?? "text-muted-foreground")} />
                          <span className={cn("text-xs font-medium", ROLE_LABELS[m.role]?.color ?? "text-muted-foreground")}>{ROLE_LABELS[m.role]?.label ?? m.role}</span>
                        </div>
                        {isAdmin && (
                          <Button variant="ghost" size="icon-sm" onClick={() => { setEditingM(m); setFormM({ name: m.name, role: m.role, active: m.active }); }}>
                            <Pencil className="w-3.5 h-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                  {membros.length === 0 && !loadingMembros && (
                    <div className="text-center py-8"><Users className="w-10 h-10 text-muted-foreground/20 mx-auto mb-2" /><p className="text-sm text-muted-foreground">Nenhum usuário encontrado</p></div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Modal editar membro */}
      <Dialog open={!!editingM} onOpenChange={() => setEditingM(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Editar Usuário</DialogTitle><DialogDescription>Altere o papel e status do usuário</DialogDescription></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome</Label><Input value={formM.name} onChange={e => setFormM(p => ({ ...p, name: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>Papel</Label>
              <Select value={formM.role} onValueChange={v => setFormM(p => ({ ...p, role: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {userRole === "ADMIN_PRINCIPAL" && <SelectItem value="ADMIN_PRINCIPAL">Admin Principal</SelectItem>}
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="COLABORADOR">Colaborador</SelectItem>
                  <SelectItem value="VISUALIZADOR">Visualizador</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <input type="checkbox" id="active-cfg" checked={formM.active} onChange={e => setFormM(p => ({ ...p, active: e.target.checked }))} className="w-4 h-4 accent-primary" />
              <Label htmlFor="active-cfg" className="cursor-pointer">Conta ativa</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setEditingM(null)}>Cancelar</Button>
            <Button onClick={saveMembro} disabled={savingM}>{savingM ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
