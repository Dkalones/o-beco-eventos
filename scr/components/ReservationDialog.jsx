import db from "@/api/base44Client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { saveReservation } from "@/lib/server-fns";
import { AutoSaveStatus, useAutosave } from "@/hooks/useAutosave";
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

const COLOR_OPTIONS = [
  { name: "Azul", value: "#2563EB" },
  { name: "Azul-marinho", value: "#1E40AF" },
  { name: "Ciano", value: "#0891B2" },
  { name: "Turquesa", value: "#0D9488" },
  { name: "Verde", value: "#16A34A" },
  { name: "Verde-escuro", value: "#15803D" },
  { name: "Lima", value: "#65A30D" },
  { name: "Amarelo", value: "#EAB308" },
  { name: "Laranja", value: "#EA580C" },
  { name: "Coral", value: "#F97316" },
  { name: "Vermelho", value: "#DC2626" },
  { name: "Rosa", value: "#DB2777" },
  { name: "Magenta", value: "#C026D3" },
  { name: "Roxo", value: "#9333EA" },
  { name: "Violeta", value: "#7C3AED" },
  { name: "Marrom", value: "#92400E" },
  { name: "Cinza", value: "#64748B" },
  { name: "Grafite", value: "#334155" },
  { name: "Preto", value: "#171717" },
  { name: "Dourado", value: "#B88716" },
];

