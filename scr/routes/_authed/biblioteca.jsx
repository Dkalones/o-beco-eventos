import db from "@/api/base44Client";
import { seedCostLibrary } from "@/lib/cost-library-seed";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { BookOpen, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import PageHeader from "@/components/PageHeader";
import CostItemDialog from "@/components/CostItemDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";
import { brl } from "@/lib/format";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/_authed/biblioteca")({
  head: () => ({ meta: [{ title: "Biblioteca de custos · OBECO Eventos" }] }),
  component: LibraryPage,
});

function LibraryPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [dialog, setDialog] = useState({ open: false, item: null });
  const [removeTarget, setRemoveTarget] = useState({ open: false, item: null });
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!removeTarget.item) return;
    setBusy(true);
    await db.entities.CostItem.delete(removeTarget.item.id);
    setBusy(false);
    setRemoveTarget({ open: false, item: null });
    toast.success("Custo excluído.");
    load();
  };

  const load = useCallback(async () => {
    setLoading(true);
    await seedCostLibrary(db);
    const result = await db.entities.CostItem.list({ sort: "name", limit: 500 });
    setItems(result.items ?? result);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const categories = useMemo(
    () => [...new Set(items.map((item) => item.category))].sort((a, b) => a.localeCompare(b, "pt-BR")),
    [items],
  );

  const filtered = items.filter(
    (item) =>
      (!category || item.category === category) &&
      `${item.name} ${item.category}`.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <PageHeader
        eyebrow="Base operacional"
        title="Biblioteca de custos"
        description="Preços de referência usados para montar o orçamento de cada evento."
        action={
          <button
            type="button"
            onClick={() => setDialog({ open: true, item: null })}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.9)] transition-transform hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Novo custo
          </button>
        }
      />

      <div className="mt-6 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar custo"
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

      <div className="mt-4">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-card py-20">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="Nenhum custo encontrado"
            description="Cadastre os custos de referência para agilizar os próximos orçamentos."
          />
        ) : (
          <div className="surface overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-left">
                <thead>
                  <tr className="border-b border-border bg-[#F8FAFC] text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                    <th className="px-4 py-2.5 font-semibold">Item</th>
                    <th className="px-3 py-2.5 font-semibold">Categoria</th>
                    <th className="px-3 py-2.5 font-semibold">Unidade</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Referência</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-4 py-2.5">
                        <p className="text-[13px] font-medium text-foreground">{item.name}</p>
                        {item.active === false ? (
                          <span className="text-[10.5px] font-semibold uppercase tracking-wide text-[#94A3B8]">
                            inativo
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2.5 text-[12.5px] text-muted-foreground">{item.category}</td>
                      <td className="px-3 py-2.5 text-[12.5px] text-muted-foreground">
                        {item.unit || "—"}
                      </td>
                      <td className="num px-3 py-2.5 text-right text-[12.5px]">
                        {brl(item.reference_price)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setDialog({ open: true, item })}
                            className="rounded-lg border border-border p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                            title="Editar"
                          >
                            <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRemoveTarget({ open: true, item })}
                            className="rounded-lg border border-border p-1.5 text-muted-foreground transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                            title="Excluir"
                          >
                            <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        <p className="mt-3 text-[11.5px] text-muted-foreground">
          {filtered.length} itens exibidos · {items.length} cadastrados. Alterar a referência não muda
          orçamentos já lançados.
        </p>
      </div>

      <CostItemDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        item={dialog.item}
        categories={categories}
        onSaved={load}
      />

      <ConfirmDialog
        open={removeTarget.open}
        onOpenChange={(open) => setRemoveTarget((prev) => ({ ...prev, open }))}
        title="Excluir custo?"
        description={`"${removeTarget.item?.name || ""}" sairá da biblioteca. Orçamentos já lançados não são alterados.`}
        busy={busy}
        onConfirm={remove}
      />
    </div>
  );
}