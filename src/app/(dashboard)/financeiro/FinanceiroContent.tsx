"use client";

import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import {
  Plus, Pencil, Trash2, TrendingUp, TrendingDown, Wallet, Clock,
  Search, Target, BarChart3, ChevronLeft, ChevronRight, RefreshCw,
} from "lucide-react";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogAction, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
  BarChart, Bar, XAxis, YAxis, CartesianGrid, AreaChart, Area,
} from "recharts";

type Transacao = {
  id: string; descricao: string; valor: number; tipo: string; data: string;
  status: string; contaId: string; categoriaId?: string | null;
  recorrente?: boolean; parcelas?: number | null; parcelaAtual?: number | null;
  observacoes?: string | null; categoria?: { id: string; nome: string; cor: string } | null;
  conta?: { id: string; nome: string } | null;
};
type Conta = { id: string; nome: string; tipo: string; banco?: string | null; saldo: number; cor: string };
type Categoria = { id: string; nome: string; tipo: string; cor: string };
type Meta = { id: string; nome: string; valor: number; valorAtual: number; dataAlvo?: string | null; concluida: boolean; createdAt: string };

type RelatorioData = {
  meses: { mes: number; nome: string; entradas: number; saidas: number }[];
  porCategoria: { nome: string; cor: string; total: number }[];
  totalEntradas: number; totalSaidas: number; saldoLiquido: number; ano: number;
};

const STATUS_BADGE: Record<string, { label: string; variant: any }> = {
  PAGO: { label: "Pago", variant: "success" },
  PENDENTE: { label: "Pendente", variant: "warning" },
  CANCELADO: { label: "Cancelado", variant: "secondary" },
  AGENDADO: { label: "Agendado", variant: "info" },
};

type Aba = "transacoes" | "contas" | "categorias" | "metas" | "relatorios";

