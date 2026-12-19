import db from "@/api/base44Client";

import { useState } from "react";
import { Loader2, Plus, Receipt, Trash2 } from "lucide-react";

import { EXPENSE_CATEGORIES } from "@/lib/booking";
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

export default function ExpensesSection({ reservationId, items, onChange }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    description: "",
    category: EXPENSE_CATEGORIES[0],
    amount: "",
    date: todayISO(),
    supplier: "",
  });

  const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    await db.entities.Expense.create({
      reservation_id: reservationId,
      description: form.description,
      category: form.category,
      amount: Number(form.amount) || 0,
      date: form.date,
      supplier: form.supplier,
    });
    setSaving(false);
    setOpen(false);
    setForm({ description: "", category: EXPENSE_CATEGORIES[0], amount: "", date: todayISO(), supplier: "" });
    onChange();
  };

  const remove = async (item) => {
    await db.entities.Expense.delete(item.id);
    onChange();
  };

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-foreground">
            Despesas realizadas
          </h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            O que foi efetivamente gasto, separado do previsto.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => setOpen(true)}
          className="bg-[#0F172A] hover:bg-[#1E293B]"
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" strokeWidth={2.4} />
          Lançar despesa
        </Button>
      </div>

      <div className="mt-4 divide-y divide-border">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9]">
                <Receipt className="h-3.5 w-3.5 text-[#64748B]" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-foreground">{item.description}</p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {[item.category, item.date ? fmtDay(item.date) : "", item.supplier]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="num text-[13px] text-foreground">{brl(item.amount)}</span>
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
            Nenhuma despesa lançada ainda.
          </p>
        ) : null}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
        <span className="text-[12px] font-medium text-muted-foreground">Total gasto</span>
        <span className="num text-[15px] text-foreground">{brl(total)}</span>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-[19px] tracking-tight">Nova despesa</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <div>
              <Label className="field-label">Descrição</Label>
              <Input
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="Compra de carnes, diária de garçom..."
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="field-label">Categoria</Label>
                <Select
                  value={form.category}
                  onValueChange={(value) => setForm({ ...form, category: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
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
                <Label className="field-label">Data</Label>
                <Input
                  type="date"
                  value={form.date}
                  onChange={(event) => setForm({ ...form, date: event.target.value })}
                />
              </div>
              <div>
                <Label className="field-label">Fornecedor</Label>
                <Input
                  value={form.supplier}
                  onChange={(event) => setForm({ ...form, supplier: event.target.value })}
                  placeholder="Opcional"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#2563EB] hover:bg-[#1D4ED8]">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Lançar
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}