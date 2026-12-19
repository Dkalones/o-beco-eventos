import db from "@/api/base44Client";

import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  Clock,
  Copy,
  FileDown,
  Loader2,
  MapPin,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { saveReservation } from "@/lib/server-fns";
import { useReservationDetail } from "@/hooks/useReservationDetail";
import FinancialSummary from "@/components/reservation/FinancialSummary";
import BudgetSection from "@/components/reservation/BudgetSection";
import ExpensesSection from "@/components/reservation/ExpensesSection";
import PaymentsSection from "@/components/reservation/PaymentsSection";
import ReservationDialog from "@/components/ReservationDialog";
import DuplicateDialog from "@/components/reservation/DuplicateDialog";
import StatusPill from "@/components/StatusPill";
import { STATUS, STATUS_KEYS } from "@/lib/booking";
import { buildQuoteMessage, downloadQuotePdf, whatsappUrl } from "@/lib/quotePdf";
import { brl, durationLabel, fmtDay, fmtLongDay, timeLabel } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_authed/reservas/$reservationId")({
  head: () => ({ meta: [{ title: "Reserva · OBECO Eventos" }] }),
  component: ReservationDetailPage,
});

function ReservationDetailPage() {
  const { reservationId } = Route.useParams();
  const navigate = useNavigate();
  const save = saveReservation;
  const { loading, missing, reservation, budget, expenses, payments, reload } =
    useReservationDetail(reservationId);
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (missing || !reservation) {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 py-20 text-center">
        <p className="font-display text-[22px] text-foreground">Reserva não encontrada</p>
        <p className="mt-2 text-[13px] text-muted-foreground">
          Ela pode ter sido excluída ou você não tem acesso a ela.
        </p>
        <Link
          to="/reservas"
          className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2563EB] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar para reservas
        </Link>
      </div>
    );
  }

  const budgetTotal = budget.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0),
    0,
  );
  const expensesTotal = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const paymentsTotal = payments.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const pending = (Number(reservation.price) || 0) - paymentsTotal;

  const changeStatus = async (status) => {
    setBusy(true);
    const result = await save({
      data: {
        id: reservation.id,
        title: reservation.title,
        event_type: reservation.event_type,
        space_id: reservation.space_id,
        space_ids: reservation.space_ids?.length ? reservation.space_ids : [reservation.space_id].filter(Boolean),
        client_id: reservation.client_id,
        client_name: reservation.client_name,
        client_phone: reservation.client_phone,
        date: reservation.date,
        start_time: reservation.start_time,
        end_time: reservation.end_time,
        guests: Number(reservation.guests) || 0,
        status,
        services: reservation.services || [],
        price: Number(reservation.price) || 0,
        due_date: reservation.due_date || "",
        margin: Number(reservation.margin) || 0,
        notes: reservation.notes || "",
      },
    });
    setBusy(false);
    if (result.ok) reload();
    else toast.error(result.error);
  };

  const remove = async () => {
    setBusy(true);
    await Promise.all([
      db.entities.BudgetItem.deleteMany({ reservation_id: reservation.id }),
      db.entities.Expense.deleteMany({ reservation_id: reservation.id }),
      db.entities.Payment.deleteMany({ reservation_id: reservation.id }),
    ]);
    await db.entities.Reservation.delete(reservation.id);
    setBusy(false);
    navigate({ to: "/reservas" });
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <Link
        to="/reservas"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
        Reservas
      </Link>

      <header className="rise mt-3 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={reservation.status} />
            <span className="text-[11.5px] text-muted-foreground">{reservation.event_type}</span>
          </div>
          <h1 className="font-display mt-2 text-[26px] font-semibold leading-tight tracking-tight text-foreground md:text-[32px]">
            {reservation.title}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12.5px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" strokeWidth={1.9} />
              {fmtLongDay(reservation.date)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" strokeWidth={1.9} />
              {timeLabel(reservation.start_time)}–{timeLabel(reservation.end_time)} ·{" "}
              {durationLabel(reservation.start_time, reservation.end_time)}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" strokeWidth={1.9} />
              {reservation.space_name || "Espaço"}
            </span>
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" strokeWidth={1.9} />
              {reservation.guests || 0} convidados
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={reservation.status} onValueChange={changeStatus} disabled={busy}>
            <SelectTrigger className="h-10 w-[190px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_KEYS.map((key) => (
                <SelectItem key={key} value={key}>
                  {STATUS[key].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            type="button"
            variant="outline"
            onClick={() => downloadQuotePdf(reservation, paymentsTotal)}
          >
            <FileDown className="mr-1.5 h-3.5 w-3.5" strokeWidth={2} />
            Orçamento
          </Button>
          {reservation.client_phone ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                window.open(
                  whatsappUrl(
                    reservation.client_phone,
                    buildQuoteMessage(reservation, paymentsTotal),
                  ),
                  "_blank",
                  "noopener,noreferrer",
                )
              }
            >
              <MessageCircle className="mr-1.5 h-3.5 w-3.5" strokeWidth={2} />
              WhatsApp
            </Button>
          ) : null}
          <Button type="button" variant="outline" onClick={() => setDuplicateOpen(true)}>
            <Copy className="mr-1.5 h-3.5 w-3.5" strokeWidth={2} />
            Duplicar
          </Button>
          <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
            <Pencil className="mr-1.5 h-3.5 w-3.5" strokeWidth={2} />
            Editar
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => setDeleteOpen(true)}
            className="text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
          >
            <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
          </Button>
        </div>
      </header>

      <div className="mt-6">
        <FinancialSummary
          price={Number(reservation.price) || 0}
          budgetTotal={budgetTotal}
          expensesTotal={expensesTotal}
          paymentsTotal={paymentsTotal}
          guests={Number(reservation.guests) || 0}
        />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <BudgetSection reservation={reservation} items={budget} onChange={reload} />
        </div>

        <section className="surface p-5">
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-foreground">
            Cliente e detalhes
          </h2>
          <div className="mt-3 space-y-3 text-[13px]">
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Cliente
              </p>
              <p className="mt-1 text-foreground">{reservation.client_name || "Sem cadastro"}</p>
              {reservation.client_phone ? (
                <a
                  href={`tel:${reservation.client_phone}`}
                  className="mt-1 inline-flex items-center gap-1.5 text-[12.5px] text-[#2563EB]"
                >
                  <Phone className="h-3.5 w-3.5" strokeWidth={1.9} />
                  {reservation.client_phone}
                </a>
              ) : null}
            </div>

            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Serviços
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {(reservation.services || []).length > 0 ? (
                  reservation.services.map((service) => (
                    <span
                      key={service}
                      className="rounded-full bg-[#EFF6FF] px-2.5 py-1 text-[11.5px] font-medium text-[#1D4ED8]"
                    >
                      {service}
                    </span>
                  ))
                ) : (
                  <span className="text-[12px] text-muted-foreground">Nenhum serviço marcado</span>
                )}
              </div>
            </div>

            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Observações
              </p>
              <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-muted-foreground">
                {reservation.notes || "Sem observações."}
              </p>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] p-3">
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                {Number(reservation.price) > 0 ? "Valor definido para o evento" : "Valor a definir"}
              </p>
              <p className="num mt-1 text-[18px] text-[#2563EB]">{Number(reservation.price) > 0 ? brl(reservation.price) : "A calcular"}</p>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                O preço será calculado no orçamento após o lançamento dos custos.
              </p>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <ExpensesSection reservationId={reservation.id} items={expenses} expectedBudgetTotal={budgetTotal} onChange={reload} />
        <PaymentsSection
          reservationId={reservation.id}
          items={payments}
          pending={pending}
          price={Number(reservation.price) || 0}
          onChange={reload}
        />
      </div>

      <ReservationDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        reservation={reservation}
        onSaved={reload}
      />

      <DuplicateDialog
        open={duplicateOpen}
        onOpenChange={setDuplicateOpen}
        reservation={reservation}
        budget={budget}
        onDuplicated={(id) =>
          navigate({ to: "/reservas/$reservationId", params: { reservationId: id } })
        }
      />

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-display text-[19px] tracking-tight">
              Excluir reserva?
            </DialogTitle>
          </DialogHeader>
          <p className="text-[13px] text-muted-foreground">
            O orçamento, as despesas e os pagamentos vinculados a este evento também serão removidos.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={busy}
              onClick={remove}
              className="bg-[#DC2626] hover:bg-[#B91C1C]"
            >
              Excluir
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}