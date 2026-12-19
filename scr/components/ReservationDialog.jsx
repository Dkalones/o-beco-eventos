import db from "@/api/base44Client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { saveReservation } from "@/lib/server-fns";
import {
  BLOCKING_STATUSES,
  EVENT_TYPES,
  SERVICE_OPTIONS,
  STATUS,
  STATUS_KEYS,
} from "@/lib/booking";
import { fmtDay, timeLabel, todayISO } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EMPTY = {
  title: "",
  event_type: EVENT_TYPES[0],
  space_id: "",
  client_id: "",
  client_name: "",
  client_phone: "",
  date: todayISO(),
  start_time: "18:00",
  end_time: "23:00",
  guests: 50,
  status: "pre_reserva",
  services: [],
  price: "",
  due_date: "",
  notes: "",
};

export default function ReservationDialog({
  open,
  onOpenChange,
  reservation,
  defaultDate,
  defaultStart,
  onSaved,
}) {
  const save = saveReservation;
  const [form, setForm] = useState(EMPTY);
  const [spaces, setSpaces] = useState([]);
  const [clients, setClients] = useState([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [busySlots, setBusySlots] = useState([]);

  useEffect(() => {
    if (!open) return;
    setError("");
    setForm(
      reservation
        ? {
            title: reservation.title || "",
            event_type: reservation.event_type || EVENT_TYPES[0],
            space_id: reservation.space_id || "",
            client_id: reservation.client_id || "",
            client_name: reservation.client_name || "",
            client_phone: reservation.client_phone || "",
            date: reservation.date || todayISO(),
            start_time: String(reservation.start_time || "18:00").slice(0, 5),
            end_time: String(reservation.end_time || "23:00").slice(0, 5),
            guests: reservation.guests || 0,
            status: reservation.status || "pre_reserva",
            services: reservation.services || [],
            price: reservation.price || "",
            due_date: reservation.due_date || "",
            notes: reservation.notes || "",
          }
        : {
            ...EMPTY,
            date: defaultDate || todayISO(),
            ...(defaultStart ? { start_time: defaultStart } : {}),
          },
    );
    Promise.all([
      db.entities.Space.list({ sort: "name", limit: 100 }),
      db.entities.Client.list({ sort: "name", limit: 200 }),
    ]).then(([spaceList, clientList]) => {
      setSpaces(spaceList.items ?? spaceList);
      setClients(clientList.items ?? clientList);
    });
  }, [open, reservation, defaultDate, defaultStart]);

  // Events already booked in this space on this day, so several events per day are easy to fit.
  useEffect(() => {
    if (!open || !form.space_id || !form.date) {
      setBusySlots([]);
      return;
    }
    let cancelled = false;
    db.entities.Reservation.filter(
      { space_id: form.space_id, date: form.date },
      { limit: 50, sort: "start_time" },
    )
      .then((result) => {
        if (cancelled) return;
        const list = (result.items ?? result).filter(
          (item) => item.id !== reservation?.id && BLOCKING_STATUSES.includes(item.status),
        );
        setBusySlots(list);
      })
      .catch(() => setBusySlots([]));
    return () => {
      cancelled = true;
    };
  }, [open, form.space_id, form.date, reservation?.id]);

  const update = (patch) => setForm((prev) => ({ ...prev, ...patch }));

  const pickClient = (clientId) => {
    const client = clients.find((c) => c.id === clientId);
    update({
      client_id: clientId === "none" ? "" : clientId,
      client_name: client?.name || form.client_name,
      client_phone: client?.phone || form.client_phone,
    });
  };

  const toggleService = (service) =>
    update({
      services: form.services.includes(service)
        ? form.services.filter((s) => s !== service)
        : [...form.services, service],
    });

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!form.space_id) {
      setError("Escolha o espaço da reserva.");
      return;
    }
    if (form.end_time === form.start_time) {
      setError("O horário de término precisa ser diferente do início.");
      return;
    }
    setSaving(true);
    try {
      const result = await save({
        data: {
          id: reservation?.id,
          title: form.title.trim(),
          event_type: form.event_type,
          space_id: form.space_id,
          client_id: form.client_id,
          client_name: form.client_name.trim(),
          client_phone: form.client_phone.trim(),
          date: form.date,
          start_time: form.start_time,
          end_time: form.end_time,
          guests: Number(form.guests) || 0,
          status: form.status,
          services: form.services,
          price: Number(form.price) || 0,
          due_date: form.due_date || "",
          margin: Number(reservation?.margin) || 30,
          notes: form.notes,
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
      toast.success(reservation ? "Reserva atualizada." : "Reserva criada.");
      onSaved?.(result.reservation);
    } catch (e) {
      setError(e?.message || "Não foi possível salvar a reserva.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[20px] tracking-tight">
            {reservation ? "Editar reserva" : "Nova reserva"}
          </DialogTitle>
          <DialogDescription>
            {reservation
              ? "Atualize os dados do evento. A agenda é conferida ao salvar."
              : "O sistema bloqueia dois eventos no mesmo espaço e horário."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4 pt-1">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label className="field-label">Nome do evento</Label>
              <Input
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                placeholder="Casamento, aniversário, confraternização..."
                required
                minLength={2}
              />
            </div>

            <div>
              <Label className="field-label">Espaço</Label>
              <Select value={form.space_id} onValueChange={(v) => update({ space_id: v })}>
                <SelectTrigger>
                  <SelectValue placeholder="Escolher espaço" />
                </SelectTrigger>
                <SelectContent>
                  {spaces.map((space) => (
                    <SelectItem key={space.id} value={space.id}>
                      {space.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="field-label">Tipo de evento</Label>
              <Select value={form.event_type} onValueChange={(v) => update({ event_type: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {EVENT_TYPES.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="field-label">Cliente cadastrado</Label>
              <Select value={form.client_id || "none"} onValueChange={pickClient}>
                <SelectTrigger>
                  <SelectValue placeholder="Sem cadastro" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Sem cadastro</SelectItem>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="field-label">Nome do contato</Label>
              <Input
                value={form.client_name}
                onChange={(e) => update({ client_name: e.target.value })}
                placeholder="Quem contratou"
              />
            </div>

            <div>
              <Label className="field-label">Telefone</Label>
              <Input
                value={form.client_phone}
                onChange={(e) => update({ client_phone: e.target.value })}
                placeholder="(00) 00000-0000"
              />
            </div>

            <div>
              <Label className="field-label">Convidados</Label>
              <Input
                type="number"
                min="0"
                value={form.guests}
                onChange={(e) => update({ guests: e.target.value })}
              />
            </div>

            <div>
              <Label className="field-label">Data</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => update({ date: e.target.value })}
                required
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="field-label">Início</Label>
                <Input
                  type="time"
                  value={form.start_time}
                  onChange={(e) => update({ start_time: e.target.value })}
                  required
                />
              </div>
              <div>
                <Label className="field-label">Término</Label>
                <Input
                  type="time"
                  value={form.end_time}
                  onChange={(e) => update({ end_time: e.target.value })}
                  required
                />
              </div>
            </div>

            <div>
              <Label className="field-label">Situação</Label>
              <Select value={form.status} onValueChange={(v) => update({ status: v })}>
                <SelectTrigger>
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
            </div>

            <div>
              <Label className="field-label">Valor do evento (R$)</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => update({ price: e.target.value })}
                placeholder="0,00"
              />
            </div>

            <div>
              <Label className="field-label">Vencimento do saldo</Label>
              <Input
                type="date"
                value={form.due_date}
                onChange={(e) => update({ due_date: e.target.value })}
              />
              <p className="mt-1 text-[11px] text-muted-foreground">
                Em branco: vale a data do evento.
              </p>
            </div>
          </div>

          {busySlots.length > 0 ? (
            <div className="rounded-xl bg-[#F8FAFC] px-3 py-2.5 text-[12px] leading-relaxed text-muted-foreground">
              <span className="font-semibold text-foreground">
                Já ocupado neste espaço em {fmtDay(form.date)}:
              </span>{" "}
              {busySlots
                .map(
                  (slot) =>
                    `${timeLabel(slot.start_time)}–${timeLabel(slot.end_time)} (${slot.title})`,
                )
                .join(" · ")}
              <span className="mt-1 block">
                Para cadastrar outro evento no mesmo dia, escolha um horário livre ou outro espaço.
              </span>
            </div>
          ) : null}

          <div>
            <Label className="field-label">Serviços</Label>
            <div className="flex flex-wrap gap-2">
              {SERVICE_OPTIONS.map((service) => {
                const on = form.services.includes(service);
                return (
                  <button
                    key={service}
                    type="button"
                    onClick={() => toggleService(service)}
                    className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                      on
                        ? "border-[#2563EB] bg-[#EFF6FF] text-[#1D4ED8]"
                        : "border-border bg-card text-muted-foreground hover:border-[#CBD5E1]"
                    }`}
                  >
                    {service}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <Label className="field-label">Observações</Label>
            <Textarea
              value={form.notes}
              onChange={(e) => update({ notes: e.target.value })}
              placeholder="Cardápio, montagem, necessidades especiais..."
              rows={3}
            />
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-[12.5px] text-[#991B1B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-[#2563EB] hover:bg-[#1D4ED8]">
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {reservation ? "Salvar alterações" : "Criar reserva"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}