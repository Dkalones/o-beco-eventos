import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, Clock, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { sendPaymentReminders } from "@/lib/server-fns";
import { brl, fmtDay } from "@/lib/format";

const dueLabel = (days) => {
  if (days < 0) {
    const n = Math.abs(days);
    return `Atrasado há ${n} ${n === 1 ? "dia" : "dias"}`;
  }
  if (days === 0) return "Vence hoje";
  return `Vence em ${days} ${days === 1 ? "dia" : "dias"}`;
};

export default function PaymentAlerts({ alerts }) {
  const send = sendPaymentReminders;
  const [sending, setSending] = useState(false);

  if (!alerts || alerts.length === 0) return null;

  const sendEmail = async () => {
    setSending(true);
    try {
      const result = await send();
      if (!result.ok) {
        toast.error(result.error || "Não foi possível enviar os lembretes.");
        return;
      }
      toast.success(
        result.sent === 1
          ? "Lembrete enviado por e-mail."
          : `Lembrete enviado para ${result.sent} pessoas.`,
      );
    } catch {
      toast.error("Não foi possível enviar os lembretes.");
    } finally {
      setSending(false);
    }
  };

  return (
    <section className="surface mt-4 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2.5 border-b border-border bg-[#FEF2F2] px-4 py-3">
        <AlertCircle className="h-4 w-4 shrink-0 text-[#B91C1C]" strokeWidth={2.2} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-semibold text-[#991B1B]">
            Alertas de pagamento
          </p>
          <p className="text-[11.5px] text-[#B91C1C]/85">
            {alerts.length} evento{alerts.length > 1 ? "s" : ""} com saldo vencido ou vencendo nos
            próximos 7 dias.
          </p>
        </div>
        <button
          type="button"
          onClick={sendEmail}
          disabled={sending}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#FCA5A5] bg-card px-3 py-1.5 text-[11.5px] font-semibold text-[#991B1B] transition-colors hover:bg-[#FEF2F2] disabled:opacity-50"
        >
          {sending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2.2} />
          ) : (
            <Mail className="h-3.5 w-3.5" strokeWidth={2.2} />
          )}
          Enviar por e-mail
        </button>
      </div>

      <div className="divide-y divide-border">
        {alerts.map((item) => {
          const overdue = item.days < 0;
          return (
            <Link
              key={item.id}
              to="/reservas/$reservationId"
              params={{ reservationId: item.id }}
              className="group flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[#F8FAFC]"
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  overdue ? "bg-[#FEE2E2] text-[#DC2626]" : "bg-[#FEF3C7] text-[#B45309]"
                }`}
              >
                {overdue ? (
                  <AlertCircle className="h-4 w-4" strokeWidth={2} />
                ) : (
                  <Clock className="h-4 w-4" strokeWidth={2} />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-foreground">{item.title}</p>
                <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                  {item.space_name || "Espaço"} · vencimento {fmtDay(item.due)}
                  {item.client_name ? ` · ${item.client_name}` : ""}
                </p>
              </div>

              <div className="shrink-0 text-right">
                <p className="num text-[13.5px] text-[#EA580C]">{brl(item.pending)}</p>
                <span
                  className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                    overdue
                      ? "bg-[#FEE2E2] text-[#991B1B]"
                      : "bg-[#FEF3C7] text-[#8A4B08]"
                  }`}
                >
                  {dueLabel(item.days)}
                </span>
              </div>

              <ArrowRight
                className="hidden h-3.5 w-3.5 shrink-0 text-muted-foreground/50 transition-transform group-hover:translate-x-0.5 sm:block"
                strokeWidth={2}
              />
            </Link>
          );
        })}
      </div>
    </section>
  );
}