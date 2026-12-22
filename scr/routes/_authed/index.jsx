import { Link, createFileRoute } from "@tanstack/react-router";
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  Plus,
  Users,
  Wallet,
} from "lucide-react";
import StatCard from "@/components/StatCard";
import StatusPill from "@/components/StatusPill";
import EmptyState from "@/components/EmptyState";
import PaymentAlerts from "@/components/PaymentAlerts";
import RevenueComparisonChart from "@/components/RevenueComparisonChart";
import { useDashboardData } from "@/hooks/useDashboardData";
import { brl, durationLabel, fmtLongDay, fmtWeekday, parseDay, timeLabel, todayISO } from "@/lib/format";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Visão geral · OBECO Eventos" }] }),
  component: DashboardPage,
});

function DashboardPage() {
  const data = useDashboardData();
  const today = parseDay(todayISO());
  const monthName = today.toLocaleDateString("pt-BR", { month: "long" });
  const receivedPct = Math.round((data.month.received / Math.max(1, data.month.forecast)) * 100);

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <header className="rise flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">Central de eventos</p>
          <h1 className="font-display mt-2 text-[29px] font-semibold leading-none tracking-tight text-foreground md:text-[37px]">
            Visão geral
          </h1>
          <p className="mt-2.5 text-[13.5px] text-muted-foreground first-letter:uppercase">
            {fmtLongDay(todayISO())}
            {data.demo ? " · dados de demonstração" : ""}
          </p>
        </div>
        <Link
          to="/agenda"
          search={{ novo: true }}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.9)] transition-transform hover:-translate-y-0.5"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} />
          Nova reserva
        </Link>
      </header>

      <div className="rise mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatCard
          label="Total de eventos"
          value={data.totalEvents}
          hint={`${data.month.reservations} neste mês`}
          icon={CalendarDays}
          accent
        />
        <StatCard
          label="Próximos eventos"
          value={data.upcomingCount}
          hint="a partir de hoje"
          icon={Users}
        />
        <StatCard
          label="Faturamento previsto"
          value={brl(data.month.forecast)}
          hint={`mês de ${monthName}`}
          icon={Wallet}
        />
        <StatCard
          label="A receber"
          value={brl(data.month.pending)}
          hint={`${brl(data.month.received)} já recebido`}
          icon={Wallet}
        />
      </div>

      {data.conflicts.length > 0 && (
        <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#FCD34D] bg-[#FEFCE8] p-4">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" strokeWidth={2.2} />
          <div className="min-w-0 flex-1 text-[13px] text-[#854D0E]">
            <p className="font-semibold">
              {data.conflicts.length} conflito{data.conflicts.length > 1 ? "s" : ""} de agenda
            </p>
            <p className="mt-0.5 opacity-90">
              Há reservas sobrepostas no mesmo espaço. Abra cada reserva para conferir e ajustar os horários.
            </p>
            <div className="mt-3 space-y-2">
              {data.conflicts.map((conflict, index) => (
                <div key={`${conflict.a.id}-${conflict.b.id}`} className="rounded-xl border border-[#FDE68A] bg-white/70 p-3">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#92400E]">
                    {fmtLongDay(conflict.date)} · {conflict.space_name}
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Link to="/reservas/$reservationId" params={{ reservationId: conflict.a.id }} className="min-w-0 flex-1 rounded-lg bg-[#FEF3C7] px-3 py-2 font-semibold text-[#78350F] hover:bg-[#FDE68A]">
                      <span className="block truncate">{conflict.a.title}</span>
                      <span className="text-[11px] font-normal">{timeLabel(conflict.a.start_time)}–{timeLabel(conflict.a.end_time)} · Abrir reserva</span>
                    </Link>
                    <span className="text-center text-[11px] font-bold text-[#B45309]">×</span>
                    <Link to="/reservas/$reservationId" params={{ reservationId: conflict.b.id }} className="min-w-0 flex-1 rounded-lg bg-[#FEF3C7] px-3 py-2 font-semibold text-[#78350F] hover:bg-[#FDE68A]">
                      <span className="block truncate">{conflict.b.title}</span>
                      <span className="text-[11px] font-normal">{timeLabel(conflict.b.start_time)}–{timeLabel(conflict.b.end_time)} · Abrir reserva</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <PaymentAlerts alerts={data.alerts} />

      <section className="mt-4">
        <RevenueComparisonChart data={data.series} />
      </section>

      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[19px] font-semibold tracking-tight text-foreground">
            Próximas reservas
          </h2>
          <Link
            to="/reservas"
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#2563EB] hover:underline"
          >
            Ver todas
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
          </Link>
        </div>

        <div className="mt-3 space-y-2.5">
          {!data.loading && data.upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="Nenhuma reserva futura"
              description="Cadastre os espaços e crie a primeira reserva no calendário."
              action={
                <Link
                  to="/agenda"
                  search={{ novo: true }}
                  className="rounded-xl bg-[#2563EB] px-4 py-2 text-[12.5px] font-semibold text-white"
                >
                  Nova reserva
                </Link>
              }
            />
          ) : null}
          {data.upcoming.map((item) => (
            <Link
              key={item.id}
              to="/reservas/$reservationId"
              params={{ reservationId: item.id }}
              className="surface group flex items-center gap-3.5 p-3.5 transition-shadow hover:shadow-[0_2px_4px_rgba(15,23,42,0.05),0_22px_44px_-30px_rgba(15,23,42,0.45)] md:p-4"
            >
              <div className="flex h-[52px] w-[46px] shrink-0 flex-col items-center justify-center rounded-xl bg-[#F1F5F9]">
                <span className="num text-[17px] leading-none text-foreground">
                  {parseDay(item.date).getDate().toString().padStart(2, "0")}
                </span>
                <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                  {parseDay(item.date).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "")}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ background: item.space_color }}
                  />
                  <p className="truncate text-[14px] font-semibold text-foreground">{item.title}</p>
                </div>
                <p className="mt-1 truncate text-[12px] text-muted-foreground">
                  {item.space_name} · {timeLabel(item.start_time)}–{timeLabel(item.end_time)} ·{" "}
                  {durationLabel(item.start_time, item.end_time)} · {item.guests} convidados
                </p>
                <div className="mt-1.5 flex items-center gap-2">
                  <StatusPill status={item.status} />
                  <span className="truncate text-[11.5px] text-muted-foreground">{item.client_name}</span>
                </div>
              </div>

              <ChevronRight
                className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5"
                strokeWidth={1.8}
              />
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-3 md:grid-cols-2">
        <div className="surface p-5">
          <p className="eyebrow">Financeiro do mês</p>
          <div className="mt-4 space-y-3">
            <FinancialRow label="Previsto" value={brl(data.month.forecast)} tone="#0F172A" />
            <FinancialRow label="Recebido" value={brl(data.month.received)} tone="#2563EB" />
            <FinancialRow label="Pendente" value={brl(data.month.pending)} tone="#EA580C" />
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-[#E2E8F0]">
            <div
              className="h-full rounded-full bg-[#A3E635]"
              style={{ width: `${Math.min(100, receivedPct)}%` }}
            />
          </div>
          <p className="mt-2 text-[11.5px] text-muted-foreground">
            {receivedPct}% do previsto já recebido
          </p>
          <Link
            to="/financeiro"
            className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#2563EB] hover:underline"
          >
            Abrir financeiro
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
          </Link>
        </div>

        <div className="surface flex flex-col justify-between p-5">
          <div>
            <p className="eyebrow">Agenda da semana</p>
            <div className="mt-4 flex gap-1.5">
              {Array.from({ length: 7 }).map((_, i) => {
                const day = new Date(today);
                day.setDate(day.getDate() + i);
                const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(
                  day.getDate(),
                ).padStart(2, "0")}`;
                const count = data.upcoming.filter((u) => u.date === iso).length;
                return (
                  <div
                    key={iso}
                    className={`flex flex-1 flex-col items-center gap-1.5 rounded-xl py-2 ${
                      i === 0 ? "bg-[#0F172A] text-white" : "bg-[#F1F5F9] text-foreground"
                    }`}
                  >
                    <span className="text-[9px] font-semibold uppercase tracking-[0.06em] opacity-70">
                      {fmtWeekday(iso)}
                    </span>
                    <span className="num text-[13px]">{day.getDate()}</span>
                    <span
                      className="h-1 w-1 rounded-full"
                      style={{ background: count ? (i === 0 ? "#A3E635" : "#2563EB") : "transparent" }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
          <Link
            to="/agenda"
            className="mt-5 inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#2563EB] hover:underline"
          >
            Abrir calendário
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
          </Link>
        </div>
      </section>
    </div>
  );
}

function FinancialRow({ label, value, tone }) {
  return (
    <div className="flex items-center justify-between border-b border-border pb-2.5 last:border-0 last:pb-0">
      <span className="text-[12.5px] text-muted-foreground">{label}</span>
      <span className="num text-[15px]" style={{ color: tone }}>
        {value}
      </span>
    </div>
  );
}