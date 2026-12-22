import db from "@/api/base44Client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  AlertTriangle,
  CalendarOff,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Loader2,
  Plus,
  SlidersHorizontal,
} from "lucide-react";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import BlockDateDialog from "@/components/calendar/BlockDateDialog";
import CalendarFilters from "@/components/calendar/CalendarFilters";
import MonthView from "@/components/calendar/MonthView";
import TimeGridView from "@/components/calendar/TimeGridView";
import PageHeader from "@/components/PageHeader";
import ReservationDialog from "@/components/ReservationDialog";
import {
  addDays,
  addMonths,
  fmtDayShort,
  fmtLongDay,
  monthLabel,
  parseDay,
  startOfMonth,
  startOfWeek,
  toISODay,
  todayISO,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { useDashboardData } from "@/hooks/useDashboardData";

export const Route = createFileRoute("/_authed/agenda")({
  validateSearch: (search) => ({ novo: search.novo, data: search.data }),
  head: () => ({ meta: [{ title: "Agenda · OBECO Eventos" }] }),
  component: AgendaPage,
});

const VIEWS = [
  { key: "mes", label: "Mês" },
  { key: "semana", label: "Semana" },
  { key: "dia", label: "Dia" },
];

const NavButton = ({ onClick, label, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-colors hover:text-foreground"
  >
    {children}
  </button>
);

function AgendaPage() {
  const dashboard = useDashboardData();
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [view, setView] = useState("mes");
  const [cursor, setCursor] = useState(() => parseDay(todayISO()));
  const [hiddenSpaces, setHiddenSpaces] = useState({});
  const [hiddenStatuses, setHiddenStatuses] = useState({});
  const [spaces, setSpaces] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, date: null });
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [blockOpen, setBlockOpen] = useState(false);

  const range = useMemo(() => {
    if (view === "mes") {
      const start = startOfWeek(startOfMonth(cursor));
      return { start, end: addDays(start, 41) };
    }
    if (view === "semana") {
      const start = startOfWeek(cursor);
      return { start, end: addDays(start, 6) };
    }
    return { start: cursor, end: cursor };
  }, [view, cursor]);

  const load = useCallback(async () => {
    setLoading(true);
    const [list, spaceList] = await Promise.all([
      db.entities.Reservation.filter(
        { date: { $gte: toISODay(range.start), $lte: toISODay(range.end) } },
        { sort: "start_time", limit: 300 },
      ),
      db.entities.Space.list({ sort: "name", limit: 100 }),
    ]);
    setReservations(list.items ?? list);
    setSpaces(spaceList.items ?? spaceList);
    setLoading(false);
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (search.novo) {
      setDialog({ open: true, date: search.data || todayISO() });
      navigate({ to: "/agenda", search: {}, replace: true });
    }
  }, [search.novo, search.data, navigate]);

  const visible = reservations.filter((item) => {
    const occupiedSpaceIds = item.space_ids?.length ? item.space_ids : [item.space_id].filter(Boolean);
    // Reservas sem espaço vinculado também devem aparecer na agenda.
    // Eventos importados podem estar com space_ids vazio até a definição do espaço.
    return (!occupiedSpaceIds.length || occupiedSpaceIds.some((id) => !hiddenSpaces[id])) && !hiddenStatuses[item.status];
  });

  const activeFilters =
    Object.values(hiddenSpaces).filter(Boolean).length +
    Object.values(hiddenStatuses).filter(Boolean).length;

  const shift = (direction, big = false) => {
    if (view === "mes") setCursor(addMonths(cursor, direction * (big ? 12 : 1)));
    else if (view === "semana") setCursor(addDays(cursor, direction * 7 * (big ? 4 : 1)));
    else setCursor(addDays(cursor, direction * (big ? 7 : 1)));
  };

  const label =
    view === "mes"
      ? monthLabel(cursor)
      : view === "semana"
        ? `${fmtDayShort(toISODay(range.start))} – ${fmtDayShort(toISODay(range.end))}`
        : fmtLongDay(toISODay(cursor));

  const days =
    view === "semana"
      ? Array.from({ length: 7 }, (_, i) => addDays(range.start, i))
      : [cursor];

  return (
    <div className="mx-auto w-full max-w-[1320px] px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <PageHeader
        eyebrow="Calendário de reservas"
        title="Agenda"
        description="Datas disponíveis, reservadas e bloqueadas por espaço. Clique em um dia para reservar."
        action={
          <button
            type="button"
            onClick={() => setDialog({ open: true, date: todayISO() })}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.9)] transition-transform hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Nova reserva
          </button>
        }
      />

      {dashboard.conflicts.length > 0 && (
        <section className="mt-5 overflow-hidden rounded-2xl border border-[#FECACA] bg-white">
          <div className="flex items-center gap-3 border-b border-[#FEE2E2] bg-[#FFF7F7] px-4 py-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#B91C1C]">
              <AlertTriangle className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[13px] font-bold text-[#7F1D1D]">Reservas com conflito</h2>
              <p className="text-[11.5px] text-[#991B1B]">{dashboard.conflicts.length} conflito(s) identificado(s). Abra uma reserva para ajustar o horário.</p>
            </div>
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {dashboard.conflicts.map((conflict) => (
              <AgendaConflict key={`${conflict.a.id}-${conflict.b.id}`} conflict={conflict} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-6 min-w-0">
          <div className="flex flex-col gap-3 pb-3 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-1.5">
              <NavButton onClick={() => shift(-1, true)} label="Anterior (salto)">
                <ChevronsLeft className="h-4 w-4" strokeWidth={2} />
              </NavButton>
              <NavButton onClick={() => shift(-1)} label="Anterior">
                <ChevronLeft className="h-4 w-4" strokeWidth={2} />
              </NavButton>
              <NavButton onClick={() => shift(1)} label="Próximo">
                <ChevronRight className="h-4 w-4" strokeWidth={2} />
              </NavButton>
              <NavButton onClick={() => shift(1, true)} label="Próximo (salto)">
                <ChevronsRight className="h-4 w-4" strokeWidth={2} />
              </NavButton>
              <button
                type="button"
                onClick={() => setCursor(parseDay(todayISO()))}
                className="ml-1 h-9 rounded-lg border border-border bg-card px-3 text-[11.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                Hoje
              </button>
            </div>

            <h2 className="font-display order-first text-center text-[22px] font-semibold tracking-tight text-foreground first-letter:uppercase md:order-none md:text-[26px]">
              {label}
            </h2>

            <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
              <div className="flex items-center gap-1 rounded-xl border border-border bg-card p-1">
                {VIEWS.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setView(item.key)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-[12.5px] font-semibold transition-colors",
                      view === item.key
                        ? "bg-[#0F172A] text-white"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <Popover open={filtersOpen} onOpenChange={setFiltersOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className={cn(
                      "inline-flex h-[38px] items-center gap-1.5 rounded-xl border px-3 text-[12.5px] font-semibold transition-colors",
                      activeFilters > 0
                        ? "border-[#2563EB] bg-[#EFF6FF] text-[#2563EB]"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <SlidersHorizontal className="h-3.5 w-3.5" strokeWidth={2.2} />
                    Filtrar
                    {activeFilters > 0 ? (
                      <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2563EB] px-1 text-[10px] font-bold text-white">
                        {activeFilters}
                      </span>
                    ) : null}
                  </button>
                </PopoverTrigger>
                <PopoverContent
                  align="end"
                  className="w-[252px] border-0 bg-transparent p-0 shadow-none"
                >
                  <CalendarFilters
                    spaces={spaces}
                    hiddenSpaces={hiddenSpaces}
                    onToggleSpace={(id) =>
                      setHiddenSpaces((prev) => ({ ...prev, [id]: !prev[id] }))
                    }
                    hiddenStatuses={hiddenStatuses}
                    onToggleStatus={(key) =>
                      setHiddenStatuses((prev) => ({ ...prev, [key]: !prev[key] }))
                    }
                  />
                </PopoverContent>
              </Popover>

              <button
                type="button"
                onClick={() => setBlockOpen(true)}
                className="inline-flex h-[38px] items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-[12.5px] font-semibold text-muted-foreground transition-colors hover:text-foreground"
              >
                <CalendarOff className="h-3.5 w-3.5" strokeWidth={2.2} />
                Bloquear data
              </button>
            </div>
          </div>

          <div className="relative">
            {loading ? (
              <div className="flex items-center justify-center rounded-2xl border border-border bg-card py-24">
                <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
              </div>
            ) : view === "mes" ? (
              <MonthView
                monthDate={cursor}
                reservations={visible}
                onSelectDay={(iso) => setDialog({ open: true, date: iso })}
                onOpenReservation={(id) =>
                  navigate({ to: "/reservas/$reservationId", params: { reservationId: id } })
                }
              />
            ) : (
              <div className={view === "semana" ? "overflow-x-auto" : ""}>
                <div className={view === "semana" ? "min-w-[640px]" : ""}>
                  <TimeGridView
                    days={days}
                    reservations={visible}
                    onSelectSlot={(iso, hour) => setDialog({ open: true, date: iso, start: hour })}
                    onOpenReservation={(id) =>
                      navigate({ to: "/reservas/$reservationId", params: { reservationId: id } })
                    }
                  />
                </div>
              </div>
            )}
          </div>
      </section>

      <ReservationDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        defaultDate={dialog.date}
        defaultStart={dialog.start}
        onSaved={load}
      />

      <BlockDateDialog
        open={blockOpen}
        onOpenChange={setBlockOpen}
        spaces={spaces}
        defaultDate={toISODay(cursor)}
        onSaved={load}
      />
    </div>
  );
}
function AgendaConflict({ conflict }) {
  return (
    <div className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-[11.5px] font-bold text-foreground">{fmtLongDay(conflict.date)} · {conflict.space_name}</p>
        <p className="mt-1 text-[11px] text-muted-foreground">
          {conflict.a.title} ({conflict.a.start_time}–{conflict.a.end_time}) <span className="font-bold text-[#B91C1C]">×</span> {conflict.b.title} ({conflict.b.start_time}–{conflict.b.end_time})
        </p>
      </div>
      <div className="flex shrink-0 gap-2">
        <a href={`/reservas/${conflict.a.id}`} className="rounded-lg border border-[#FECACA] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#991B1B] hover:bg-[#FEF2F2]">Corrigir 1</a>
        <a href={`/reservas/${conflict.b.id}`} className="rounded-lg border border-[#FECACA] px-2.5 py-1.5 text-[10.5px] font-semibold text-[#991B1B] hover:bg-[#FEF2F2]">Corrigir 2</a>
      </div>
    </div>
  );
}