const EMPTY = {
  title: "",
  event_type: EVENT_TYPES[0],
  space_id: "",
  space_ids: [],
  client_id: "",
  client_name: "",
  client_phone: "",
  date: todayISO(),
  start_time: "18:00",
  end_time: "23:00",
  guests: 50,
  status: "pre_reserva",
  space_color: "#2563EB",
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
  const [showMoreColors, setShowMoreColors] = useState(false);
  const [loadedFor, setLoadedFor] = useState(null);
  const autosaveStatus = useAutosave({
    enabled: open && !!reservation && loadedFor === reservation.id && form.title.trim().length >= 2 &&
      (form.space_ids.length > 0 || !!form.space_id) &&
      !!form.date && form.start_time !== form.end_time,
    value: form,
    save: async (value) => {
      const result = await save({
        data: {
          id: reservation.id,
          title: value.title.trim(),
          event_type: value.event_type,
          space_id: value.space_ids[0] || value.space_id,
          space_ids: value.space_ids,
          client_id: value.client_id,
          client_name: value.client_name.trim(),
          client_phone: value.client_phone.trim(),
          date: value.date,
          start_time: value.start_time,
          end_time: value.end_time,
          guests: Number(value.guests) || 0,
          status: value.status,
          space_color: value.space_color,
          services: value.services,
          price: Number(reservation.price) || 0,
          due_date: value.due_date || "",
          margin: Number(reservation.margin) || 30,
          notes: value.notes,
        },
      });
      if (!result.ok) throw new Error(result.error || "Não foi possível salvar a reserva.");
    },
  });


  useEffect(() => {
    if (!open) {
      setLoadedFor(null);
      return;
    }
    setError("");
    setForm(
      reservation
        ? {
            title: reservation.title || "",
            event_type: reservation.event_type || EVENT_TYPES[0],
            space_id: reservation.space_id || "",
            space_ids: reservation.space_ids?.length ? reservation.space_ids : [reservation.space_id].filter(Boolean),
            client_id: reservation.client_id || "",
            client_name: reservation.client_name || "",
            client_phone: reservation.client_phone || "",
            date: reservation.date || todayISO(),
            start_time: String(reservation.start_time || "18:00").slice(0, 5),
            end_time: String(reservation.end_time || "23:00").slice(0, 5),
            guests: reservation.guests || 0,
            status: reservation.status || "pre_reserva",
            space_color: reservation.space_color || "#2563EB",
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
    setLoadedFor(reservation?.id || "new");
    Promise.all([
      db.entities.Space.list({ sort: "name", limit: 100 }),
      db.entities.Client.list({ sort: "name", limit: 200 }),
    ]).then(([spaceList, clientList]) => {
      setSpaces(spaceList.items ?? spaceList);
      setClients(clientList.items ?? clientList);
    });
  }, [open, reservation, defaultDate, defaultStart]);

  // Load every reservation for the selected day because one event may occupy multiple spaces.
  useEffect(() => {
    if (!open || !form.date) {
      setBusySlots([]);
      return;
    }
    let cancelled = false;
    db.entities.Reservation.filter(
      { date: form.date },
      { limit: 500, sort: "start_time" },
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
  }, [open, form.date, reservation?.id]);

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
          space_id: form.space_ids[0] || form.space_id,
          space_ids: form.space_ids,
          client_id: form.client_id,
          client_name: form.client_name.trim(),
          client_phone: form.client_phone.trim(),
          date: form.date,
          start_time: form.start_time,
          end_time: form.end_time,
          guests: Number(form.guests) || 0,
          status: form.status,
          space_color: form.space_color,
          services: form.services,
          price: Number(reservation?.price) || 0,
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
              : "Informe os dados do evento. O sistema sugere espaços pela capacidade e impede conflitos de horário."}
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

            <div className="sm:col-span-2 rounded-xl border border-border bg-[#FAFAF8] p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <Label className="field-label">Espaços do evento</Label>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">
                    Escolha um espaço ou combine mais de um. A capacidade total será somada e todos os espaços escolhidos ficarão bloqueados na agenda.
                  </p>
                </div>
                <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-foreground">
                  {form.space_ids.length} selecionado(s)
                </span>
              </div>
              {(() => {
                const activeSpaces = spaces.filter((space) => space.active !== false);
                const needed = Number(form.guests) || 0;
                const selected = activeSpaces.filter((space) => form.space_ids.includes(space.id));
                const selectedCapacity = selected.reduce((sum, space) => sum + (Number(space.capacity) || 0), 0);
                const fits = activeSpaces.filter((space) => (Number(space.capacity) || 0) >= needed && needed > 0)
                  .sort((a, b) => (Number(a.capacity) || 0) - (Number(b.capacity) || 0));
                const toMinutes = (time) => {
                  const [hours, minutes] = String(time || "0:0").slice(0, 5).split(":").map(Number);
                  return (hours || 0) * 60 + (minutes || 0);
                };
                const overlappingSlots = busySlots.filter((slot) =>
                  slot.id !== reservation?.id &&
                  BLOCKING_STATUSES.includes(slot.status) &&
                  toMinutes(form.start_time) < toMinutes(slot.end_time) &&
                  toMinutes(slot.start_time) < toMinutes(form.end_time)
                );
                const hasTimeConflict = overlappingSlots.length > 0;
                const busyIds = new Set(overlappingSlots.flatMap((slot) =>
                  slot.space_ids?.length ? slot.space_ids : [slot.space_id]
                ));
                const suggestedSingle = fits.find((space) => !busyIds.has(space.id));
                const suggestedCombo = (() => {
                  if (suggestedSingle || needed <= 0) return [];
                  const available = activeSpaces.filter((space) => !busyIds.has(space.id))
                    .sort((a, b) => (Number(b.capacity) || 0) - (Number(a.capacity) || 0));
                  const combo = [];
                  let capacity = 0;
                  for (const space of available) {
                    combo.push(space);
                    capacity += Number(space.capacity) || 0;
                    if (capacity >= needed) break;
                  }
                  return capacity >= needed ? combo : [];
                })();
                const recommended = hasTimeConflict ? [] : suggestedSingle ? [suggestedSingle] : suggestedCombo;
                return (
                  <>
                    {needed > 0 && recommended.length > 0 ? (
                      <div className="mt-3 rounded-lg border border-[#B7D8C7] bg-[#F0F8F3] p-3">
                        <p className="text-[12px] font-semibold text-[#17613B]">Sugestão para {needed} convidados</p>
                        <p className="mt-1 text-[12px] text-[#285C43]">
                          {recommended.map((space) => space.name).join(" + ")} · capacidade total {recommended.reduce((sum, space) => sum + (Number(space.capacity) || 0), 0)} pessoas.
                        </p>
                        <button type="button" onClick={() => update({ space_ids: recommended.map((space) => space.id), space_id: recommended[0].id })}
                          className="mt-2 rounded-lg bg-[#17613B] px-3 py-1.5 text-[11.5px] font-semibold text-white hover:bg-[#124D30]">
                          Usar esta sugestão
                        </button>
                      </div>
                    ) : hasTimeConflict ? (
                      <p className="mt-3 rounded-lg bg-[#FEF2F2] p-3 text-[11.5px] text-[#991B1B]">
                        Já existe outro evento marcado para esse horário. Para evitar sobreposição na agenda, escolha um horário diferente.
                      </p>
                    ) : needed > 0 ? (
                      <p className="mt-3 rounded-lg bg-[#FFF7ED] p-3 text-[11.5px] text-[#9A3412]">
                        Não há combinação de espaços livres com capacidade suficiente neste horário. Tente outro horário ou reduza a quantidade de convidados.
                      </p>
                    ) : null}
                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                      {activeSpaces.map((space) => {
                        const checked = form.space_ids.includes(space.id);
                        const occupied = busyIds.has(space.id);
                        return (
                          <label key={space.id} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 transition-colors ${checked ? "border-[#2563EB] bg-[#EFF6FF]" : "border-border bg-white"} ${occupied && !checked ? "opacity-50" : ""}`}>
                            <input type="checkbox" checked={checked} onChange={(event) => {
                              const next = event.target.checked ? [...form.space_ids, space.id] : form.space_ids.filter((id) => id !== space.id);
                              update({ space_ids: next, space_id: next[0] || "" });
                            }} className="h-4 w-4 accent-[#2563EB]" />
                            <span className="min-w-0 flex-1">
                              <span className="block text-[12px] font-medium text-foreground">{space.name}</span>
                              <span className="block text-[10.5px] text-muted-foreground">Capacidade: {space.capacity || "não informada"} pessoas{occupied ? " · possui reserva no horário" : ""}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-[11.5px]">
                      <span className="text-muted-foreground">Capacidade selecionada: <strong className="text-foreground">{selectedCapacity}</strong> / {needed} pessoas</span>
                      {selectedCapacity >= needed && needed > 0 ? <span className="font-semibold text-[#17613B]">Capacidade suficiente</span> : <span className="font-semibold text-[#B45309]">Selecione mais espaço(s)</span>}
                    </div>
                  </>
                );
              })()}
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


            <div className="sm:col-span-2 rounded-xl border border-border p-3">
              <Label className="field-label">Cor na agenda</Label>
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                Escolha uma cor para identificar este evento. Você pode trocar quando quiser.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {COLOR_OPTIONS.slice(0, showMoreColors ? COLOR_OPTIONS.length : 10).map((color) => {
                  const selected = form.space_color?.toLowerCase() === color.value.toLowerCase();
                  return (
                    <button
                      key={color.value}
                      type="button"
                      title={color.name}
                      aria-label={`Selecionar cor ${color.name}`}
                      aria-pressed={selected}
                      onClick={() => update({ space_color: color.value })}
                      className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${selected ? "ring-2 ring-foreground ring-offset-2" : "ring-1 ring-black/10"}`}
                      style={{ backgroundColor: color.value }}
                    >
                      {selected ? <span className="h-2.5 w-2.5 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.45)]" /> : null}
                    </button>
                  );
                })}
                {!COLOR_OPTIONS.some((color) => color.value.toLowerCase() === String(form.space_color || "").toLowerCase()) ? (
                  <span
                    title="Cor atualmente salva"
                    aria-label="Cor atualmente salva"
                    className="h-9 w-9 rounded-full ring-2 ring-foreground ring-offset-2"
                    style={{ backgroundColor: form.space_color || "#2563EB" }}
                  />
                ) : null}
                <button
                  type="button"
                  onClick={() => setShowMoreColors((value) => !value)}
                  className="rounded-full border border-dashed border-border px-3 py-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {showMoreColors ? "Mostrar menos" : "Mais cores"}
                </button>
              </div>
              <div className="mt-3 flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ backgroundColor: form.space_color || "#2563EB" }} />
                Cor selecionada
              </div>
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
                Outros eventos neste dia ({fmtDay(form.date)}):
              </span>{" "}
              {busySlots
                .map(
                  (slot) =>
                    `${timeLabel(slot.start_time)}–${timeLabel(slot.end_time)} (${slot.title})`,
                )
                .join(" · ")}
              <span className="mt-1 block">
                É possível realizar eventos diferentes no mesmo dia, desde que os horários não se sobreponham nos espaços compartilhados.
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

          {reservation ? <AutoSaveStatus status={autosaveStatus} /> : null}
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