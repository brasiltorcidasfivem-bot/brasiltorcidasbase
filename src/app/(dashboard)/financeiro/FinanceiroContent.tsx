"use client";

import { useState } from "react";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, TrendingUp, TrendingDown, Wallet, Clock, Search, Filter, X } from "lucide-react";
import { formatCurrency, formatDate, cn, statusLabel } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";

type Transacao = {
  id: string; descricao: string; valor: number; tipo: string; data: string;
  status: string; contaId: string; categoriaId?: string | null;
  observacoes?: string | null; categoria?: { id: string; nome: string; cor: string } | null;
  conta?: { id: string; nome: string } | null;
};

type Conta = { id: string; nome: string; tipo: string; banco?: string | null; saldo: number; cor: string };
type Categoria = { id: string; nome: string; tipo: string; cor: string };

const TIPO_BADGE: Record<string, { label: string; variant: any }> = {
  ENTRADA: { label: "Entrada", variant: "success" },
  SAIDA: { label: "Saída", variant: "danger" },
  TRANSFERENCIA: { label: "Transf.", variant: "info" },
};

const STATUS_BADGE: Record<string, { label: string; variant: any }> = {
  PAGO: { label: "Pago", variant: "success" },
  PENDENTE: { label: "Pendente", variant: "warning" },
  CANCELADO: { label: "Cancelado", variant: "secondary" },
  AGENDADO: { label: "Agendado", variant: "info" },
};

