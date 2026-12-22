import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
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
  const [selectedWeekDay, setSelectedWeekDay] = useState(todayISO());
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
        <section className="mt-5 overflow-hidden rounded-2xl border border-[#FECACA] bg-white shadow-[0_8px_28px_-22px_rgba(127,29,29,0.45)]">
          <div className="flex flex-col gap-3 border-b border-[#FEE2E2] bg-[#FFF7F7] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex min-w-0 items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#B91C1C]">
                <AlertTriangle className="h-5 w-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-[14px] font-bold text-[#7F1D1D]">Conflitos de horário</h2>
                  <span className="rounded-full bg-[#B91C1C] px-2 py-0.5 text-[10px] font-bold text-white">
                    {data.conflicts.length} {data.conflicts.length === 1 ? "conflito" : "conflitos"}
                  </span>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-[#991B1B]">
                  Duas ou mais reservas ocupam o mesmo espaço em períodos que se cruzam. Revise os horários antes de confirmar a agenda.
                </p>
              </div>
            </div>
            <Link to="/agenda" className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg border border-[#FECACA] bg-white px-3 text-[11.5px] font-semibold text-[#991B1B] transition-colors hover:bg-[#FEF2F2] sm:self-center">
              Ver agenda completa <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {data.conflicts.map((conflict) => (
              <ConflictCard key={`${conflict.a.id}-${conflict.b.id}`} conflict={conflict} />
            ))}
          </div>
        </section>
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

        <div className="surface flex flex-col p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="eyebrow">Agenda da semana</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Próximos 7 dias · selecione um dia</p>
            </div>
            <Link to="/agenda" className="text-[11.5px] font-semibold text-[#2563EB] hover:underline">Calendário</Link>
          </div>
          <div className="mt-4 grid grid-cols-7 gap-1.5">
            {Array.from({ length: 7 }).map((_, i) => {
              const day = new Date(today);
              day.setDate(day.getDate() + i);
              const iso = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
              const count = data.weekly.filter((u) => u.date === iso).length;
              const active = selectedWeekDay === iso;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedWeekDay(iso)}
                  aria-pressed={active}
                  className={`flex min-w-0 flex-col items-center gap-1 rounded-xl py-2 transition-colors ${active ? "bg-[#0F172A] text-white shadow-sm" : "bg-[#F1F5F9] text-foreground hover:bg-[#E2E8F0]"}`}
                >
                  <span className="text-[9px] font-semibold uppercase tracking-[0.04em] opacity-75">{fmtWeekday(iso)}</span>
                  <span className="num text-[13px]">{day.getDate()}</span>
                  <span className={`min-h-[15px] rounded-full px-1.5 text-[9px] font-bold ${count ? (active ? "bg-white/15 text-white" : "bg-[#DBEAFE] text-[#1D4ED8]") : "text-transparent"}`}>{count || "—"}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 min-h-[112px]">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[12px] font-semibold text-foreground">{selectedWeekDay === todayISO() ? "Hoje" : fmtLongDay(selectedWeekDay)}</p>
              <span className="text-[10.5px] text-muted-foreground">{data.weekly.filter((u) => u.date === selectedWeekDay).length} evento(s)</span>
            </div>
            {data.loading ? (
              <p className="rounded-xl bg-[#F8FAFC] px-3 py-4 text-center text-[11px] text-muted-foreground">Carregando agenda…</p>
            ) : data.weekly.filter((u) => u.date === selectedWeekDay).length ? (
              <div className="space-y-1.5">
                {data.weekly.filter((u) => u.date === selectedWeekDay).map((item) => (
                  <Link
                    key={item.id}
                    to="/reservas/$reservationId"
                    params={{ reservationId: item.id }}
                    className="flex items-center gap-2.5 rounded-xl bg-[#F8FAFC] px-3 py-2.5 transition-colors hover:bg-[#EFF6FF]"
                  >
                    <span className="h-8 w-1 shrink-0 rounded-full" style={{ background: item.space_color }} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[11.5px] font-semibold text-foreground">{item.title}</span>
                      <span className="mt-0.5 block truncate text-[10px] text-muted-foreground">{timeLabel(item.start_time)}–{timeLabel(item.end_time)} · {item.space_name || "Espaço a definir"} · {item.guests || 0} convidados</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-border px-3 py-4 text-center text-[11px] text-muted-foreground">Nenhum evento neste dia.</p>
            )}
          </div>
          <Link to="/agenda" search={{ data: selectedWeekDay }} className="mt-3 inline-flex items-center gap-1 self-start text-[12px] font-semibold text-[#2563EB] hover:underline">
            Abrir este dia na agenda <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}

function ConflictCard({ conflict }) {
  const startA = toMinutes(conflict.a.start_time);
  const endA = toMinutes(conflict.a.end_time);
  const startB = toMinutes(conflict.b.start_time);
  const endB = toMinutes(conflict.b.end_time);
  const overlapStart = Math.max(startA, startB);
  const overlapEnd = Math.min(endA, endB);
  const hasOverlap = Number.isFinite(overlapStart) && Number.isFinite(overlapEnd) && overlapEnd > overlapStart;
  const overlapMinutes = hasOverlap ? overlapEnd - overlapStart : 0;

  return (
    <div className="px-4 py-4 sm:px-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[12px] font-bold text-foreground">{fmtLongDay(conflict.date)}</p>
          <p className="mt-0.5 text-[11px] text-muted-foreground">{conflict.space_name}</p>
        </div>
        {hasOverlap ? (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#FEF2F2] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#B91C1C]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#DC2626]" />
            Choque entre {minutesLabel(overlapStart)} e {minutesLabel(overlapEnd)} ({overlapMinutes} min)
          </span>
        ) : (
          <span className="rounded-lg bg-[#FEF2F2] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#B91C1C]">Horários incompatíveis</span>
        )}
      </div>
      <div className="grid gap-2 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
        <ConflictReservation reservation={conflict.a} label="Reserva 1" />
        <div className="flex items-center justify-center py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#B91C1C] md:px-1">
          <span className="rounded-full border border-[#FECACA] bg-[#FFF7F7] px-2.5 py-1">×</span>
        </div>
        <ConflictReservation reservation={conflict.b} label="Reserva 2" />
      </div>
    </div>
  );
}

function ConflictReservation({ reservation, label }) {
  return (
    <Link
      to="/reservas/$reservationId"
      params={{ reservationId: reservation.id }}
      className="group flex min-w-0 items-center justify-between gap-3 rounded-xl border border-border bg-[#F8FAFC] px-3.5 py-3 transition-colors hover:border-[#FCA5A5] hover:bg-[#FFF7F7]"
    >
      <div className="min-w-0">
        <p className="text-[9px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-[13px] font-semibold text-foreground">{reservation.title}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {timeLabel(reservation.start_time)} – {timeLabel(reservation.end_time)}
        </p>
      </div>
      <span className="shrink-0 text-[10.5px] font-semibold text-[#2563EB] group-hover:underline">Corrigir <ChevronRight className="inline h-3 w-3" /></span>
    </Link>
  );
}

function toMinutes(value) {
  if (!value || typeof value !== "string") return NaN;
  const [hours, minutes] = value.split(":").map(Number);
  return Number.isFinite(hours) && Number.isFinite(minutes) ? hours * 60 + minutes : NaN;
}

function minutesLabel(value) {
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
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