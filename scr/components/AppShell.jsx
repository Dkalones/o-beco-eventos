import { Link, useRouterState } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarDays,
  DoorOpen,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Visão geral", icon: LayoutDashboard },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/reservas", label: "Reservas", icon: CalendarDays },
  { to: "/financeiro", label: "Financeiro", icon: Wallet },
  { to: "/clientes", label: "Clientes", icon: Users },
  { to: "/espacos", label: "Espaços", icon: DoorOpen },
  { to: "/biblioteca", label: "Biblioteca de custos", icon: BookOpen },
  { to: "/relatorios", label: "Relatórios", icon: TrendingUp },
];

const TABS = [
  { to: "/", label: "Início", icon: LayoutDashboard },
  { to: "/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/financeiro", label: "Financeiro", icon: Wallet },
  { to: "/mais", label: "Mais", icon: MoreHorizontal },
];

const isActive = (pathname, to) => (to === "/" ? pathname === "/" : pathname.startsWith(to));

export default function AppShell({ children }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[248px] flex-col bg-[#0F172A] px-4 py-7 md:flex">
        <Link to="/" className="mb-8 block px-2">
          <span className="font-display text-[21px] font-semibold leading-none tracking-tight text-white">
            OBECO
          </span>
          <span className="mt-1.5 block text-[10px] font-semibold uppercase tracking-[0.32em] text-[#A3E635]">
            Eventos
          </span>
        </Link>

        <nav className="flex-1 space-y-1">
          {NAV.map((item) => {
            const active = isActive(pathname, item.to);
            return (
              <Link
                key={item.to + item.label}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-colors",
                  active
                    ? "bg-white/10 font-semibold text-white"
                    : "text-[#94A3B8] hover:bg-white/5 hover:text-white",
                )}
              >
                <item.icon
                  className={cn("h-4 w-4", active && "text-[#A3E635]")}
                  strokeWidth={1.7}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <p className="mb-5 px-2 text-[11px] leading-relaxed text-[#64748B]">
          Seu próximo grande evento começa aqui.
        </p>

        <div className="border-t border-white/10 pt-4">
          <div className="flex items-center gap-2.5 px-1">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2563EB] text-[11px] font-semibold text-white">
              {initials(user?.full_name || user?.username || "OB")}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[12.5px] font-medium text-white">
                {user?.full_name || "Equipe OBECO"}
              </p>
              <p className="truncate text-[11px] text-[#64748B]">
                {user?.role === "admin" ? "Administrador" : "Equipe"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              title="Sair"
              className="rounded-lg p-1.5 text-[#64748B] transition-colors hover:bg-white/10 hover:text-white"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.7} />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-border bg-background/85 px-5 py-3 backdrop-blur-md md:hidden">
        <Link to="/" className="flex items-baseline gap-1.5">
          <span className="font-display text-[17px] font-semibold leading-none tracking-tight text-foreground">
            OBECO
          </span>
          <span className="text-[9px] font-semibold uppercase tracking-[0.3em] text-[#2563EB]">
            Eventos
          </span>
        </Link>
        <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0F172A] text-[11px] font-semibold text-white">
          {initials(user?.full_name || user?.username || "OB")}
        </div>
      </header>

      <main className="md:pl-[248px]">{children}</main>

      {/* Mobile bottom tabs */}
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="grid grid-cols-4">
          {TABS.map((tab) => {
            const active = isActive(pathname, tab.to);
            return (
              <Link
                key={tab.to}
                to={tab.to}
                className={cn(
                  "flex flex-col items-center gap-1 py-2.5 text-[10px] font-medium transition-colors",
                  active ? "text-[#2563EB]" : "text-muted-foreground",
                )}
              >
                <tab.icon className="h-[18px] w-[18px]" strokeWidth={active ? 2.2 : 1.7} />
                {tab.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}