import db from "@/api/base44Client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import PageHeader from "@/components/PageHeader";
import StatCard from "@/components/StatCard";
import CategoryCostsChart from "@/components/finance/CategoryCostsChart";
import { brl, brlCompact, fmtDayShort, monthLabel, startOfMonth, addMonths, toISODay } from "@/lib/format";

export const Route = createFileRoute("/_authed/financeiro")({
  head: () => ({ meta: [{ title: "Financeiro · OBECO Eventos" }] }),
  component: FinancePage,
});

function FinancePage() {
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const [reservations, setReservations] = useState([]);
  const [payments, setPayments] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [budgetItems, setBudgetItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const from = useMemo(() => toISODay(addMonths(startOfMonth(new Date()), -5)), []);

  const load = useCallback(async () => {
    setLoading(true);
    const [reservationList, paymentList, expenseList, budgetList] = await Promise.all([
      db.entities.Reservation.filter({ date: { $gte: from } }, { limit: 500 }),
      db.entities.Payment.filter({ date: { $gte: from } }, { limit: 500 }),
      db.entities.Expense.filter({ date: { $gte: from } }, { limit: 500 }),
      db.entities.BudgetItem.list({ limit: 500 }),
    ]);
    setReservations(reservationList.items ?? reservationList);
    setPayments(paymentList.items ?? paymentList);
    setExpenses(expenseList.items ?? expenseList);
    setBudgetItems(budgetList.items ?? budgetList);
    setLoading(false);
  }, [from]);

  useEffect(() => {
    load();
  }, [load]);

  const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}`;

  const monthReservations = reservations.filter(
    (item) => String(item.date || "").slice(0, 7) === key && item.status !== "cancelada",
  );
  const monthIds = new Set(monthReservations.map((item) => item.id));

  const forecast = monthReservations.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
  const received = payments
    .filter((item) => monthIds.has(item.reservation_id))
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const realCost = expenses
    .filter((item) => monthIds.has(item.reservation_id))
    .reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const pending = forecast - received;

  const chartData = Array.from({ length: 6 }, (_, index) => {
    const date = addMonths(cursor, index - 5);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const ids = new Set(
      reservations
        .filter((item) => String(item.date || "").slice(0, 7) === monthKey && item.status !== "cancelada")
        .map((item) => item.id),
    );
    return {
      name: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      previsto: reservations
        .filter((item) => ids.has(item.id))
        .reduce((sum, item) => sum + (Number(item.price) || 0), 0),
      recebido: payments
        .filter((item) => ids.has(item.reservation_id))
        .reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    };
  });

  const categoryMap = {};
  budgetItems
    .filter((item) => monthIds.has(item.reservation_id))
    .forEach((item) => {
      const key = item.category || "Outros";
      categoryMap[key] = categoryMap[key] || { name: key, previsto: 0, realizado: 0 };
      categoryMap[key].previsto += (Number(item.quantity) || 0) * (Number(item.unit_price) || 0);
    });
  expenses
    .filter((item) => monthIds.has(item.reservation_id))
    .forEach((item) => {
      const key = item.category || "Outros";
      categoryMap[key] = categoryMap[key] || { name: key, previsto: 0, realizado: 0 };
      categoryMap[key].realizado += Number(item.amount) || 0;
    });
  const categoryData = Object.values(categoryMap).sort(
    (a, b) => Math.max(b.previsto, b.realizado) - Math.max(a.previsto, a.realizado),
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-28 pt-7 md:px-10 md:pb-14 md:pt-10">
      <PageHeader
        eyebrow="Orçamento e resultados"
        title="Financeiro"
        description="Previsto versus realizado, valores recebidos e pendentes por evento."
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCursor(addMonths(cursor, -1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
            >
              <ChevronLeft className="h-4 w-4" strokeWidth={2} />
            </button>
            <span className="font-display min-w-[130px] text-center text-[14px] font-semibold text-foreground first-letter:uppercase">
              {monthLabel(cursor)}
            </span>
            <button
              type="button"
              onClick={() => setCursor(addMonths(cursor, 1))}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        }
      />

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">
        <StatCard label="Faturamento previsto" value={brl(forecast)} hint={`${monthReservations.length} eventos`} accent />
        <StatCard label="Recebido" value={brl(received)} hint="pagamentos do mês" />
        <StatCard label="A receber" value={brl(pending)} hint="saldo em aberto" />
        <StatCard
          label="Resultado real"
          value={brl(forecast - realCost)}
          hint={`custo real ${brlCompact(realCost)}`}
        />
      </div>

      <section className="surface mt-4 p-5">
        <p className="eyebrow">Últimos 6 meses</p>
        <div className="mt-4 h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} barGap={6}>
              <CartesianGrid vertical={false} stroke="#E2E8F0" />
              <XAxis
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickFormatter={(value) => brlCompact(value)}
                width={78}
              />
              <Tooltip
                formatter={(value) => brl(value)}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #E2E8F0",
                  fontSize: 12,
                }}
              />
              <Bar dataKey="previsto" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={26} />
              <Bar dataKey="recebido" fill="#A3E635" radius={[6, 6, 0, 0]} maxBarSize={26} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-2 flex items-center gap-4 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" /> Previsto
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#A3E635]" /> Recebido
          </span>
        </div>
      </section>

      <CategoryCostsChart data={categoryData} />

      <section className="surface mt-4 overflow-hidden">
        <div className="border-b border-border px-5 py-4">
          <h2 className="font-display text-[17px] font-semibold tracking-tight text-foreground">
            Eventos do mês
          </h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : monthReservations.length === 0 ? (
          <p className="px-5 py-12 text-center text-[13px] text-muted-foreground">
            Nenhum evento com movimento neste mês.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left">
              <thead>
                <tr className="border-b border-border bg-[#F8FAFC] text-[10.5px] uppercase tracking-[0.08em] text-muted-foreground">
                  <th className="px-5 py-2.5 font-semibold">Evento</th>
                  <th className="px-3 py-2.5 font-semibold">Data</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Valor</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Recebido</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Pendente</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Resultado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {monthReservations
                  .sort((a, b) => String(a.date).localeCompare(String(b.date)))
                  .map((item) => {
                    const paid = payments
                      .filter((payment) => payment.reservation_id === item.id)
                      .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);
                    const cost = expenses
                      .filter((expense) => expense.reservation_id === item.id)
                      .reduce((sum, expense) => sum + (Number(expense.amount) || 0), 0);
                    const result = (Number(item.price) || 0) - cost;
                    return (
                      <tr key={item.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-5 py-3">
                          <Link
                            to="/reservas/$reservationId"
                            params={{ reservationId: item.id }}
                            className="text-[13px] font-medium text-foreground hover:text-[#2563EB]"
                          >
                            {item.title}
                          </Link>
                          <p className="text-[11px] text-muted-foreground">{item.space_name}</p>
                        </td>
                        <td className="px-3 py-3 text-[12.5px] text-muted-foreground">
                          {fmtDayShort(item.date)}
                        </td>
                        <td className="num px-3 py-3 text-right text-[12.5px]">{brl(item.price)}</td>
                        <td className="num px-3 py-3 text-right text-[12.5px] text-[#15803D]">
                          {brl(paid)}
                        </td>
                        <td className="num px-3 py-3 text-right text-[12.5px] text-[#EA580C]">
                          {brl((Number(item.price) || 0) - paid)}
                        </td>
                        <td
                          className="num px-5 py-3 text-right text-[12.5px]"
                          style={{ color: result < 0 ? "#DC2626" : "#0F172A" }}
                        >
                          {brl(result)}
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}