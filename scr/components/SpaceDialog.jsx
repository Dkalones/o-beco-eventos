import db from "@/api/base44Client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { SPACE_COLORS } from "@/lib/booking";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AutoSaveStatus, useAutosave } from "@/hooks/useAutosave";

const EMPTY = {
  name: "",
  description: "",
  capacity: 80,
  buffer_hours: 2,
  color: SPACE_COLORS[0],
  active: true,
  notes: "",
};

export default function SpaceDialog({ open, onOpenChange, space, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [loadedFor, setLoadedFor] = useState(null);

  useEffect(() => {
    if (open) {
      setForm(space ? { ...EMPTY, ...space } : EMPTY);
      setLoadedFor(space?.id || "new");
    } else setLoadedFor(null);
  }, [open, space]);

  const autosaveStatus = useAutosave({
    enabled: open && loadedFor === (space?.id || "new") && !!space && !!form.name.trim(),
    value: form,
    save: (value) => db.entities.Space.update(space.id, {
      name: value.name, description: value.description,
      capacity: Number(value.capacity) || 0,
      buffer_hours: Number(value.buffer_hours) || 0,
      color: value.color, active: value.active, notes: value.notes,
    }),
  });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      description: form.description,
      capacity: Number(form.capacity) || 0,
      buffer_hours: Number(form.buffer_hours) || 0,
      color: form.color,
      active: form.active,
      notes: form.notes,
    };
    if (space) await db.entities.Space.update(space.id, payload);
    else await db.entities.Space.create(payload);
    setSaving(false);
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-[19px] tracking-tight">
            {space ? "Editar espaço" : "Novo espaço"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label className="field-label">Nome do espaço</Label>
            <Input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              placeholder="Salão principal, terraço, cozinha experimental..."
              required
            />
          </div>
          <div>
            <Label className="field-label">Descrição</Label>
            <Input
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              placeholder="Opcional"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="field-label">Capacidade (convidados)</Label>
              <Input
                type="number"
                min="0"
                value={form.capacity}
                onChange={(event) => setForm({ ...form, capacity: event.target.value })}
              />
            </div>
            <div>
              <Label className="field-label">Intervalo entre eventos (h)</Label>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={form.buffer_hours}
                onChange={(event) => setForm({ ...form, buffer_hours: event.target.value })}
              />
            </div>
          </div>
          <div>
            <Label className="field-label">Cor no calendário</Label>
            <div className="flex gap-2">
              {SPACE_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm({ ...form, color })}
                  className={`h-8 w-8 rounded-full transition-transform ${
                    form.color === color ? "scale-110 ring-2 ring-offset-2 ring-[#0F172A]" : ""
                  }`}
                  style={{ background: color }}
                  aria-label={color}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2.5">
            <div>
              <p className="text-[12.5px] font-medium text-foreground">Disponível para reservas</p>
              <p className="text-[11px] text-muted-foreground">Desative para pausar o espaço</p>
            </div>
            <Switch
              checked={form.active}
              onCheckedChange={(checked) => setForm({ ...form, active: checked })}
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
          {space ? <AutoSaveStatus status={autosaveStatus} /> : null}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button type="submit" disabled={saving} className="bg-[#2563EB] hover:bg-[#1D4ED8]">
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Salvar
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}