import db from "@/api/base44Client";

import { useState } from "react";
import { Banknote, CheckCircle2, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { PAYMENT_KINDS, PAYMENT_METHODS } from "@/lib/booking";
import { brl, fmtDay, todayISO } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const kindLabel = (value) => PAYMENT_KINDS.find((k) => k.value === value)?.label || "Pagamento";

export default function PaymentsSection({ reservationId, items, pending, price = 0, onChange }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [paying, setPaying] = useState(false);
  const [form, setForm] = useState({
    amount: "",
    kind: "sinal",
    method: "Pix",
    date: todayISO(),
    notes: "",
  });

  const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    await db.entities.Payment.create({
      reservation_id: reservationId,
      amount: Number(form.amount) || 0,
      kind: form.kind,
      method: form.method,
      date: form.date,
      notes: form.notes,
    });
    setSaving(false);
    setOpen(false);
    setForm({ amount: "", kind: "parcela", method: "Pix", date: todayISO(), notes: "" });
    onChange();
  };

  const remove = async (item) => {
    await db.entities.Payment.delete(item.id);
    onChange();
  };

  const markAsPaid = async () => {
    if (pending <= 0) return;
    setPaying(true);
    await db.entities.Payment.create({
      reservation_id: reservationId,
      amount: pending,
      kind: "final",
      method: "Pix",
      date: todayISO(),
      notes: "Quitação do saldo",
    });
    setPaying(false);
    toast.success("Evento marcado como pago.");
    onChange();
  };

  const isPaid = price > 0 && pending <= 0.005;

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-foreground">
            Pagamentos recebidos
          </h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Sinal, parcelas e valor final do cliente.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isPaid ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-2.5 py-1 text-[11.5px] font-semibold text-[#166534]">
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.2} />
              Pago
            </span>
          ) : null}
          {pending > 0.005 ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={paying}
              onClick={markAsPaid}
              className="border-[#15803D] text-[#15803D] hover:bg-[#F0FDF4] hover:text-[#166534]"
            >
              {paying ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" strokeWidth={2.2} />
              )}
              Marcar como pago
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            onClick={() => setOpen(true)}
            className="bg-[#0F172A] hover:bg-[#1E293B]"
          >
            <Plus className="mr-1.5 h-3.5 w-3.5" strokeWidth={2.4} />
            Registrar
          </Button>
        </div>
      </div>

      <div className="mt-4 divide-y divide-border">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF]">
                <Banknote className="h-3.5 w-3.5 text-[#2563EB]" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-foreground">{kindLabel(item.kind)}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[item.method, item.date ? fmtDay(item.date) : "", item.notes]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="num text-[13px] text-[#15803D]">{brl(item.amount)}</span>
              <button
                type="button"
                onClick={() => remove(item)}
                className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                title="Remover"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} />
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 ? (
          <p className="py-6 text-center text-[12.5px] text-muted-foreground">
            Nenhum pagamento registrado.
          </p>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <div>
          <span className="text-[12px] font-medium text-muted-foreground">Recebido</span>
          <span className="num ml-2 text-[15px] text-[#15803D]">{brl(total)}</span>
        </div>
        <div>
          <span className="text-[12px] font-medium text-muted-foreground">Pendente</span>
          <span className="num ml-2 text-[15px] text-[#EA580C]">{brl(pending)}</span>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-[19px] tracking-tight">
              Registrar pagamento
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="field-label">Valor (R$)</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.amount}
                  onChange={(event) => setForm({ ...form, amount: event.target.value })}
                  required
                />
              </div>
              <div>
                <Label className="field-label">Tipo</Label>
                <Select value={form.kind} onValueChange={(value) => setForm({ ...form, kind: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_KINDS.map((kind) => (
                      <SelectItem key={kind.value} value={kind.value}>
                        {kind.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="field-label">Forma</Label>
                <Select
                  value={form.method}
                  onValueChange={(value) => setForm({ ...form, method: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_METHODS.map((method) => (
                      <SelectItem key={method} value={method}>
                        {method}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="field-label">Data</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                />
              </div>
            </div>
            <div>
              <Label className="field-label">Observações</Label>
              <Input
                value={form.notes}
                onChange={(event) => setForm({ ...form, notes: event.target.value })}
                placeholder="Opcional"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#2563EB] hover:bg-[#1D4ED8]">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Registrar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}