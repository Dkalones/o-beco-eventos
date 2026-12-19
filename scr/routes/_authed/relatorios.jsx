import db from "@/api/base44Client";

import { useCallback, useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileDown, Loader2 } from "lucide-react";
import { jsPDF } from "jspdf";

import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import { brl, fmtDay } from "@/lib/format";

export const Route = createFileRoute("/_authed/relatorios")({
  head: () => ({ meta: [{ title: "Relatórios · OBECO Eventos" }] }),
  component: ReportsPage,
});

function ReportsPage() {
  const [reservations, setReservations] = useState([]);
  const [budget, setBudget] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [reservationResult, budgetResult, expenseResult] = await Promise.all([
      db.entities.Reservation.list({ sort: "-date", limit: 500 }),
      db.entities.BudgetItem.list({ limit: 1000 }),
      db.entities.Expense.list({ limit: 1000 }),
    ]);
    setReservations(reservationResult.items ?? reservationResult);
    setBudget(budgetResult.items ?? budgetResult);
    setExpenses(expenseResult.items ?? expenseResult);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = reservations
    .filter((item) => item.status !== "cancelada")
    .map((item) => {
      const planned = budget
        .filter((line) => line.reservation_id === item.id)
        .reduce((sum, line) => sum + (Number(line.quantity) || 0) * (Number(line.unit_price) || 0), 0);
      const real = expenses
        .filter((line) => line.reservation_id === item.id)
        .reduce((sum, line) => sum + (Number(line.amount) || 0), 0);
      return {
        ...item,
        planned,
        real,
        result: (Number(item.price) || 0) - real,
        estimated: (Number(item.price) || 0) - planned,
      };
    });

  const totals = rows.reduce(
    (acc, row) => ({
      price: acc.price + (Number(row.price) || 0),
      planned: acc.planned + row.planned,
      real: acc.real + row.real,
      result: acc.result + row.result,
    }),
    { price: 0, planned: 0, real: 0, result: 0 },
  );

  const exportPdf = () => {
    const money = (value) => brl(value).replace(/\u00A0/g, " ");
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const left = 40;
    const right = pageW - 40;

    const drawHeader = () => {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(18);
      doc.setTextColor(15, 23, 42);
      doc.text("OBECO Eventos", left, 52);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.setTextColor(71, 85, 105);
      doc.text("Relatório de eventos", left, 70);

      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Gerado em ${new Date().toLocaleDateString("pt-BR")} · ${rows.length} evento(s)`,
        left,
        86,
      );

      doc.setDrawColor(226, 232, 240);
      doc.setFillColor(248, 250, 252);
      doc.roundedRect(left, 100, right - left, 46, 6, 6, "FD");

      const summary = [
        ["Faturamento", money(totals.price)],
        ["Custo previsto", money(totals.planned)],
        ["Custo real", money(totals.real)],
        ["Resultado", money(totals.result)],
      ];
      const colW = (right - left) / 4;
      summary.forEach(([label, value], index) => {
        const x = left + 12 + index * colW;
        doc.setFontSize(7.5);
        doc.setTextColor(100, 116, 139);
        doc.text(label.toUpperCase(), x, 117);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(11);
        doc.setTextColor(15, 23, 42);
        doc.text(value, x, 134);
        doc.setFont("helvetica", "normal");
      });

      doc.setFillColor(241, 245, 249);
      doc.rect(left, 160, right - left, 18, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      doc.text("EVENTO", left + 6, 172);
      doc.text("DATA", 250, 172);
      doc.text("VALOR", 345, 172, { align: "right" });
      doc.text("CUSTO PREV.", 425, 172, { align: "right" });
      doc.text("CUSTO REAL", 490, 172, { align: "right" });
      doc.text("RESULTADO", right - 6, 172, { align: "right" });
      doc.setFont("helvetica", "normal");
    };

    drawHeader();

    let y = 190;
    rows.forEach((row) => {
      if (y > pageH - 50) {
        doc.addPage();
        drawHeader();
        y = 190;
      }
      doc.setFontSize(8.5);
      doc.setTextColor(15, 23, 42);
      doc.text(String(row.title || "").slice(0, 42), left + 6, y);
      doc.setTextColor(100, 116, 139);
      doc.text(fmtDay(row.date), 250, y);
      doc.setTextColor(15, 23, 42);
      doc.text(money(row.price), 345, y, { align: "right" });
      doc.setTextColor(100, 116, 139);
      doc.text(money(row.planned), 425, y, { align: "right" });
      doc.text(money(row.real), 490, y, { align: "right" });
      if (row.result < 0) doc.setTextColor(220, 38, 38);
      else doc.setTextColor(21, 128, 61);
      doc.text(money(row.result), right - 6, y, { align: "right" });

      doc.setDrawColor(241, 245, 249);
      doc.line(left, y + 5, right, y + 5);
      y += 17;
    });

    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i += 1) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text(`Página ${i} de ${pages}`, right, pageH - 24, { align: "right" });
    }

    doc.save("relatorio-obeco-eventos.pdf");
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <PageHeader
        eyebrow="Acompanhamento"
        title="Relatórios"
        description="Resultado de cada evento: orçamento previsto, custo real e margem obtida."
        action={
          <button
            type="button"
            onClick={exportPdf}
            disabled={loading || rows.length === 0}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-border bg-card px-5 text-[13.5px] font-semibold text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" strokeWidth={2.2} />
            Gerar PDF
          </button>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatCard label="Faturamento" value={brl(totals.price)} hint={`${rows.length} eventos`} accent />
        <StatCard label="Custo previsto" value={brl(totals.planned)} hint="orçamentos lançados" />
        <StatCard label="Custo real" value={brl(totals.real)} hint="despesas lançadas" />
        <StatCard
          label="Resultado real"
          value={brl(totals.result)}
          hint={`margem ${totals.price ? Math.round((totals.result / totals.price) * 100) : 0}%`}
        />
      </div>

      <section className="surface mt-4 overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : rows.length === 0 ? (
          <p className="px-5 py-12 text-center text-[13px] text-muted-foreground">
            Nenhum evento registrado ainda.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left">
              <thead>
                <tr className="border-b border-border bg-[#F8FAFC] text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Evento</th>
                  <th className="px-3 py-2.5 font-semibold">Data</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Valor</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Custo previsto</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Custo real</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-5 py-3">
                      <Link
                        to="/reservas/$reservationId"
                        params={{ reservationId: row.id }}
                        className="text-[13px] font-medium text-foreground hover:text-[#2563EB]"
                      >
                        {row.title}
                      </Link>
                      <p className="text-[11px] text-muted-foreground">
                        {row.space_name} · {row.client_name || "Sem cliente"}
                      </p>
                    </td>
                    <td className="px-3 py-3 text-[12.5px] text-muted-foreground">{fmtDay(row.date)}</td>
                    <td className="num px-3 py-3 text-right text-[12.5px]">{brl(row.price)}</td>
                    <td className="num px-3 py-3 text-right text-[12.5px] text-muted-foreground">
                      {brl(row.planned)}
                    </td>
                    <td className="num px-3 py-3 text-right text-[12.5px]">{brl(row.real)}</td>
                    <td
                      className="num px-5 py-3 text-right text-[12.5px]"
                      style={{ color: row.result < 0 ? "#DC2626" : "#15803D" }}
                    >
                      {brl(row.result)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}