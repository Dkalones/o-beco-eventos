import db from "@/api/base44Client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Search } from "lucide-react";

import { brl } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export default function CostPickerDialog({ open, onOpenChange, reservationId, addedIds, onAdded }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [adding, setAdding] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    db.entities.CostItem.list({ sort: "name", limit: 500 }).then((result) => {
      setItems((result.items ?? result).filter((item) => item.active !== false));
      setLoading(false);
    });
  }, [open]);

  const categories = useMemo(
    () => [...new Set(items.map((item) => item.category))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [items],
  );

  const filtered = items.filter(
    (item) =>
      (!category || item.category === category) &&
      `${item.name} ${item.category}`.toLowerCase().includes(search.toLowerCase()),
  );

  const add = async (item) => {
    setAdding(item.id);
    await db.entities.BudgetItem.create({
      reservation_id: reservationId,
      name: item.name,
      category: item.category,
      unit: item.unit || "",
      quantity: 1,
      unit_price: Number(item.reference_price) || 0,
      cost_item_id: item.id,
    });
    setAdding("");
    onAdded();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-display text-[19px] tracking-tight">
            Adicionar custos previstos
          </DialogTitle>
        </DialogHeader>
        <div className="rounded-xl bg-[#F8FAFC] p-3">
          <p className="text-[12px] font-semibold text-foreground">Escolha o que será necessário para este evento</p>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">Selecione os itens da biblioteca. Depois, na tabela do orçamento, ajuste a quantidade e o preço unitário conforme o tamanho e as necessidades da festa. Você pode adicionar vários itens.</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar alimento, equipe, transporte..."
              className="pl-9"
            />
          </div>
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="h-10 rounded-md border border-input bg-background px-3 text-[13px] text-foreground"
          >
            <option value="">Todas as categorias</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="max-h-[52vh] divide-y divide-border overflow-y-auto rounded-xl border border-border">
            {filtered.map((item) => {
              const added = addedIds.includes(item.id);
              return (
                <div key={item.id} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-foreground">{item.name}</p>
                    <p className="truncate text-[11.5px] text-muted-foreground">
                      {item.category} · unidade: {item.unit || "un"} · preço de referência: {brl(item.reference_price)}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant={added ? "outline" : "default"}
                    disabled={added || adding === item.id}
                    onClick={() => add(item)}
                    className={added ? "" : "bg-[#2563EB] hover:bg-[#1D4ED8]"}
                  >
                    {adding === item.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : added ? (
                      "Adicionado"
                    ) : (
                      "Adicionar"
                    )}
                  </Button>
                </div>
              );
            })}
            {filtered.length === 0 ? (
              <p className="px-3 py-8 text-center text-[12.5px] text-muted-foreground">
                Nenhum item encontrado na biblioteca.
              </p>
            ) : null}
          </div>
        )}

        <div className="flex justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Concluir
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}