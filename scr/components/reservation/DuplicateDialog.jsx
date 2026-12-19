import db from "@/api/base44Client";

import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { saveReservation } from "@/lib/server-fns";
import { addDays, parseDay, toISODay, todayISO } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const defaultDateFor = (reservation) => {
  if (!reservation?.date) return todayISO();
  const next = addDays(parseDay(reservation.date), 7);
  const iso = toISODay(next);
  return iso >= todayISO() ? iso : todayISO();
};

export default function DuplicateDialog({ open, onOpenChange, reservation, budget, onDuplicated }) {
  const save = saveReservation;
  const [date, setDate] = useState(todayISO());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDate(defaultDateFor(reservation));
    setError("");
  }, [open, reservation]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const result = await save({
        data: {
          title: reservation.title,
          event_type: reservation.event_type || "Outro",
          space_id: reservation.space_id,
          space_ids: reservation.space_ids?.length ? reservation.space_ids : [reservation.space_id].filter(Boolean),
          client_id: reservation.client_id || "",
          client_name: reservation.client_name || "",
          client_phone: reservation.client_phone || "",
          date,
          start_time: String(reservation.start_time || "18:00").slice(0, 5),
          end_time: String(reservation.end_time || "23:00").slice(0, 5),
          guests: Number(reservation.guests) || 0,
          status: "pre_reserva",
          space_color: reservation.space_color || "#2563EB",
          services: reservation.services || [],
          price: Number(reservation.price) || 0,
          due_date: "",
          margin: Number(reservation.margin) || 30,
          notes: reservation.notes || "",
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      const items = (budget || []).map((item) => ({
        reservation_id: result.reservation.id,
        name: item.name,
        category: item.category || "",
        unit: item.unit || "",
        quantity: Number(item.quantity) || 1,
        unit_price: Number(item.unit_price) || 0,
        cost_item_id: item.cost_item_id || "",
      }));
      if (items.length > 0) {
        await db.entities.BudgetItem.bulkCreate(items);
      }
      onOpenChange(false);
      toast.success("Evento duplicado. Ajuste os detalhes da nova reserva.");
      onDuplicated?.(result.reservation.id);
    } catch {
      setError("Não foi possível duplicar o evento.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-[20px] tracking-tight">
            Duplicar evento
          </DialogTitle>
          <DialogDescription>
            Cria uma nova reserva com os mesmos dados e o orçamento previsto, em outra data e como
            pré-reserva.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4 pt-1">
          <div>
            <Label className="field-label">Data do novo evento</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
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
              Duplicar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}