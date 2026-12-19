import db from "@/api/base44Client";

import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronDown, Loader2, Plus, Search, Users } from "lucide-react";

import PageHeader from "@/components/PageHeader";
import ClientDialog from "@/components/ClientDialog";
import EmptyState from "@/components/EmptyState";
import StatusPill from "@/components/StatusPill";
import { brl, fmtDay, initials } from "@/lib/format";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authed/clientes")({
  head: () => ({ meta: [{ title: "Clientes · OBECO Eventos" }] }),
  component: ClientsPage,
});

function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(null);
  const [dialog, setDialog] = useState({ open: false, client: null });

  const load = useCallback(async () => {
    setLoading(true);
    const [clientList, reservationList] = await Promise.all([
      db.entities.Client.list({ sort: "name", limit: 300 }),
      db.entities.Reservation.list({ sort: "-date", limit: 500 }),
    ]);
    setClients(clientList.items ?? clientList);
    setReservations(reservationList.items ?? reservationList);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = clients.filter((client) =>
    `${client.name} ${client.phone || ""} ${client.email || ""}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <PageHeader
        eyebrow="Cadastro"
        title="Clientes"
        description="Contatos, histórico de reservas e valores contratados."
        action={
          <button
            type="button"
            onClick={() => setDialog({ open: true, client: null })}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.9)] transition-transform hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Novo cliente
          </button>
        }
      />

      <div className="relative mt-6 sm:max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Buscar cliente"
          className="pl-9"
        />
      </div>

      <div className="mt-4">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-card py-20">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Nenhum cliente cadastrado"
            description="Cadastre os clientes para acompanhar o histórico de eventos de cada um."
            action={
              <button
                type="button"
                onClick={() => setDialog({ open: true, client: null })}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-[12.5px] font-semibold text-white"
              >
                Novo cliente
              </button>
            }
          />
        ) : (
          <div className="space-y-2">
            {filtered.map((client) => {
              const history = reservations.filter(
                (item) => item.client_id === client.id || (!item.client_id && item.client_name === client.name),
              );
              const isOpen = expanded === client.id;
              return (
                <div key={client.id} className="surface overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setExpanded(isOpen ? null : client.id)}
                    className="flex w-full items-center gap-3 p-3.5 text-left"
                  >
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[11.5px] font-semibold text-[#1D4ED8]">
                      {initials(client.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold text-foreground">{client.name}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">
                        {[client.phone, client.email].filter(Boolean).join(" · ") || "Sem contato"}
                      </p>
                    </div>
                    <span className="hidden shrink-0 text-[11.5px] text-muted-foreground sm:block">
                      {history.length} reserva{history.length === 1 ? "" : "s"}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      strokeWidth={2}
                    />
                  </button>

                  {isOpen ? (
                    <div className="border-t border-border bg-[#F8FAFC] px-3.5 py-3">
                      {history.length === 0 ? (
                        <p className="py-2 text-[12.5px] text-muted-foreground">
                          Nenhuma reserva registrada para este cliente.
                        </p>
                      ) : (
                        <div className="divide-y divide-border">
                          {history.map((item) => (
                            <Link
                              key={item.id}
                              to="/reservas/$reservationId"
                              params={{ reservationId: item.id }}
                              className="flex items-center justify-between gap-2 py-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-[12.5px] font-medium text-foreground">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  {fmtDay(item.date)} · {item.space_name}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2">
                                <span className="num text-[12px] text-foreground">{brl(item.price)}</span>
                                <StatusPill status={item.status} />
                              </div>
                            </Link>
                          ))}
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={() => setDialog({ open: true, client })}
                        className="mt-3 text-[12px] font-semibold text-[#2563EB] hover:underline"
                      >
                        Editar cliente
                      </button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ClientDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        client={dialog.client}
        onSaved={load}
      />
    </div>
  );
}