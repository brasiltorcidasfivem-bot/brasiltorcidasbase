import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number | string | null | undefined): string {
  const num = typeof value === "string" ? parseFloat(value) : (value ?? 0);
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("pt-BR").format(d);
}

export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(d);
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

export function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.slice(0, length) + "...";
}

export function statusColor(status: string): string {
  const map: Record<string, string> = {
    CONCLUIDA: "text-green-400",
    CONCLUIDO: "text-green-400",
    EM_ANDAMENTO: "text-blue-400",
    PENDENTE: "text-yellow-400",
    CANCELADA: "text-red-400",
    CANCELADO: "text-red-400",
    PAGO: "text-green-400",
    PLANEJAMENTO: "text-purple-400",
    PAUSADO: "text-yellow-400",
    AO_VIVO: "text-red-400",
    PLANEJADA: "text-blue-400",
  };
  return map[status] ?? "text-gray-400";
}

export function statusLabel(status: string): string {
  const map: Record<string, string> = {
    CONCLUIDA: "Concluída",
    CONCLUIDO: "Concluído",
    EM_ANDAMENTO: "Em Andamento",
    PENDENTE: "Pendente",
    CANCELADA: "Cancelada",
    CANCELADO: "Cancelado",
    PAGO: "Pago",
    PLANEJAMENTO: "Planejamento",
    PAUSADO: "Pausado",
    AO_VIVO: "Ao Vivo",
    PLANEJADA: "Planejada",
    BACKLOG: "Backlog",
    REVISAO: "Em Revisão",
    AGENDADO: "Agendado",
    PUBLICADO: "Publicado",
    EDITANDO: "Editando",
    GRAVANDO: "Gravando",
    IDEIA: "Ideia",
  };
  return map[status] ?? status;
}
