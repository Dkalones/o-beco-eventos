import { createFileRoute, Link } from "@tanstack/react-router";
import {
  BookOpen,
  CalendarDays,
  ChevronRight,
  DoorOpen,
  LogOut,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import PageHeader from "@/components/PageHeader";
import TeamAccessSection from "@/components/TeamAccessSection";
import { initials } from "@/lib/format";

export const Route = createFileRoute("/_authed/mais")({
  head: () => ({ meta: [{ title: "Mais · OBECO Eventos" }] }),
  component: MorePage,
});

const LINKS = [
  { to: "/reservas", label: "Reservas", description: "Todos os eventos cadastrados", icon: CalendarDays },
  { to: "/clientes", label: "Clientes", description: "Contatos e histórico", icon: Users },
  { to: "/espacos", label: "Espaços", description: "Capacidade e disponibilidade", icon: DoorOpen },
  {
    to: "/biblioteca",
    label: "Biblioteca de custos",
    description: "Preços de referência",
    icon: BookOpen,
  },
  { to: "/relatorios", label: "Relatórios", description: "Resultado por evento", icon: TrendingUp },
];

function MorePage() {
  const { user, logout } = useAuth();

  return (
    <div className="mx-auto w-full max-w-3xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <PageHeader eyebrow="Navegação" title="Mais" description="Cadastros, relatórios e sua conta." />

      <div className="mt-6 space-y-2">
        {LINKS.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="surface flex items-center gap-3.5 p-4 transition-shadow hover:shadow-[0_2px_4px_rgba(15,23,42,0.05),0_22px_44px_-30px_rgba(15,23,42,0.45)]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F1F5F9]">
              <link.icon className="h-4 w-4 text-[#0F172A]" strokeWidth={1.8} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-foreground">{link.label}</p>
              <p className="text-[11.5px] text-muted-foreground">{link.description}</p>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground/60" strokeWidth={1.9} />
          </Link>
        ))}
      </div>

      <section className="surface mt-4 p-5">
        <p className="eyebrow">Sua conta</p>
        <div className="mt-3 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0F172A] text-[12px] font-semibold text-white">
            {initials(user?.full_name || user?.username || "OB")}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13.5px] font-semibold text-foreground">
              {user?.full_name || "Equipe OBECO"}
            </p>
            <p className="truncate text-[11.5px] text-muted-foreground">{user?.email}</p>
          </div>
          <span className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-wide text-[#1D4ED8]">
            {user?.role === "admin" ? "Admin" : "Equipe"}
          </span>
        </div>
        <button
          type="button"
          onClick={() => logout()}
          className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border px-3.5 py-2 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-[#F8FAFC]"
        >
          <LogOut className="h-3.5 w-3.5" strokeWidth={2} />
          Sair da conta
        </button>
      </section>

      {user?.role === "admin" ? <TeamAccessSection /> : null}

      <p className="mt-6 text-center text-[11.5px] text-muted-foreground">
        OBECO Eventos · Seu próximo grande evento começa aqui.
      </p>
    </div>
  );
}