import db from "@/api/base44Client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { brl } from "@/lib/format";
import CostPickerDialog from "@/components/reservation/CostPickerDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";

export default function BudgetSection({ reservation, items, onChange }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [margin, setMargin] = useState(reservation.margin ?? 30);
  const [installmentsEnabled, setInstallmentsEnabled] = useState(
    reservation.installments_enabled === true,
  );
  const [installmentsCount, setInstallmentsCount] = useState(
    reservation.installments_count ?? 3,
  );
  const [installmentFee, setInstallmentFee] = useState(
    reservation.installment_fee_percent ?? 0,
  );

  const total = items.reduce(
    (sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0),
    0,
  );
  const marginValue = Math.min(99, Math.max(0, Number(margin) || 0));
  const feeValue = installmentsEnabled
    ? Math.min(99, Math.max(0, Number(installmentFee) || 0))
    : 0;
  // First calculate the sale price needed to achieve the chosen margin.
  // Then gross it up so the amount left after the card/installment fee
  // still covers that target. The fee is the TOTAL fee, not monthly interest.
  const targetRevenue = total / (1 - marginValue / 100);
  const suggested = targetRevenue / (1 - feeValue / 100);
  const feeAmount = suggested - targetRevenue;
  const installmentValue = suggested / Math.max(1, Number(installmentsCount) || 1);

  const pricingSettings = {
    margin: marginValue,
    installments_enabled: installmentsEnabled,
    installments_count: Math.max(1, Number(installmentsCount) || 1),
    installment_fee_percent: feeValue,
  };

  const patchItem = async (item, patch) => {
    await db.entities.BudgetItem.update(item.id, patch);
    onChange();
  };

  const removeItem = async (item) => {
    await db.entities.BudgetItem.delete(item.id);
    onChange();
  };

  const applyMargin = async () => {
    await db.entities.Reservation.update(reservation.id, pricingSettings);
    onChange();
  };

  const useSuggested = async () => {
    await db.entities.Reservation.update(reservation.id, {
      ...pricingSettings,
      price: Math.round(suggested * 100) / 100,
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
            Primeiro reúna os custos. Depois, defina sua margem e veja quanto cobrar pelo evento.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          onClick={() => setPickerOpen(true)}
          className="bg-[#0F172A] hover:bg-[#1E293B]"
        >
          <Plus className="mr-1.5 h-3.5 w-3.5" strokeWidth={2.4} />
          {items.length === 0 ? "Começar orçamento" : "Adicionar custo"}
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
        <div className="mt-4 rounded-xl border border-dashed border-[#CBD5E1] bg-[#FAFCFE] px-4 py-7 text-center">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]"><Plus className="h-5 w-5" /></div>
          <p className="mt-3 text-[13px] font-semibold text-foreground">Vamos montar o orçamento deste evento?</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[11.5px] leading-relaxed text-muted-foreground">Adicione alimentos, bebidas, equipe, decoração, estrutura e outros itens. Você poderá ajustar quantidades e preços antes de calcular o valor sugerido para o cliente.</p>
          <Button type="button" size="sm" onClick={() => setPickerOpen(true)} className="mt-4 bg-[#2563EB] hover:bg-[#1D4ED8]"><Plus className="mr-1.5 h-3.5 w-3.5" /> Escolher os primeiros custos</Button>
        </div>
      ) : null}

      <div className="mt-4 grid gap-3 rounded-xl bg-[#F8FAFC] p-4 sm:grid-cols-2">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Custo total
          </p>
          <p className="num mt-1.5 text-[18px] text-foreground">{brl(total)}</p>
        </div>
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Margem de lucro desejada
          </p>
          <div className="mt-1.5 flex items-center gap-2">
            <Input
              type="number"
              min="0"
              max="99"
              step="1"
              value={margin}
              onChange={(event) => setMargin(event.target.value)}
              onBlur={applyMargin}
              className="h-9 w-24 text-right text-[12.5px]"
            />
            <span className="text-[12px] text-muted-foreground">%</span>
            <span className="text-[11px] text-muted-foreground">sobre o preço de venda</span>
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-border p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-semibold text-foreground">Como calcular o parcelamento</p>
            <p className="mt-0.5 text-[11.5px] text-muted-foreground">
              Se o cliente pagar parcelado, informe a taxa da operadora para calcular um preço que preserve sua margem.
            </p>
          </div>
          <Switch
            checked={installmentsEnabled}
            onCheckedChange={(checked) => {
              setInstallmentsEnabled(checked);
              db.entities.Reservation.update(reservation.id, {
                margin: marginValue,
                installments_enabled: checked,
                installments_count: Math.max(1, Number(installmentsCount) || 1),
                installment_fee_percent: Math.min(99, Math.max(0, Number(installmentFee) || 0)),
              }).then(onChange);
            }}
          />
        </div>
        {installmentsEnabled ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label className="field-label">Quantidade de parcelas</label>
              <Input
                type="number"
                min="2"
                max="48"
                step="1"
                value={installmentsCount}
                onChange={(event) => setInstallmentsCount(event.target.value)}
                onBlur={applyMargin}
                className="mt-1"
              />
            </div>
            <div>
              <label className="field-label">Taxa total do parcelamento (%)</label>
              <Input
                type="number"
                min="0"
                max="99"
                step="0.01"
                value={installmentFee}
                onChange={(event) => setInstallmentFee(event.target.value)}
                onBlur={applyMargin}
                className="mt-1"
              />
            </div>
          </div>
        ) : null}
        <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
          Como funciona: informe a quantidade de parcelas e a taxa total que a operadora cobra nessa condição. O sistema acrescenta essa taxa ao preço sugerido para que ela não reduza a margem planejada. Se não houver taxa, mantenha 0%. O cálculo não presume tarifas automaticamente.
        </p>
      </div>

      <div className="mt-4 grid gap-3 rounded-xl bg-[#F8FAFC] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Preço sem taxa
          </p>
          <p className="num mt-1.5 text-[16px] text-foreground">{brl(targetRevenue)}</p>
        </div>
        {installmentsEnabled ? (
          <>
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Taxa estimada
              </p>
              <p className="num mt-1.5 text-[16px] text-foreground">{brl(feeAmount)}</p>
            </div>
            <div>
              <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
                Valor por parcela
              </p>
              <p className="num mt-1.5 text-[16px] text-foreground">
                {brl(installmentValue)}
              </p>
              <p className="text-[10.5px] text-muted-foreground">
                em {Math.max(1, Number(installmentsCount) || 1)} vezes
              </p>
            </div>
          </>
        ) : null}
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Preço sugerido
          </p>
          <p className="num mt-1.5 text-[18px] font-semibold text-[#2563EB]">{brl(suggested)}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11.5px] text-muted-foreground">
          {Number(reservation.price) > 0 ? <>Preço definido para o evento: <strong className="text-foreground">{brl(reservation.price)}</strong></> : <>O preço do evento ainda não foi definido. Use o preço sugerido quando terminar de lançar os custos.</>}
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={useSuggested}
          disabled={items.length === 0}
        >
          Aplicar preço sugerido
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
