"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { cn, getInitials } from "@/lib/utils";
import {
  LayoutDashboard, DollarSign, Users, Code2, Video,
  Briefcase, Calendar, Settings, LogOut, Zap,
  ChevronLeft, ChevronRight, Clapperboard,
} from "lucide-react";

const NAV_ITEMS = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard" },
  { href: "/financeiro", icon: DollarSign, label: "Financeiro" },
  { href: "/trabalho", icon: Users, label: "Trabalho & Família" },
  { href: "/programacao", icon: Code2, label: "Programação" },
  { href: "/lives", icon: Video, label: "Lives & Conteúdo" },
  { href: "/projetos", icon: Briefcase, label: "Projetos & Negócios" },
  { href: "/rotina", icon: Calendar, label: "Rotina" },
  { href: "/comunidade", icon: Users, label: "Comunidade" },
  { href: "/creator", icon: Clapperboard, label: "Creator Tools" },
];

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-surface border-r border-border sticky top-0 transition-all duration-300 z-30 shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      {/* Logo */}
      <div className={cn("flex items-center gap-3 p-4 border-b border-border h-16", collapsed && "justify-center")}>
        <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center shrink-0">
          <Zap className="w-4 h-4 text-white" />
        </div>
        {!collapsed && (
          <span className="font-bold text-sm tracking-tight text-gradient whitespace-nowrap">
            LIFE OS
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 no-scrollbar">
        <div className="space-y-0.5">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn("sidebar-item", isActive && "active", collapsed && "justify-center px-2")}
                title={collapsed ? item.label : undefined}
              >
                <item.icon className={cn("w-4 h-4 shrink-0 sidebar-icon", isActive && "text-primary")} />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </div>

        <div className="mt-4 pt-4 border-t border-border space-y-0.5">
          <Link
            href="/configuracoes"
            className={cn("sidebar-item", pathname.startsWith("/configuracoes") && "active", collapsed && "justify-center px-2")}
            title={collapsed ? "Configurações" : undefined}
          >
            <Settings className={cn("w-4 h-4 shrink-0", pathname.startsWith("/configuracoes") && "text-primary")} />
            {!collapsed && <span>Configurações</span>}
          </Link>
        </div>
      </nav>

      {/* User + Collapse */}
      <div className="border-t border-border p-3 space-y-2">
        {!collapsed && session?.user && (
          <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg bg-surface-2">
            <div className="w-7 h-7 rounded-full gradient-primary flex items-center justify-center text-xs font-bold text-white shrink-0">
              {getInitials(session.user.name || "U")}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground truncate">{session.user.name}</p>
              <p className="text-xs text-muted-foreground truncate">{session.user.role}</p>
            </div>
          </div>
        )}

        <div className={cn("flex gap-1", collapsed ? "flex-col items-center" : "")}>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className={cn(
              "sidebar-item text-danger hover:text-danger hover:bg-danger/10",
              collapsed ? "justify-center px-2 w-full" : "flex-1"
            )}
            title="Sair"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Sair</span>}
          </button>

          <button
            onClick={() => setCollapsed(!collapsed)}
            className="sidebar-item justify-center w-9 px-2 shrink-0"
            title={collapsed ? "Expandir" : "Recolher"}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>
      </div>
    </aside>
  );
}
