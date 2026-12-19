import db from "@/api/base44Client";

import { useState } from "react";
import { Loader2, Plus, Receipt, Trash2 } from "lucide-react";

import { EXPENSE_CATEGORIES } from "@/lib/booking";
import { brl, fmtDay, todayISO } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const EMPTY = {
  description: "",
  category: EXPENSE_CATEGORIES[0],
  amount: "",
  date: todayISO(),
  supplier: "",
  notes: "",
};

export default function ExpensesSection({ reservationId, items, expectedBudgetTotal = 0, onChange }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const total = items.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const overBudget = expectedBudgetTotal > 0 && total > expectedBudgetTotal;

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await db.entities.Expense.create({
        reservation_id: reservationId,
        description: form.description,
        category: form.category,
        amount: Number(form.amount) || 0,
        date: form.date,
        supplier: form.supplier,
        notes: form.notes,
      });
      setOpen(false);
      setForm({ ...EMPTY, date: todayISO() });
      onChange();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item) => {
    await db.entities.Expense.delete(item.id);
    onChange();
  };

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-foreground">Despesas realizadas</h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">Registre o que foi pago de verdade e explique gastos extras ou imprevistos.</p>
        </div>
        <Button type="button" size="sm" onClick={() => setOpen(true)} className="bg-[#0F172A] hover:bg-[#1E293B]">
          <Plus className="mr-1.5 h-3.5 w-3.5" strokeWidth={2.4} /> Lançar despesa
        </Button>
      </div>

      <div className="mt-4 divide-y divide-border">
        {items.map((item) => (
          <div key={item.id} className="flex items-start justify-between gap-3 py-3">
            <div className="flex min-w-0 items-start gap-2.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F9]">
                <Receipt className="h-3.5 w-3.5 text-[#64748B]" strokeWidth={1.8} />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-medium text-foreground">{item.description}</p>
                <p className="mt-0.5 text-[11px] text-muted-foreground">
                  {[item.category, item.date ? fmtDay(item.date) : "", item.supplier].filter(Boolean).join(" · ")}
                </p>
                {item.notes ? <p className="mt-1.5 whitespace-pre-line text-[11.5px] leading-relaxed text-muted-foreground">{item.notes}</p> : null}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <span className="num text-[13px] text-foreground">{brl(item.amount)}</span>
              <button type="button" onClick={() => remove(item)} className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626]" title="Remover">
                <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} />
              </button>
            </div>
          </div>
        ))}
        {items.length === 0 ? (
          <div className="py-7 text-center">
            <Receipt className="mx-auto h-6 w-6 text-muted-foreground/50" />
            <p className="mt-2 text-[12.5px] font-medium text-foreground">Nenhuma despesa registrada</p>
            <p className="mt-1 text-[11.5px] text-muted-foreground">Quando fizer uma compra ou tiver um gasto extra, registre aqui.</p>
          </div>
        ) : null}
      </div>

      <div className="mt-3 rounded-xl bg-[#F8FAFC] p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[12px] font-medium text-muted-foreground">Total efetivamente gasto</span>
          <span className="num text-[15px] font-semibold text-foreground">{brl(total)}</span>
        </div>
        {expectedBudgetTotal > 0 ? (
          <div className="mt-2 space-y-1 border-t border-border pt-2 text-[11.5px]">
            <div className="flex justify-between text-muted-foreground"><span>Orçamento previsto</span><span>{brl(expectedBudgetTotal)}</span></div>
            <div className="flex justify-between font-semibold">
              <span>{overBudget ? "Gasto acima do previsto" : "Diferença para o previsto"}</span>
              <span className={overBudget ? "text-[#B45309]" : "text-[#17613B]"}>{brl(Math.abs(total - expectedBudgetTotal))}</span>
            </div>
          </div>
        ) : (
          <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">Ao montar o orçamento previsto, a diferença entre o planejado e o realizado ficará visível aqui.</p>
        )}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-[19px] tracking-tight">Registrar despesa realizada</DialogTitle>
          </DialogHeader>
          <form onSubmit={submit} className="space-y-3">
            <p className="rounded-lg bg-[#F8FAFC] p-3 text-[11.5px] leading-relaxed text-muted-foreground">
              Informe o valor que realmente saiu do caixa. Se foi um gasto fora do planejamento, explique o motivo nos detalhes para manter o controle do evento.
            </p>
            <div>
              <Label className="field-label">O que foi pago?</Label>
              <Input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Ex.: compra extra de bebidas, hora extra..." required />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="field-label">Categoria</Label>
                <Select value={form.category} onValueChange={(value) => setForm({ ...form, category: value })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{EXPENSE_CATEGORIES.map((category) => <SelectItem key={category} value={category}>{category}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label className="field-label">Valor pago (R$)</Label>
                <Input type="number" min="0" step="0.01" value={form.amount} onChange={(event) => setForm({ ...form, amount: event.target.value })} placeholder="0,00" required />
              </div>
              <div>
                <Label className="field-label">Data do gasto</Label>
                <Input type="date" value={form.date} onChange={(event) => setForm({ ...form, date: event.target.value })} />
              </div>
              <div>
                <Label className="field-label">Fornecedor</Label>
                <Input value={form.supplier} onChange={(event) => setForm({ ...form, supplier: event.target.value })} placeholder="Opcional" />
              </div>
            </div>
            <div>
              <Label className="field-label">Detalhes / motivo do gasto extra</Label>
              <Textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Ex.: aumento no número de convidados, reposição de material, imprevisto ou serviço adicional..." rows={3} />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={saving} className="bg-[#2563EB] hover:bg-[#1D4ED8]">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null} Salvar despesa
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
