import db from "@/api/base44Client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { brl } from "@/lib/format";
import CostPickerDialog from "@/components/reservation/CostPickerDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function BudgetSection({ reservation, items, onChange }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [margin, setMargin] = useState(reservation.margin ?? 30);

  const total = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0), 0);
  const marginValue = Math.min(99, Math.max(0, Number(margin) || 0));
  const suggested = marginValue >= 99 ? total : total / (1 - marginValue / 100);

  const patchItem = async (item, patch) => {
    await db.entities.BudgetItem.update(item.id, patch);
    onChange();
  };

  const removeItem = async (item) => {
    await db.entities.BudgetItem.delete(item.id);
    onChange();
  };

  const applyMargin = async () => {
    await db.entities.Reservation.update(reservation.id, { margin: marginValue });
    onChange();
  };

  const useSuggested = async () => {
    await db.entities.Reservation.update(reservation.id, {
      price: Math.round(suggested * 100) / 100,
      margin: marginValue,
    });
    onChange();
  };

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-foreground">
            Orçamento previsto
          </h2>
          <p className="mt-0.5 text-[12px] text-muted-foreground">
            Custos levantados antes de fechar o preço do evento.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => setPickerOpen(true)}
          className="bg-[#0F172A] hover:bg-[#1E293B]"
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" strokeWidth={2.4} />
          Adicionar custo
        </Button>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] text-left">
          <thead>
            <tr className="border-b border-border text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
              <th className="pb-2 font-semibold">Item</th>
              <th className="pb-2 text-right font-semibold">Qtd.</th>
              <th className="pb-2 text-right font-semibold">Preço unit.</th>
              <th className="pb-2 text-right font-semibold">Subtotal</th>
              <th className="pb-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((item) => (
              <tr key={item.id} className="align-middle">
                <td className="py-2.5 pr-3">
                  <p className="text-[13px] font-medium text-foreground">{item.name}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.category}
                    {item.unit ? ` · ${item.unit}` : ""}
                  </p>
                </td>
                <td className="py-2.5">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue={item.quantity}
                    onBlur={(event) =>
                      patchItem(item, { quantity: Number(event.target.value) || 0 })
                    }
                    className="h-8 w-[74px] text-right text-[12.5px]"
                  />
                </td>
                <td className="py-2.5">
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    defaultValue={item.unit_price}
                    onBlur={(event) =>
                      patchItem(item, { unit_price: Number(event.target.value) || 0 })
                    }
                    className="h-8 w-[104px] text-right text-[12.5px]"
                  />
                </td>
                <td className="num py-2.5 text-right text-[13px] text-foreground">
                  {brl((Number(item.quantity) || 0) * (Number(item.unit_price) || 0))}
                </td>
                <td className="py-2.5 pl-2 text-right">
                  <button
                    type="button"
                    onClick={() => removeItem(item)}
                    className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                    title="Remover"
                  >
                    <Trash2 className="h-3.5 w-3.5" strokeWidth={1.9} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {items.length === 0 ? (
        <p className="py-6 text-center text-[12.5px] text-muted-foreground">
          Nenhum custo lançado. Adicione os itens necessários para este evento.
        </p>
      ) : null}

      <div className="mt-4 grid gap-3 rounded-xl bg-[#F8FAFC] p-4 sm:grid-cols-3">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Custo total
          </p>
          <p className="num mt-1.5 text-[18px] text-foreground">{brl(total)}</p>
        </div>
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Margem desejada
          </p>
          <div className="mt-1.5 flex items-center gap-1.5">
            <Input
              type="number"
              min="0"
              max="99"
              step="1"
              value={margin}
              onChange={(event) => setMargin(event.target.value)}
              onBlur={applyMargin}
              className="h-8 w-[76px] text-right text-[12.5px]"
            />
            <span className="text-[12px] text-muted-foreground">%</span>
          </div>
        </div>
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Preço sugerido
          </p>
          <p className="num mt-1.5 text-[18px] text-[#2563EB]">{brl(suggested)}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted-foreground">
          Preço atual do evento: <strong className="text-foreground">{brl(reservation.price)}</strong>
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={useSuggested}
          disabled={items.length === 0}
        >
          Usar preço sugerido
        </Button>
      </div>

      <CostPickerDialog
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        reservationId={reservation.id}
        addedIds={items.map((item) => item.cost_item_id).filter(Boolean)}
        onAdded={onChange}
      />
    </section>
  );
}