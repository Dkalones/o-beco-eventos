import db from "@/api/base44Client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AutoSaveStatus, useAutosave } from "@/hooks/useAutosave";

const EMPTY = { name: "", category: "", unit: "un", reference_price: 0, active: true };

export default function CostItemDialog({ open, onOpenChange, item, categories, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [loadedFor, setLoadedFor] = useState(null);

  useEffect(() => {
    if (open) {
      setForm(item ? { ...EMPTY, ...item } : EMPTY);
      setLoadedFor(item?.id || "new");
    } else setLoadedFor(null);
  }, [open, item]);

  const autosaveStatus = useAutosave({
    enabled: open && loadedFor === (item?.id || "new") && !!item && !!form.name.trim() && !!form.category.trim(),
    value: form,
    save: (value) => db.entities.CostItem.update(item.id, {
      name: value.name, category: value.category, unit: value.unit,
      reference_price: Number(value.reference_price) || 0, active: value.active,
    }),
  });

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    const payload = {
      name: form.name,
      category: form.category,
      unit: form.unit,
      reference_price: Number(form.reference_price) || 0,
      active: form.active,
    };
    if (item) await db.entities.CostItem.update(item.id, payload);
    else await db.entities.CostItem.create(payload);
    setSaving(false);
    onOpenChange(false);
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-[19px] tracking-tight">
            {item ? "Editar custo" : "Novo custo"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label className="field-label">Nome do custo</Label>
            <Input
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="field-label">Categoria</Label>
              <Input
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                list="cost-categories"
                required
              />
              <datalist id="cost-categories">
                {categories.map((category) => (
                  <option key={category} value={category} />
                ))}
              </datalist>
            </div>
            <div>
              <Label className="field-label">Unidade</Label>
              <Input
                value={form.unit}
                onChange={(event) => setForm({ ...form, unit: event.target.value })}
                placeholder="kg, diária, un"
              />
            </div>
          </div>
          <div>
            <Label className="field-label">Preço de referência (R$)</Label>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={form.reference_price}
              onChange={(event) => setForm({ ...form, reference_price: event.target.value })}
            />
          </div>
          <div className="flex items-center justify-between rounded-xl bg-[#F8FAFC] px-3 py-2.5">
            <p className="text-[12.5px] font-medium text-foreground">Ativo na biblioteca</p>
            <Switch
              checked={form.active}
              onCheckedChange={(checked) => setForm({ ...form, active: checked })}
            />
          </div>
          {item ? <AutoSaveStatus status={autosaveStatus} /> : null}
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