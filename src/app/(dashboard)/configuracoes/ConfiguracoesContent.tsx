"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Save, Settings, Palette, LayoutDashboard, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type Setting = { id: string; key: string; value: string; tipo: string; grupo?: string | null; label?: string | null };
type Modulo = { id: string; nome: string; label: string; ativo: boolean; ordem: number; caminho: string; icone?: string | null };

const GRUPOS: Record<string, { label: string; icon: any }> = {
  geral: { label: "Geral", icon: Settings },
  aparencia: { label: "Aparência", icon: Palette },
  financeiro: { label: "Financeiro", icon: LayoutDashboard },
  sistema: { label: "Sistema", icon: Shield },
};

export function ConfiguracoesContent({ data, userRole }: { data: { settings: Setting[]; modulos: Modulo[] }; userRole: string }) {
  const [settings, setSettings] = useState<Setting[]>(data.settings);
  const [modulos, setModulos] = useState<Modulo[]>(data.modulos);
  const [aba, setAba] = useState("geral");
  const [saving, setSaving] = useState(false);
  const isAdmin = ["ADMIN_PRINCIPAL", "ADMIN"].includes(userRole);

  function updateSetting(key: string, value: string) {
    setSettings(prev => prev.map(s => s.key === key ? { ...s, value } : s));
  }

  async function saveSettings() {
    if (!isAdmin) { toast.error("Sem permissão para alterar configurações"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/configuracoes", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: settings.map(s => ({ key: s.key, value: s.value })) }),
      });
      if (!res.ok) throw new Error();
      toast.success("Configurações salvas com sucesso!");
    } catch { toast.error("Erro ao salvar configurações"); }
    finally { setSaving(false); }
  }

  async function toggleModulo(modulo: Modulo) {
    if (!isAdmin) { toast.error("Sem permissão"); return; }
    if (modulo.nome === "dashboard" || modulo.nome === "configuracoes") {
      toast.error("Este módulo não pode ser desativado");
      return;
    }
    try {
      const res = await fetch("/api/configuracoes/modulos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: modulo.id, ativo: !modulo.ativo }),
      });
      if (!res.ok) throw new Error();
      setModulos(prev => prev.map(m => m.id === modulo.id ? { ...m, ativo: !m.ativo } : m));
      toast.success(`Módulo ${modulo.ativo ? "desativado" : "ativado"}`);
    } catch { toast.error("Erro ao atualizar módulo"); }
  }

  async function updateModuloLabel(modulo: Modulo, newLabel: string) {
    if (!newLabel.trim()) return;
    try {
      const res = await fetch("/api/configuracoes/modulos", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: modulo.id, label: newLabel }),
      });
      if (!res.ok) throw new Error();
      setModulos(prev => prev.map(m => m.id === modulo.id ? { ...m, label: newLabel } : m));
    } catch { toast.error("Erro ao atualizar módulo"); }
  }

  const grupoSettings = settings.filter(s => s.grupo === aba);

  const tabs = [
    { key: "geral", label: "Geral" },
    { key: "aparencia", label: "Aparência" },
    { key: "financeiro", label: "Financeiro" },
    { key: "sistema", label: "Sistema" },
    { key: "modulos", label: "Módulos" },
    { key: "usuarios", label: "Usuários" },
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
              className={cn("px-5 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap", aba === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {/* Settings tabs */}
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
                        <button
                          onClick={() => isAdmin && updateSetting(s.key, s.value === "true" ? "false" : "true")}
                          className={cn(
                            "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                            s.value === "true" ? "bg-primary" : "bg-surface-3",
                            !isAdmin && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <span className={cn("inline-block h-4 w-4 transform rounded-full bg-white transition-transform", s.value === "true" ? "translate-x-6" : "translate-x-1")} />
                        </button>
                        <span className="text-sm text-muted-foreground">{s.value === "true" ? "Ativado" : "Desativado"}</span>
                      </div>
                    ) : s.key.includes("color") ? (
                      <div className="flex items-center gap-3">
                        <input
                          type="color"
                          value={s.value || "#F97316"}
                          onChange={e => isAdmin && updateSetting(s.key, e.target.value)}
                          disabled={!isAdmin}
                          className="h-9 w-16 rounded-lg border border-border bg-surface-2 cursor-pointer disabled:opacity-50"
                        />
                        <Input value={s.value} onChange={e => isAdmin && updateSetting(s.key, e.target.value)} disabled={!isAdmin} className="max-w-xs" />
                      </div>
                    ) : (
                      <Input
                        value={s.value}
                        onChange={e => isAdmin && updateSetting(s.key, e.target.value)}
                        disabled={!isAdmin}
                        className="max-w-md"
                        placeholder={`Valor de ${s.label ?? s.key}`}
                      />
                    )}
                  </div>
                ))
              )}

              {isAdmin && grupoSettings.length > 0 && (
                <div className="pt-2">
                  <Button onClick={saveSettings} disabled={saving}>
                    <Save className="w-4 h-4" />
                    {saving ? "Salvando..." : "Salvar Configurações"}
                  </Button>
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
                  <button
                    onClick={() => toggleModulo(m)}
                    className={cn(
                      "relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0",
                      m.ativo ? "bg-primary" : "bg-surface-3",
                      !isAdmin && "opacity-50 cursor-not-allowed"
                    )}
                  >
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
                        <Input
                          value={m.label}
                          onChange={e => setModulos(prev => prev.map(x => x.id === m.id ? { ...x, label: e.target.value } : x))}
                          onBlur={e => updateModuloLabel(m, e.target.value)}
                          className="h-7 text-xs"
                        />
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
            <div className="text-center py-8">
              <Shield className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-sm text-muted-foreground mb-1">Gerenciamento de usuários</p>
              <p className="text-xs text-muted-foreground">Disponível na ETAPA 3 — Trabalho, Família e Usuários</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
