import db from "@/api/base44Client";

import { useEffect, useState } from "react";
import { Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AutoSaveStatus, useAutosave } from "@/hooks/useAutosave";

const EMPTY = { name: "", phone: "", email: "", document: "", notes: "" };

export default function ClientDialog({ open, onOpenChange, client, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [loadedFor, setLoadedFor] = useState(null);

  useEffect(() => {
    if (open) {
      setForm(client ? { ...EMPTY, ...client } : EMPTY);
      setLoadedFor(client?.id || "new");
    } else setLoadedFor(null);
  }, [open, client]);

  const autosaveStatus = useAutosave({
    enabled: open && loadedFor === (client?.id || "new") && !!client && !!form.name.trim(),
    value: form,
    save: (value) => db.entities.Client.update(client.id, {
      name: value.name, phone: value.phone, email: value.email,
      document: value.document, notes: value.notes,
    }),
  });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      phone: form.phone,
      email: form.email,
      document: form.document,
      notes: form.notes,
    };
    if (client) await db.entities.Client.update(client.id, payload);
    else await db.entities.Client.create(payload);
    setSaving(false);
    onOpenChange(false);
    onSaved();
  };

  const remove = async () => {
    await db.entities.Client.delete(client.id);
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-[19px] tracking-tight">
            {client ? "Editar cliente" : "Novo cliente"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label className="field-label">Nome</Label>
            <Input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="field-label">Telefone</Label>
              <Input
                value={form.phone}
                onChange={(event) => setForm({ ...form, phone: event.target.value })}
                placeholder="(00) 00000-0000"
              />
            </div>
            <div>
              <Label className="field-label">CPF / CNPJ</Label>
              <Input
                value={form.document}
                onChange={(event) => setForm({ ...form, document: event.target.value })}
              />
            </div>
          </div>
          <div>
            <Label className="field-label">E-mail</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </div>
          <div>
            <Label className="field-label">Observações</Label>
            <Textarea
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
              rows={2}
            />
          </div>
          {client ? <AutoSaveStatus status={autosaveStatus} /> : null}
          <div className="flex items-center justify-between pt-1">
            {client ? (
              <Button
                type="button"
                variant="outline"
                onClick={remove}
                className="text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
              >
                <Trash2 className="h-3.5 w-3.5" strokeWidth={2} />
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={saving} className="bg-[#2563EB] hover:bg-[#1D4ED8]">
                {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                Salvar
              </Button>
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}