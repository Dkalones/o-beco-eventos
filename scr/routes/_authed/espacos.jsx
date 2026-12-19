import db from "@/api/base44Client";

import { useCallback, useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { DoorOpen, Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";

import PageHeader from "@/components/PageHeader";
import SpaceDialog from "@/components/SpaceDialog";
import ConfirmDialog from "@/components/ConfirmDialog";
import EmptyState from "@/components/EmptyState";

export const Route = createFileRoute("/_authed/espacos")({
  head: () => ({ meta: [{ title: "Espaços · OBECO Eventos" }] }),
  component: SpacesPage,
});

function SpacesPage() {
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialog, setDialog] = useState({ open: false, space: null });
  const [removeTarget, setRemoveTarget] = useState({ open: false, space: null });
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    if (!removeTarget.space) return;
    setBusy(true);
    await db.entities.Space.delete(removeTarget.space.id);
    setBusy(false);
    setRemoveTarget({ open: false, space: null });
    toast.success("Espaço excluído.");
    load();
  };

  const load = useCallback(async () => {
    setLoading(true);
    const result = await db.entities.Space.list({ sort: "name", limit: 100 });
    setSpaces(result.items ?? result);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <PageHeader
        eyebrow="Estrutura"
        title="Espaços"
        description="Salões, áreas e ambientes reserváveis, com capacidade e intervalo de limpeza."
        action={
          <button
            type="button"
            onClick={() => setDialog({ open: true, space: null })}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 text-[13.5px] font-semibold text-white shadow-[0_10px_24px_-12px_rgba(37,99,235,0.9)] transition-transform hover:-translate-y-0.5"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
            Novo espaço
          </button>
        }
      />

      <div className="mt-6">
        {loading ? (
          <div className="flex items-center justify-center rounded-2xl border border-border bg-card py-20">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : spaces.length === 0 ? (
          <EmptyState
            icon={DoorOpen}
            title="Nenhum espaço cadastrado"
            description="Cadastre os espaços reserváveis para começar a usar o calendário."
            action={
              <button
                type="button"
                onClick={() => setDialog({ open: true, space: null })}
                className="rounded-xl bg-[#2563EB] px-4 py-2 text-[12.5px] font-semibold text-white"
              >
                Novo espaço
              </button>
            }
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {spaces.map((space) => (
              <div key={space.id} className="surface p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ background: space.color || "#2563EB" }}
                    />
                    <div>
                      <p className="text-[14.5px] font-semibold text-foreground">{space.name}</p>
                      <p className="text-[11.5px] text-muted-foreground">
                        {space.description || "Sem descrição"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setDialog({ open: true, space })}
                      className="rounded-lg border border-border p-1.5 text-muted-foreground transition-colors hover:text-foreground"
                      title="Editar"
                    >
                      <Pencil className="h-3.5 w-3.5" strokeWidth={2} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setRemoveTarget({ open: true, space })}
                      className="rounded-lg border border-border p-1.5 text-muted-foreground transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                      title="Excluir"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                    <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      <Users className="h-3 w-3" strokeWidth={2} /> Capacidade
                    </p>
                    <p className="num mt-1 text-[15px] text-foreground">{space.capacity || "—"}</p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] px-3 py-2.5">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                      Intervalo
                    </p>
                    <p className="num mt-1 text-[15px] text-foreground">
                      {space.buffer_hours || 0}h
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      space.active === false ? "bg-[#94A3B8]" : "bg-[#15803D]"
                    }`}
                  />
                  <span className="text-[11.5px] text-muted-foreground">
                    {space.active === false ? "Pausado" : "Disponível para reservas"}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <SpaceDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((prev) => ({ ...prev, open }))}
        space={dialog.space}
        onSaved={load}
      />

      <ConfirmDialog
        open={removeTarget.open}
        onOpenChange={(open) => setRemoveTarget((prev) => ({ ...prev, open }))}
        title="Excluir espaço?"
        description={`"${removeTarget.space?.name || ""}" sairá da agenda. Os eventos já cadastrados permanecem com o nome do espaço registrado.`}
        busy={busy}
        onConfirm={remove}
      />
    </div>
  );
}