export function FinanceiroContent({ data }: {
  data: { contas: Conta[]; categorias: Categoria[]; transacoes: any[]; metas: Meta[]; totalSaldo: number; entradas: number; saidas: number; pendentes: number };
}) {
  const [contas, setContas] = useState<Conta[]>(data.contas);
  const [categorias, setCategorias] = useState<Categoria[]>(data.categorias);
  const [transacoes, setTransacoes] = useState<Transacao[]>(data.transacoes);
  const [metas, setMetas] = useState<Meta[]>(data.metas);
  const [aba, setAba] = useState<Aba>("transacoes");
  const [search, setSearch] = useState("");
  const [filtroTipo, setFiltroTipo] = useState("TODOS");
  const [filtroMes, setFiltroMes] = useState(new Date().getMonth() + 1);
  const [filtroAno, setFiltroAno] = useState(new Date().getFullYear());
  const [loadingTx, setLoadingTx] = useState(false);

  // Relatório
  const [relatorio, setRelatorio] = useState<RelatorioData | null>(null);
  const [relatorioAno, setRelatorioAno] = useState(new Date().getFullYear());
  const [loadingRel, setLoadingRel] = useState(false);

  // ─── Modais
  const [modalT, setModalT] = useState(false);
  const [editingT, setEditingT] = useState<Transacao | null>(null);
  const [formT, setFormT] = useState({ descricao: "", valor: "", tipo: "SAIDA", data: today(), status: "PAGO", contaId: "", categoriaId: "", observacoes: "", recorrente: false, parcelas: "", parcelaAtual: "" });
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [savingT, setSavingT] = useState(false);

  const [modalC, setModalC] = useState(false);
  const [editingC, setEditingC] = useState<Conta | null>(null);
  const [formC, setFormC] = useState({ nome: "", tipo: "corrente", banco: "", saldo: "0", cor: "#F97316" });
  const [savingC, setSavingC] = useState(false);

  const [modalCat, setModalCat] = useState(false);
  const [editingCat, setEditingCat] = useState<Categoria | null>(null);
  const [formCat, setFormCat] = useState({ nome: "", tipo: "SAIDA", cor: "#F97316" });
  const [savingCat, setSavingCat] = useState(false);

  const [modalMeta, setModalMeta] = useState(false);
  const [editingMeta, setEditingMeta] = useState<Meta | null>(null);
  const [formMeta, setFormMeta] = useState({ nome: "", valor: "", valorAtual: "0", dataAlvo: "" });
  const [savingMeta, setSavingMeta] = useState(false);
  const [deletingMetaId, setDeletingMetaId] = useState<string | null>(null);

  function today() { return new Date().toISOString().slice(0, 10); }

  const totalSaldo = contas.reduce((a, c) => a + Number(c.saldo), 0);
  const entradas = transacoes.filter(t => t.tipo === "ENTRADA").reduce((a, t) => a + Number(t.valor), 0);
  const saidas = transacoes.filter(t => t.tipo === "SAIDA").reduce((a, t) => a + Number(t.valor), 0);
  const pendentes = transacoes.filter(t => t.status === "PENDENTE").reduce((a, t) => a + Number(t.valor), 0);

  const filtered = transacoes.filter(t => {
    const matchSearch = !search || t.descricao.toLowerCase().includes(search.toLowerCase()) || t.categoria?.nome?.toLowerCase().includes(search.toLowerCase());
    const matchTipo = filtroTipo === "TODOS" || t.tipo === filtroTipo;
    return matchSearch && matchTipo;
  });

  // ─── Busca transações por mês
  const fetchTransacoes = useCallback(async (mes: number, ano: number) => {
    setLoadingTx(true);
    try {
      const res = await fetch(`/api/financeiro/transacoes?mes=${mes}&ano=${ano}&limit=200`);
      if (res.ok) setTransacoes(await res.json());
    } catch { toast.error("Erro ao carregar transações"); }
    finally { setLoadingTx(false); }
  }, []);

  function prevMes() {
    const d = filtroMes === 1 ? { mes: 12, ano: filtroAno - 1 } : { mes: filtroMes - 1, ano: filtroAno };
    setFiltroMes(d.mes); setFiltroAno(d.ano);
    fetchTransacoes(d.mes, d.ano);
  }
  function nextMes() {
    const d = filtroMes === 12 ? { mes: 1, ano: filtroAno + 1 } : { mes: filtroMes + 1, ano: filtroAno };
    setFiltroMes(d.mes); setFiltroAno(d.ano);
    fetchTransacoes(d.mes, d.ano);
  }

  // ─── Relatório
  const fetchRelatorio = useCallback(async (ano: number) => {
    setLoadingRel(true);
    try {
      const res = await fetch(`/api/financeiro/relatorio?ano=${ano}`);
      if (res.ok) setRelatorio(await res.json());
    } catch { toast.error("Erro ao carregar relatório"); }
    finally { setLoadingRel(false); }
  }, []);

  useEffect(() => {
    if (aba === "relatorios" && !relatorio) fetchRelatorio(relatorioAno);
  }, [aba, relatorio, relatorioAno, fetchRelatorio]);

  // ─── TRANSAÇÕES
  function openAddTransacao() {
    setEditingT(null);
    setFormT({ descricao: "", valor: "", tipo: "SAIDA", data: today(), status: "PAGO", contaId: contas[0]?.id ?? "", categoriaId: "", observacoes: "", recorrente: false, parcelas: "", parcelaAtual: "" });
    setModalT(true);
  }
  function openEditTransacao(t: Transacao) {
    setEditingT(t);
    setFormT({ descricao: t.descricao, valor: String(t.valor), tipo: t.tipo, data: new Date(t.data).toISOString().slice(0, 10), status: t.status, contaId: t.contaId, categoriaId: t.categoriaId ?? "", observacoes: t.observacoes ?? "", recorrente: t.recorrente ?? false, parcelas: t.parcelas ? String(t.parcelas) : "", parcelaAtual: t.parcelaAtual ? String(t.parcelaAtual) : "" });
    setModalT(true);
  }
  async function saveTransacao() {
    if (!formT.descricao || !formT.valor || !formT.contaId) { toast.error("Preencha os campos obrigatórios"); return; }
    setSavingT(true);
    try {
      const payload = { ...formT, valor: parseFloat(formT.valor), categoriaId: formT.categoriaId || null, parcelas: formT.parcelas ? parseInt(formT.parcelas) : null, parcelaAtual: formT.parcelaAtual ? parseInt(formT.parcelaAtual) : null };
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

  // ─── CONTAS
  function openAddConta() { setEditingC(null); setFormC({ nome: "", tipo: "corrente", banco: "", saldo: "0", cor: "#F97316" }); setModalC(true); }
  function openEditConta(c: Conta) { setEditingC(c); setFormC({ nome: c.nome, tipo: c.tipo, banco: c.banco ?? "", saldo: String(c.saldo), cor: c.cor }); setModalC(true); }
  async function saveConta() {
    if (!formC.nome) { toast.error("Informe o nome da conta"); return; }
    setSavingC(true);
    try {
      const payload = { ...formC, saldo: parseFloat(formC.saldo || "0") };
      if (editingC) {
        const res = await fetch(`/api/financeiro/contas/${editingC.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setContas(prev => prev.map(c => c.id === editingC.id ? { ...updated, saldo: Number(updated.saldo) } : c));
        toast.success("Conta atualizada");
      } else {
        const res = await fetch("/api/financeiro/contas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setContas(prev => [...prev, { ...created, saldo: Number(created.saldo) }]);
        toast.success("Conta criada");
      }
      setModalC(false);
    } catch { toast.error("Erro ao salvar conta"); }
    finally { setSavingC(false); }
  }

  // ─── CATEGORIAS
  function openAddCat() { setEditingCat(null); setFormCat({ nome: "", tipo: "SAIDA", cor: "#F97316" }); setModalCat(true); }
  function openEditCat(c: Categoria) { setEditingCat(c); setFormCat({ nome: c.nome, tipo: c.tipo, cor: c.cor }); setModalCat(true); }
  async function saveCat() {
    if (!formCat.nome) { toast.error("Informe o nome da categoria"); return; }
    setSavingCat(true);
    try {
      if (editingCat) {
        const res = await fetch(`/api/financeiro/categorias/${editingCat.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(formCat) });
        if (!res.ok) throw new Error();
        setCategorias(prev => prev.map(c => c.id === editingCat.id ? { ...c, ...formCat } : c));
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

  // ─── METAS
  function openAddMeta() { setEditingMeta(null); setFormMeta({ nome: "", valor: "", valorAtual: "0", dataAlvo: "" }); setModalMeta(true); }
  function openEditMeta(m: Meta) { setEditingMeta(m); setFormMeta({ nome: m.nome, valor: String(m.valor), valorAtual: String(m.valorAtual), dataAlvo: m.dataAlvo ? new Date(m.dataAlvo).toISOString().slice(0, 10) : "" }); setModalMeta(true); }
  async function saveMeta() {
    if (!formMeta.nome || !formMeta.valor) { toast.error("Preencha os campos obrigatórios"); return; }
    setSavingMeta(true);
    try {
      const payload = { nome: formMeta.nome, valor: parseFloat(formMeta.valor), valorAtual: parseFloat(formMeta.valorAtual || "0"), dataAlvo: formMeta.dataAlvo || null };
      if (editingMeta) {
        const res = await fetch(`/api/financeiro/metas/${editingMeta.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const updated = await res.json();
        setMetas(prev => prev.map(m => m.id === editingMeta.id ? { ...updated, valor: Number(updated.valor), valorAtual: Number(updated.valorAtual), dataAlvo: updated.dataAlvo } : m));
        toast.success("Meta atualizada");
      } else {
        const res = await fetch("/api/financeiro/metas", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error();
        const created = await res.json();
        setMetas(prev => [{ ...created, valor: Number(created.valor), valorAtual: Number(created.valorAtual) }, ...prev]);
        toast.success("Meta criada");
      }
      setModalMeta(false);
    } catch { toast.error("Erro ao salvar meta"); }
    finally { setSavingMeta(false); }
  }
  async function deleteMeta(id: string) {
    try {
      await fetch(`/api/financeiro/metas/${id}`, { method: "DELETE" });
      setMetas(prev => prev.filter(m => m.id !== id));
      toast.success("Meta excluída");
    } catch { toast.error("Erro ao excluir"); }
    finally { setDeletingMetaId(null); }
  }

  const nomeMes = new Date(filtroAno, filtroMes - 1, 1).toLocaleString("pt-BR", { month: "long", year: "numeric" });

  // Pie chart saídas
  const pieData = categorias
    .filter(c => c.tipo === "SAIDA")
    .map(c => ({ name: c.nome, value: transacoes.filter(t => t.categoriaId === c.id && t.tipo === "SAIDA").reduce((a, t) => a + Number(t.valor), 0), color: c.cor }))
    .filter(d => d.value > 0);

  const TABS: { key: Aba; label: string; icon: any }[] = [
    { key: "transacoes", label: "Transações", icon: TrendingDown },
    { key: "contas", label: "Contas", icon: Wallet },
    { key: "categorias", label: "Categorias", icon: Clock },
    { key: "metas", label: "Metas", icon: Target },
    { key: "relatorios", label: "Relatórios", icon: BarChart3 },
  ];

  return (
    <div className="p-6 space-y-5">
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Saldo Total", value: formatCurrency(totalSaldo), icon: Wallet, color: "text-primary", bg: "bg-primary/10" },
          { label: "Entradas do Mês", value: formatCurrency(entradas), icon: TrendingUp, color: "text-success", bg: "bg-success/10" },
          { label: "Saídas do Mês", value: formatCurrency(saidas), icon: TrendingDown, color: "text-danger", bg: "bg-danger/10" },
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
          {/* ─── TRANSAÇÕES ─── */}
          {aba === "transacoes" && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3 justify-between">
                <div className="flex gap-2 flex-wrap">
                  {/* Navegação de mês */}
                  <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-lg px-2">
                    <button onClick={prevMes} className="p-1 hover:text-primary transition-colors"><ChevronLeft className="w-4 h-4" /></button>
                    <span className="text-xs text-foreground font-medium px-1 capitalize min-w-[130px] text-center">{nomeMes}</span>
                    <button onClick={nextMes} className="p-1 hover:text-primary transition-colors"><ChevronRight className="w-4 h-4" /></button>
                  </div>
                  <div className="relative max-w-xs flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Buscar..." className="pl-9 h-9" value={search} onChange={e => setSearch(e.target.value)} />
                  </div>
                  <Select value={filtroTipo} onValueChange={setFiltroTipo}>
                    <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODOS">Todos</SelectItem>
                      <SelectItem value="ENTRADA">Entradas</SelectItem>
                      <SelectItem value="SAIDA">Saídas</SelectItem>
                      <SelectItem value="TRANSFERENCIA">Transf.</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={openAddTransacao} size="sm"><Plus className="w-4 h-4" /> Nova Transação</Button>
              </div>

              {loadingTx ? (
                <div className="text-center py-8 text-muted-foreground text-sm">Carregando...</div>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12">
                  <TrendingUp className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhuma transação encontrada</p>
                  <Button onClick={openAddTransacao} size="sm" className="mt-3"><Plus className="w-3.5 h-3.5" /> Adicionar</Button>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-border">
                          {["Descrição", "Categoria", "Conta", "Data", "Status", "Valor", ""].map(h => (
                            <th key={h} className={cn("py-2 px-3 text-xs font-medium text-muted-foreground", h === "Valor" || h === "" ? "text-right" : "text-left")}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map(t => (
                          <tr key={t.id} className="border-b border-border/50 hover:bg-surface-2/50 transition-colors">
                            <td className="py-2.5 px-3">
                              <div className="flex items-center gap-2">
                                <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", t.tipo === "ENTRADA" ? "bg-success" : t.tipo === "SAIDA" ? "bg-danger" : "bg-info")} />
                                <span className="text-foreground font-medium truncate max-w-[180px]">{t.descricao}</span>
                                {t.parcelas && <span className="text-[10px] text-muted-foreground">({t.parcelaAtual}/{t.parcelas}x)</span>}
                                {t.recorrente && <RefreshCw className="w-3 h-3 text-muted-foreground" />}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-muted-foreground text-xs">{t.categoria?.nome ?? "—"}</td>
                            <td className="py-2.5 px-3 text-muted-foreground text-xs">{t.conta?.nome ?? "—"}</td>
                            <td className="py-2.5 px-3 text-muted-foreground text-xs">{formatDate(t.data)}</td>
                            <td className="py-2.5 px-3"><Badge variant={STATUS_BADGE[t.status]?.variant ?? "secondary"}>{STATUS_BADGE[t.status]?.label ?? t.status}</Badge></td>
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
                  {/* Pie chart inline */}
                  {pieData.length > 0 && (
                    <div className="pt-4 border-t border-border">
                      <p className="text-xs font-medium text-muted-foreground mb-3">Gastos por categoria</p>
                      <ResponsiveContainer width="100%" height={160}>
                        <PieChart>
                          <Pie data={pieData} cx="50%" cy="50%" outerRadius={65} dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`} labelLine={false} fontSize={10}>
                            {pieData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                          </Pie>
                          <Tooltip formatter={(v: number) => formatCurrency(v)} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* ─── CONTAS ─── */}
          {aba === "contas" && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-sm text-muted-foreground">Saldo total: <span className="text-foreground font-semibold">{formatCurrency(totalSaldo)}</span></p>
                <Button onClick={openAddConta} size="sm"><Plus className="w-4 h-4" /> Nova Conta</Button>
              </div>
              {contas.length === 0 ? (
                <div className="text-center py-12"><Wallet className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" /><p className="text-sm text-muted-foreground">Nenhuma conta cadastrada</p></div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {contas.map(c => (
                    <div key={c.id} className="bg-surface-2 border border-border rounded-xl p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded-full" style={{ backgroundColor: c.cor }} />
                          <span className="text-sm font-semibold">{c.nome}</span>
                        </div>
                        <Button variant="ghost" size="icon-sm" onClick={() => openEditConta(c)}><Pencil className="w-3 h-3" /></Button>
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
              <div className="flex justify-end"><Button onClick={openAddCat} size="sm"><Plus className="w-4 h-4" /> Nova Categoria</Button></div>
              {categorias.length === 0 ? (
                <div className="text-center py-12"><p className="text-sm text-muted-foreground">Nenhuma categoria cadastrada</p></div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                  {categorias.map(c => (
                    <div key={c.id} className="bg-surface-2 border border-border rounded-lg p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.cor }} />
                        <span className="text-xs truncate">{c.nome}</span>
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

          {/* ─── METAS ─── */}
          {aba === "metas" && (
            <div className="space-y-4">
              <div className="flex justify-end"><Button onClick={openAddMeta} size="sm"><Plus className="w-4 h-4" /> Nova Meta</Button></div>
              {metas.length === 0 ? (
                <div className="text-center py-12">
                  <Target className="w-12 h-12 text-muted-foreground/20 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">Nenhuma meta criada ainda</p>
                  <Button onClick={openAddMeta} size="sm" className="mt-3"><Plus className="w-3.5 h-3.5" /> Criar meta</Button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {metas.map(m => {
                    const pct = Math.min(100, m.valor > 0 ? (m.valorAtual / m.valor) * 100 : 0);
                    const restante = m.valor - m.valorAtual;
                    return (
                      <div key={m.id} className={cn("bg-surface-2 border rounded-xl p-4 space-y-3", m.concluida ? "border-success/40" : "border-border")}>
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-semibold text-foreground">{m.nome}</p>
                            {m.dataAlvo && <p className="text-xs text-muted-foreground">Prazo: {formatDate(m.dataAlvo)}</p>}
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="icon-sm" onClick={() => openEditMeta(m)}><Pencil className="w-3 h-3" /></Button>
                            <Button variant="ghost" size="icon-sm" onClick={() => setDeletingMetaId(m.id)} className="text-danger hover:bg-danger/10"><Trash2 className="w-3 h-3" /></Button>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="flex justify-between text-xs">
                            <span className={cn("font-semibold", m.concluida ? "text-success" : "text-primary")}>{formatCurrency(m.valorAtual)}</span>
                            <span className="text-muted-foreground">de {formatCurrency(m.valor)}</span>
                          </div>
                          <div className="w-full h-2 bg-surface-3 rounded-full overflow-hidden">
                            <div className={cn("h-full rounded-full transition-all", m.concluida ? "bg-success" : "bg-primary")} style={{ width: `${pct}%` }} />
                          </div>
                          <div className="flex justify-between text-[11px] text-muted-foreground">
                            <span>{pct.toFixed(0)}% concluído</span>
                            {!m.concluida && <span>Faltam {formatCurrency(restante)}</span>}
                            {m.concluida && <span className="text-success font-medium">✓ Concluída</span>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ─── RELATÓRIOS ─── */}
          {aba === "relatorios" && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <button onClick={() => { setRelatorioAno(a => a - 1); fetchRelatorio(relatorioAno - 1); }} className="p-1 hover:text-primary"><ChevronLeft className="w-4 h-4" /></button>
                <span className="text-sm font-semibold text-foreground">{relatorioAno}</span>
                <button onClick={() => { setRelatorioAno(a => a + 1); fetchRelatorio(relatorioAno + 1); }} className="p-1 hover:text-primary"><ChevronRight className="w-4 h-4" /></button>
                <Button variant="secondary" size="sm" onClick={() => fetchRelatorio(relatorioAno)} disabled={loadingRel}><RefreshCw className={cn("w-3.5 h-3.5", loadingRel && "animate-spin")} /></Button>
              </div>

              {loadingRel ? (
                <div className="text-center py-12 text-muted-foreground text-sm">Carregando relatório...</div>
              ) : relatorio ? (
                <>
                  {/* Cards anuais */}
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-surface-2 border border-success/20 rounded-xl p-4">
                      <p className="text-xs text-muted-foreground mb-1">Entradas {relatorio.ano}</p>
                      <p className="text-lg font-bold text-success">{formatCurrency(relatorio.totalEntradas)}</p>
                    </div>
                    <div className="bg-surface-2 border border-danger/20 rounded-xl p-4">
                      <p className="text-xs text-muted-foreground mb-1">Saídas {relatorio.ano}</p>
                      <p className="text-lg font-bold text-danger">{formatCurrency(relatorio.totalSaidas)}</p>
                    </div>
                    <div className={cn("bg-surface-2 border rounded-xl p-4", relatorio.saldoLiquido >= 0 ? "border-success/20" : "border-danger/20")}>
                      <p className="text-xs text-muted-foreground mb-1">Saldo Líquido</p>
                      <p className={cn("text-lg font-bold", relatorio.saldoLiquido >= 0 ? "text-success" : "text-danger")}>{formatCurrency(relatorio.saldoLiquido)}</p>
                    </div>
                  </div>

                  {/* Gráfico de barras mensal */}
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-3">Entradas vs Saídas por mês</p>
                    <ResponsiveContainer width="100%" height={200}>
                      <BarChart data={relatorio.meses} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                        <XAxis dataKey="nome" tick={{ fill: "#9ca3af", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} width={36} />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ backgroundColor: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 8 }} />
                        <Bar dataKey="entradas" name="Entradas" fill="#22c55e" radius={[3, 3, 0, 0]} />
                        <Bar dataKey="saidas" name="Saídas" fill="#ef4444" radius={[3, 3, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Área acumulada */}
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-3">Saldo acumulado mensal</p>
                    <ResponsiveContainer width="100%" height={160}>
                      <AreaChart data={relatorio.meses.map(m => ({ ...m, saldo: m.entradas - m.saidas }))} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gSaldo" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#2a2a2a" />
                        <XAxis dataKey="nome" tick={{ fill: "#9ca3af", fontSize: 11 }} axisLine={false} tickLine={false} />
                        <YAxis tick={{ fill: "#9ca3af", fontSize: 10 }} axisLine={false} tickLine={false} tickFormatter={(v) => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} width={36} />
                        <Tooltip formatter={(v: number) => formatCurrency(v)} contentStyle={{ backgroundColor: "#1a1a1a", border: "1px solid #2a2a2a", borderRadius: 8 }} />
                        <Area type="monotone" dataKey="saldo" name="Saldo" stroke="#f97316" fill="url(#gSaldo)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Top categorias */}
                  {relatorio.porCategoria.length > 0 && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-3">Top categorias (saídas)</p>
                      <div className="space-y-2">
                        {relatorio.porCategoria.map((cat, i) => {
                          const pct = relatorio.totalSaidas > 0 ? (cat.total / relatorio.totalSaidas) * 100 : 0;
                          return (
                            <div key={i} className="flex items-center gap-3">
                              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: cat.cor }} />
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between text-xs mb-0.5">
                                  <span className="text-foreground truncate">{cat.nome}</span>
                                  <span className="text-muted-foreground shrink-0 ml-2">{formatCurrency(cat.total)} ({pct.toFixed(0)}%)</span>
                                </div>
                                <div className="w-full h-1.5 bg-surface-3 rounded-full overflow-hidden">
                                  <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: cat.cor }} />
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </>
              ) : null}
            </div>
          )}
        </div>
      </div>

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
                  <SelectContent>{contas.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Categoria</Label>
                <Select value={formT.categoriaId || "none"} onValueChange={v => setFormT(p => ({ ...p, categoriaId: v === "none" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="Nenhuma" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Nenhuma</SelectItem>
                    {categorias.filter(c => c.tipo === formT.tipo || formT.tipo === "TRANSFERENCIA").map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              {/* Recorrência e parcelamento */}
              <div className="col-span-2 flex items-center gap-4 py-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={formT.recorrente} onChange={e => setFormT(p => ({ ...p, recorrente: e.target.checked }))} className="w-4 h-4 accent-primary" />
                  <span className="text-sm text-foreground">Recorrente</span>
                </label>
              </div>
              {!formT.recorrente && (
                <>
                  <div className="space-y-1.5">
                    <Label>Total de Parcelas</Label>
                    <Input type="number" min="1" placeholder="Ex: 12" value={formT.parcelas} onChange={e => setFormT(p => ({ ...p, parcelas: e.target.value }))} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Parcela Atual</Label>
                    <Input type="number" min="1" placeholder="Ex: 1" value={formT.parcelaAtual} onChange={e => setFormT(p => ({ ...p, parcelaAtual: e.target.value }))} />
                  </div>
                </>
              )}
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
          <DialogHeader><DialogTitle>{editingC ? "Editar Conta" : "Nova Conta"}</DialogTitle><DialogDescription>Dados da conta bancária</DialogDescription></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={formC.nome} onChange={e => setFormC(p => ({ ...p, nome: e.target.value }))} placeholder="Ex: Nubank..." /></div>
            <div className="space-y-1.5"><Label>Tipo *</Label>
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
            <div className="space-y-1.5"><Label>Saldo (R$)</Label><Input type="number" step="0.01" value={formC.saldo} onChange={e => setFormC(p => ({ ...p, saldo: e.target.value }))} /></div>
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
          <DialogHeader><DialogTitle>{editingCat ? "Editar Categoria" : "Nova Categoria"}</DialogTitle></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome *</Label><Input value={formCat.nome} onChange={e => setFormCat(p => ({ ...p, nome: e.target.value }))} placeholder="Ex: Alimentação..." /></div>
            <div className="space-y-1.5"><Label>Tipo *</Label>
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

      {/* ─── MODAL META ─── */}
      <Dialog open={modalMeta} onOpenChange={setModalMeta}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>{editingMeta ? "Editar Meta" : "Nova Meta Financeira"}</DialogTitle><DialogDescription>Defina seu objetivo de economia ou investimento</DialogDescription></DialogHeader>
          <div className="p-6 pt-4 space-y-3">
            <div className="space-y-1.5"><Label>Nome da Meta *</Label><Input placeholder="Ex: Reserva de emergência, Viagem..." value={formMeta.nome} onChange={e => setFormMeta(p => ({ ...p, nome: e.target.value }))} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Valor Alvo (R$) *</Label><Input type="number" step="0.01" placeholder="0,00" value={formMeta.valor} onChange={e => setFormMeta(p => ({ ...p, valor: e.target.value }))} /></div>
              <div className="space-y-1.5"><Label>Valor Atual (R$)</Label><Input type="number" step="0.01" placeholder="0,00" value={formMeta.valorAtual} onChange={e => setFormMeta(p => ({ ...p, valorAtual: e.target.value }))} /></div>
            </div>
            <div className="space-y-1.5"><Label>Data Alvo</Label><Input type="date" value={formMeta.dataAlvo} onChange={e => setFormMeta(p => ({ ...p, dataAlvo: e.target.value }))} /></div>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setModalMeta(false)}>Cancelar</Button>
            <Button onClick={saveMeta} disabled={savingMeta}>{savingMeta ? "Salvando..." : "Salvar"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── CONFIRM DELETE TRANSAÇÃO ─── */}
      <AlertDialog open={!!deletingId} onOpenChange={() => setDeletingId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir transação?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita. O saldo da conta será revertido.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingId && deleteTransacao(deletingId)}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ─── CONFIRM DELETE META ─── */}
      <AlertDialog open={!!deletingMetaId} onOpenChange={() => setDeletingMetaId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir meta?</AlertDialogTitle>
            <AlertDialogDescription>Esta ação não pode ser desfeita.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => deletingMetaId && deleteMeta(deletingMetaId)}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
