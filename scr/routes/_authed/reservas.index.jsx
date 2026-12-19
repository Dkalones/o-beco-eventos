import db from "@/api/base44Client";

import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Loader2, Plus, Search } from "lucide-react";

import PageHeader from "@/components/PageHeader";
import ReservationDialog from "@/components/ReservationDialog";
import StatusPill from "@/components/StatusPill";
import EmptyState from "@/components/EmptyState";
import { STATUS, STATUS_KEYS } from "@/lib/booking";
import { brl, durationLabel, parseDay, timeLabel } from "@/lib/format";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/reservas/")({
  head: () => ({ meta: [{ title: "Reservas · OBECO Eventos" }] }),
  component: ReservationsPage,
});

function ReservationsPage() {
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const result = await db.entities.Reservation.filter(status ? { status } : {}, {
      sort: "-date",
      limit: 200,
    });
    setItems(result.items ?? result);
    setLoading(false);
  }, [status]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = items.filter((item) =>
    `${item.title} ${item.client_name || ""} ${item.space_name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <PageHeader
        eyebrow="Reservas e eventos"
        title="Reservas"
        description="Todos os eventos cadastrados, com data, espaço e situação."
        action={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.9)] transition-transform hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Nova reserva
          </button>
        }
      />

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar evento, cliente ou espaço"
            className="pl-9"
          />
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStatus("")}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
              status === ""
                ? "border-[#0F172A] bg-[#0F172A] text-white"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            Todas
          </button>
          {STATUS_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatus(key)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors",
                status === key
                  ? "border-[#0F172A] bg-[#0F172A] text-white"
                  : "border-border bg-card text-muted-foreground",
              )}
            >
              {STATUS[key].label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-card py-20">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Plus}
            title="Nenhuma reserva encontrada"
            description="Crie a primeira reserva ou ajuste os filtros de busca."
          />
        ) : (
          <div className="space-y-2.5">
            {filtered.map((item) => (
              <Link
                key={item.id}
                to="/reservas/$reservationId"
                params={{ reservationId: item.id }}
                className="surface group flex items-center gap-3.5 p-3.5 transition-shadow hover:shadow-[0_2px_4px_rgba(15,23,42,0.05),0_22px_44px_-30px_rgba(15,23,42,0.45)]"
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
                      style={{ background: item.space_color || "#2563EB" }}
                    />
                    <p className="truncate text-[14px] font-semibold text-foreground">{item.title}</p>
                  </div>
                  <p className="mt-1 truncate text-[12px] text-muted-foreground">
                    {item.space_name} · {timeLabel(item.start_time)}–{timeLabel(item.end_time)} ·{" "}
                    {durationLabel(item.start_time, item.end_time)} · {item.guests || 0} convidados
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <StatusPill status={item.status} />
                    <span className="truncate text-[11.5px] text-muted-foreground">
                      {item.client_name || "Sem cliente"}
                    </span>
                  </div>
                </div>

                <div className="hidden shrink-0 text-right sm:block">
                  <p className="num text-[12px] text-muted-foreground">{Number(item.price) > 0 ? brl(item.price) : "Preço a definir"}</p>
                </div>

                <ChevronRight
                  className="h-4 w-4 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5"
                  strokeWidth={1.8}
                />
              </Link>
            ))}
          </div>
        )}
      </div>

      <ReservationDialog open={open} onOpenChange={setOpen} onSaved={load} />
    </div>
  );
}