export function FinanceiroContent({ data }: {
  data: { contas: Conta[]; categorias: Categoria[]; transacoes: any[]; totalSaldo: number; entradas: number; saidas: number; pendentes: number };
}) {
  const [contas, setContas] = useState<Conta[]>(data.contas);
  const [categorias, setCategorias] = useState<Categoria[]>(data.categorias);
  const [transacoes, setTransacoes] = useState<Transacao[]>(data.transacoes);
  const [aba, setAba] = useState<"transacoes" | "contas" | "categorias">("transacoes");
  const [search, setSearch] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("TODOS");

  // Modal de transação
  const [modalT, setModalT] = useState(false);
  const [editingT, setEditingT] = useState<Transacao | null>(null);
  const [formT, setFormT] = useState({ descricao: "", valor: "", tipo: "SAIDA", data: new Date().toISOString().slice(0, 10), status: "PAGO", contaId: "", categoriaId: "", observacoes: "" });
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [savingT, setSavingT] = useState(false);

  // Modal de conta
  const [modalC, setModalC] = useState(false);
  const [editingC, setEditingC] = useState<Conta | null>(null);
  const [formC, setFormC] = useState({ nome: "", tipo: "corrente", banco: "", saldo: "0", cor: "#F97316" });
  const [savingC, setSavingC] = useState(false);

  // Modal de categoria
  const [modalCat, setModalCat] = useState(false);
  const [editingCat, setEditingCat] = useState<Categoria | null>(null);
  const [formCat, setFormCat] = useState({ nome: "", tipo: "SAIDA", cor: "#F97316" });
  const [savingCat, setSavingCat] = useState(false);

  const totalSaldo = contas.reduce((a, c) => a + Number(c.saldo), 0);
  const entradas = transacoes.filter(t => t.tipo === "ENTRADA").reduce((a, t) => a + Number(t.valor), 0);
  const saidas = transacoes.filter(t => t.tipo === "SAIDA").reduce((a, t) => a + Number(t.valor), 0);
  const pendentes = transacoes.filter(t => t.status === "PENDENTE").reduce((a, t) => a + Number(t.valor), 0);

  // Filtered list
  const filtered = transacoes.filter(t => {
    const matchSearch = !search || t.descricao.toLowerCase().includes(search.toLowerCase()) || t.categoria?.nome?.toLowerCase().includes(search.toLowerCase());
    const matchTipo = filtroTipo === "TODOS" || t.tipo === filtroTipo;
    return matchSearch && matchTipo;
  });

  // ─── Transações ─────────────────────────────────
  function openAddTransacao() {
    setEditingT(null);
    setFormT({ descricao: "", valor: "", tipo: "SAIDA", data: new Date().toISOString().slice(0, 10), status: "PAGO", contaId: contas[0]?.id ?? "", categoriaId: "", observacoes: "" });
    setModalT(true);
  }
  function openEditTransacao(t: Transacao) {
    setEditingT(t);
    setFormT({ descricao: t.descricao, valor: String(t.valor), tipo: t.tipo, data: new Date(t.data).toISOString().slice(0, 10), status: t.status, contaId: t.contaId, categoriaId: t.categoriaId ?? "", observacoes: t.observacoes ?? "" });
    setModalT(true);
  }
  async function saveTransacao() {
    if (!formT.descricao || !formT.valor || !formT.contaId) { toast.error("Preencha os campos obrigatórios"); return; }
    setSavingT(true);
    try {
      const payload = { ...formT, valor: parseFloat(formT.valor), categoriaId: formT.categoriaId || null };
      if (editingT) {
        const res = await fetch(`/api/financeiro/transacoes/${editingT.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setTransacoes(prev => prev.map(t => t.id === editingT.id ? updated : t));
        toast.success("Transação atualizada");
      } else {
        const res = await fetch("/api/financeiro/transacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setTransacoes(prev => [created, ...prev]);
        // Atualiza saldo local da conta
        if (formT.status === "PAGO") {
          const delta = formT.tipo === "ENTRADA" ? parseFloat(formT.valor) : -parseFloat(formT.valor);
          setContas(prev => prev.map(c => c.id === formT.contaId ? { ...c, saldo: Number(c.saldo) + delta } : c));
        }
        toast.success("Transação criada");
      }
      setModalT(false);
    } catch { toast.error("Erro ao salvar transação"); }
    finally { setSavingT(false); }
  }
  async function deleteTransacao(id: string) {
    try {
      const res = await fetch(`/api/financeiro/transacoes/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setTransacoes(prev => prev.filter(t => t.id !== id));
      toast.success("Transação excluída");
    } catch { toast.error("Erro ao excluir"); }
    finally { setDeletingId(null); }
  }

  // ─── Contas ─────────────────────────────────────
  function openAddConta() {
    setEditingC(null);
    setFormC({ nome: "", tipo: "corrente", banco: "", saldo: "0", cor: "#F97316" });
    setModalC(true);
  }
  function openEditConta(c: Conta) {
    setEditingC(c);
    setFormC({ nome: c.nome, tipo: c.tipo, banco: c.banco ?? "", saldo: String(c.saldo), cor: c.cor });
    setModalC(true);
  }
  async function saveConta() {
    if (!formC.nome) { toast.error("Informe o nome da conta"); return; }
    setSavingC(true);
    try {
      const payload = { ...formC, saldo: parseFloat(formC.saldo || "0") };
      if (editingC) {
        const res = await fetch(`/api/financeiro/contas/${editingC.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setContas(prev => prev.map(c => c.id === editingC.id ? updated : c));
        toast.success("Conta atualizada");
      } else {
        const res = await fetch("/api/financeiro/contas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setContas(prev => [...prev, created]);
        toast.success("Conta criada");
      }
      setModalC(false);
    } catch { toast.error("Erro ao salvar conta"); }
    finally { setSavingC(false); }
  }

  // ─── Categorias ─────────────────────────────────
  function openAddCat() {
    setEditingCat(null);
    setFormCat({ nome: "", tipo: "SAIDA", cor: "#F97316" });
    setModalCat(true);
  }
  function openEditCat(c: Categoria) {
    setEditingCat(c);
    setFormCat({ nome: c.nome, tipo: c.tipo, cor: c.cor });
    setModalCat(true);
  }
  async function saveCat() {
    if (!formCat.nome) { toast.error("Informe o nome da categoria"); return; }
    setSavingCat(true);
    try {
      if (editingCat) {
        const res = await fetch(`/api/financeiro/categorias/${editingCat.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formCat) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setCategorias(prev => prev.map(c => c.id === editingCat.id ? updated : c));
        toast.success("Categoria atualizada");
      } else {
        const res = await fetch("/api/financeiro/categorias", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formCat) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setCategorias(prev => [...prev, created]);
        toast.success("Categoria criada");
      }
      setModalCat(false);
    } catch { toast.error("Erro ao salvar categoria"); }
    finally { setSavingCat(false); }
  }

  // Pie chart data
  const pieData = categorias
    .filter(c => c.tipo === "SAIDA")
    .map(c => ({
      name: c.nome,
      value: transacoes.filter(t => t.categoriaId === c.id && t.tipo === "SAIDA").reduce((a, t) => a + Number(t.valor), 0),
      color: c.cor,
    }))
    .filter(d => d.value > 0);

  return (
    <div className="p-6 space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Saldo Total", value: formatCurrency(totalSaldo), icon: Wallet, color: "text-primary", bg: "bg-primary/10" },
          { label: "Entradas", value: formatCurrency(entradas), icon: TrendingUp, color: "text-success", bg: "bg-success/10" },
          { label: "Saídas", value: formatCurrency(saidas), icon: TrendingDown, color: "text-danger", bg: "bg-danger/10" },
          { label: "Pendente", value: formatCurrency(pendentes), icon: Clock, color: "text-warning", bg: "bg-warning/10" },
        ].map(s => (
          <div key={s.label} className="glass-card p-4">
            <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center mb-3", s.bg)}>
              <s.icon className={cn("w-4 h-4", s.color)} />
            </div>
            <p className="text-xs text-muted-foreground">{s.label}</p>
            <p className="text-lg font-bold text-foreground">{s.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="glass-card">
        <div className="flex border-b border-border">
          {[
            { key: "transacoes", label: "Transações" },
            { key: "contas", label: "Contas" },
            { key: "categorias", label: "Categorias" },
          ].map(t => (
            <button
              key={t.key}
              onClick={() => setAba(t.key as any)}
              className={cn("px-5 py-3 text-sm font-medium border-b-2 transition-colors", aba === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {/* ─── TRANSAÇÕES ─── */}
          {aba === "transacoes" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 justify-between">
                <div className="flex gap-2 flex-1">
                  <div className="relative flex-1 max-w-xs">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Buscar transações..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                  <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                    <SelectTrigger className="w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODOS">Todos</SelectItem>
                      <SelectItem value="ENTRADA">Entradas</SelectItem>
                      <SelectItem value="SAIDA">Saídas</SelectItem>
                      <SelectItem value="TRANSFERENCIA">Transf.</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={openAddTransacao} size="sm">
                  <Plus className="w-4 h-4" /> Nova Transação
                </Button>
              </div>

              {filtered.length === 0 ? (
                <div className="text-center py-12">
                  <TrendingUp className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhuma transação encontrada</p>
                  <Button onClick={openAddTransacao} size="sm" className="mt-3"><Plus className="w-3.5 h-3.5" /> Adicionar</Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Descrição</th>
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Categoria</th>
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Conta</th>
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Data</th>
                        <th className="text-left py-2 px-3 text-xs font-medium text-muted-foreground">Status</th>
                        <th className="text-right py-2 px-3 text-xs font-medium text-muted-foreground">Valor</th>
                        <th className="py-2 px-3"></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtered.map(t => (
                        <tr key={t.id} className="border-b border-border/50 hover:bg-surface-2/50 transition-colors">
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2">
                              <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", t.tipo === "ENTRADA" ? "bg-success" : t.tipo === "SAIDA" ? "bg-danger" : "bg-info")} />
                              <span className="text-foreground font-medium truncate max-w-[180px]">{t.descricao}</span>
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-muted-foreground text-xs">{t.categoria?.nome ?? "—"}</td>
                          <td className="py-2.5 px-3 text-muted-foreground text-xs">{t.conta?.nome ?? "—"}</td>
                          <td className="py-2.5 px-3 text-muted-foreground text-xs">{formatDate(t.data)}</td>
                          <td className="py-2.5 px-3">
                            <Badge variant={STATUS_BADGE[t.status]?.variant ?? "secondary"}>
                              {STATUS_BADGE[t.status]?.label ?? t.status}
                            </Badge>
                          </td>
                          <td className={cn("py-2.5 px-3 text-right font-semibold text-sm", t.tipo === "ENTRADA" ? "text-success" : "text-danger")}>
                            {t.tipo === "ENTRADA" ? "+" : "-"}{formatCurrency(Number(t.valor))}
                          </td>
                          <td className="py-2.5 px-3">
                            <div className="flex items-center justify-end gap-1">
                              <Button variant="ghost" size="icon-sm" onClick={() => openEditTransacao(t)}><Pencil className="w-3.5 h-3.5" /></Button>
                              <Button variant="ghost" size="icon-sm" onClick={() => setDeletingId(t.id)} className="text-danger hover:text-danger hover:bg-danger/10"><Trash2 className="w-3.5 h-3.5" /></Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ─── CONTAS ─── */}
          {aba === "contas" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button onClick={openAddConta} size="sm"><Plus className="w-4 h-4" /> Nova Conta</Button>
              </div>
              {contas.length === 0 ? (
                <div className="text-center py-12">
                  <Wallet className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhuma conta cadastrada</p>
                  <Button onClick={openAddConta} size="sm" className="mt-3"><Plus className="w-3.5 h-3.5" /> Adicionar</Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {contas.map(c => (
                    <div key={c.id} className="bg-surface-2 border border-border rounded-xl p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.cor }} />
                          <span className="text-sm font-semibold text-foreground">{c.nome}</span>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon-sm" onClick={() => openEditConta(c)}><Pencil className="w-3 h-3" /></Button>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground capitalize">{c.tipo}{c.banco ? ` — ${c.banco}` : ""}</p>
                      <p className={cn("text-xl font-bold mt-2", Number(c.saldo) >= 0 ? "text-success" : "text-danger")}>{formatCurrency(Number(c.saldo))}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ─── CATEGORIAS ─── */}
          {aba === "categorias" && (
            <div className="space-y-4">
              <div className="flex justify-end">
                <Button onClick={openAddCat} size="sm"><Plus className="w-4 h-4" /> Nova Categoria</Button>
              </div>
              {categorias.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-sm text-muted-foreground">Nenhuma categoria cadastrada</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {categorias.map(c => (
                    <div key={c.id} className="bg-surface-2 border border-border rounded-lg p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.cor }} />
                        <span className="text-xs text-foreground truncate">{c.nome}</span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Badge variant={c.tipo === "ENTRADA" ? "success" : "danger"} className="text-[10px]">{c.tipo === "ENTRADA" ? "E" : "S"}</Badge>
                        <Button variant="ghost" size="icon-sm" onClick={() => openEditCat(c)}><Pencil className="w-3 h-3" /></Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Pie chart */}
      {aba === "transacoes" && pieData.length > 0 && (
        <div className="glass-card p-5">
          <h3 className="text-sm font-semibold mb-4">Gastos por Categoria</h3>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={11}>
                {pieData.map((entry, index) => <Cell key={index} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(value: number) => formatCurrency(value)} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* ─── MODAL TRANSAÇÃO ─── */}
      <Dialog open={modalT} onOpenChange={setModalT}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingT ? "Editar Transação" : "Nova Transação"}</DialogTitle>
            <DialogDescription>Preencha os dados da transação</DialogDescription>
          </DialogHeader>
          <div className="p-6 pt-4 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Descrição *</Label>
                <Input placeholder="Ex: Aluguel, Salário..." value={formT.descricao} onChange={e => setFormT(p => ({ ...p, descricao: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Valor *</Label>
                <Input type="number" step="0.01" placeholder="0,00" value={formT.valor} onChange={e => setFormT(p => ({ ...p, valor: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Tipo *</Label>
                <Select value={formT.tipo} onValueChange={v => setFormT(p => ({ ...p, tipo: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ENTRADA">Entrada</SelectItem>
                    <SelectItem value="SAIDA">Saída</SelectItem>
                    <SelectItem value="TRANSFERENCIA">Transferência</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Data *</Label>
                <Input type="date" value={formT.data} onChange={e => setFormT(p => ({ ...p, data: e.target.value }))} />
              </div>
              <div className="space-y-1.5">
                <Label>Status</Label>
                <Select value={formT.status} onValueChange={v => setFormT(p => ({ ...p, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PAGO">Pago</SelectItem>
                    <SelectItem value="PENDENTE">Pendente</SelectItem>
                    <SelectItem value="AGENDADO">Agendado</SelectItem>
                    <SelectItem value="CANCELADO">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Conta *</Label>
                <Select value={formT.contaId} onValueChange={v => setFormT(p => ({ ...p, contaId: v }))}>
                  <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                  <SelectContent>
                    {contas.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Categoria</Label>
                <Select value={formT.categoriaId || "none"} onValueChange={v => setFormT(p => ({ ...p, categoriaId: v === "none" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma</SelectItem>
                    {categorias.filter(c => c.tipo === formT.tipo || c.tipo === "TRANSFERENCIA").map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Observações</Label>
                <Input placeholder="Opcional" value={formT.observacoes} onChange={e => setFormT(p => ({ ...p, observacoes: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalT(false)}>Cancelar</Button>
            <Button onClick={saveTransacao} disabled={savingT}>{savingT ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL CONTA ─── */}
      <Dialog open={modalC} onOpenChange={setModalC}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editingC ? "Editar Conta" : "Nova Conta"}</DialogTitle>
            <DialogDescription>Dados da conta bancária ou carteira</DialogDescription>
          </DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={formC.nome} onChange={e => setFormC(p => ({ ...p, nome: e.target.value }))} placeholder="Ex: Nubank, Itaú..." /></div>
            <div className="space-y-1.5">
              <Label>Tipo *</Label>
              <Select value={formC.tipo} onValueChange={v => setFormC(p => ({ ...p, tipo: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="corrente">Conta Corrente</SelectItem>
                  <SelectItem value="poupanca">Poupança</SelectItem>
                  <SelectItem value="investimento">Investimento</SelectItem>
                  <SelectItem value="carteira">Carteira</SelectItem>
                  <SelectItem value="credito">Cartão de Crédito</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Banco</Label><Input value={formC.banco} onChange={e => setFormC(p => ({ ...p, banco: e.target.value }))} placeholder="Ex: Nubank, Itaú..." /></div>
            <div className="space-y-1.5"><Label>Saldo Inicial (R$)</Label><Input type="number" step="0.01" value={formC.saldo} onChange={e => setFormC(p => ({ ...p, saldo: e.target.value }))} /></div>
            <div className="space-y-1.5"><Label>Cor</Label><Input type="color" value={formC.cor} onChange={e => setFormC(p => ({ ...p, cor: e.target.value }))} className="h-9 cursor-pointer" /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalC(false)}>Cancelar</Button>
            <Button onClick={saveConta} disabled={savingC}>{savingC ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── MODAL CATEGORIA ─── */}
      <Dialog open={modalCat} onOpenChange={setModalCat}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editingCat ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
          </DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={formCat.nome} onChange={e => setFormCat(p => ({ ...p, nome: e.target.value }))} placeholder="Ex: Alimentação, Salário..." /></div>
            <div className="space-y-1.5">
              <Label>Tipo *</Label>
              <Select value={formCat.tipo} onValueChange={v => setFormCat(p => ({ ...p, tipo: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="ENTRADA">Entrada</SelectItem>
                  <SelectItem value="SAIDA">Saída</SelectItem>
                  <SelectItem value="TRANSFERENCIA">Transferência</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label>Cor</Label><Input type="color" value={formCat.cor} onChange={e => setFormCat(p => ({ ...p, cor: e.target.value }))} className="h-9 cursor-pointer" /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalCat(false)}>Cancelar</Button>
            <Button onClick={saveCat} disabled={savingCat}>{savingCat ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── CONFIRM DELETE ─── */}
      <AlertDialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir transação?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita. O saldo da conta será revertido se a transação estava paga.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingId && deleteTransacao(deletingId)}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
