import { useEffect, useState } from "react";
import { AlertTriangle, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { saveReservation } from "@/lib/server-fns";
import { todayISO } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function BlockDateDialog({ open, onOpenChange, spaces, defaultDate, onSaved }) {
  const save = saveReservation;
  const [date, setDate] = useState(todayISO());
  const [spaceId, setSpaceId] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDate(defaultDate || todayISO());
    setSpaceId(spaces[0]?.id || "");
    setReason("");
    setError("");
  }, [open, defaultDate, spaces]);

  const submit = async (event) => {
    event.preventDefault();
    if (!spaceId) {
      setError("Escolha o espaço que ficará indisponível.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const result = await save({
        data: {
          title: reason.trim() ? `Bloqueado · ${reason.trim()}` : "Data bloqueada",
          event_type: "Outro",
          space_id: spaceId,
          date,
          start_time: "00:00",
          end_time: "23:59",
          guests: 0,
          status: "bloqueada",
          services: [],
          price: 0,
          due_date: "",
          margin: 0,
          notes: reason.trim(),
        },
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onOpenChange(false);
      toast.success("Data bloqueada na agenda.");
      onSaved?.();
    } catch (e) {
      setError(e?.message || "Não foi possível bloquear a data.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-[20px] tracking-tight">
            Bloquear data
          </DialogTitle>
          <DialogDescription>
            Reserva o espaço pelo dia inteiro para manutenção, feriado ou folga.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4 pt-1">
          <div>
            <Label className="field-label">Data</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
          </div>

          <div>
            <Label className="field-label">Espaço</Label>
            <Select value={spaceId} onValueChange={setSpaceId}>
              <SelectTrigger>
                <SelectValue placeholder="Escolher espaço" />
              </SelectTrigger>
              <SelectContent>
                {spaces.map((space) => (
                  <SelectItem key={space.id} value={space.id}>
                    {space.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {spaces.length === 0 ? (
              <p className="mt-1 text-[11.5px] text-muted-foreground">
                Cadastre um espaço primeiro.
              </p>
            ) : null}
          </div>

          <div>
            <Label className="field-label">Motivo (opcional)</Label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Manutenção, feriado, folga da equipe..."
            />
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] p-3 text-[12.5px] text-[#991B1B]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.2} />
              <span>{error}</span>
            </div>
          ) : null}

          <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={saving || spaces.length === 0}
              className="bg-[#0F172A] hover:bg-[#1E293B]"
            >
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Bloquear data
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}