"use client";

import { Bell, Search } from "lucide-react";
import { useSession } from "next-auth/react";
import { getInitials } from "@/lib/utils";

interface HeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const { data: session } = useSession();

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-4 h-16 px-6 bg-background/80 backdrop-blur-sm border-b border-border">
      <div>
        <h1 className="text-base font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-2 ml-auto">
        {actions && <div className="flex items-center gap-2">{actions}</div>}

        <button className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-surface-2 text-muted-foreground hover:text-foreground transition-colors">
          <Search className="w-4 h-4" />
        </button>

        <button className="w-9 h-9 flex items-center justify-center rounded-lg hover:bg-surface-2 text-muted-foreground hover:text-foreground transition-colors relative">
          <Bell className="w-4 h-4" />
        </button>

        {session?.user && (
          <div className="w-8 h-8 rounded-full gradient-primary flex items-center justify-center text-xs font-bold text-white">
            {getInitials(session.user.name || "U")}
          </div>
        )}
      </div>
    </header>
  );
}
