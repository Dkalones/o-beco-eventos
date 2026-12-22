import db from "@/api/base44Client";

import { useCallback, useEffect, useState } from "react";

import { windowsOverlap } from "@/lib/booking";
import { addMonths, endOfMonth, parseDay, startOfMonth, toISODay, todayISO } from "@/lib/format";

const EMPTY_MONTH = { reservations: 0, forecast: 0, received: 0, pending: 0, events: 0 };

const dayDiff = (later, earlier) =>
  Math.round((parseDay(later) - parseDay(earlier)) / 86400000);

export function useDashboardData() {
  const [state, setState] = useState({
    loading: true,
    demo: false,
    month: EMPTY_MONTH,
    upcoming: [],
    weekly: [],
    upcomingCount: 0,
    totalEvents: 0,
    alerts: [],
    conflicts: [],
    series: [],
  });

  const load = useCallback(async () => {
    const [reservationResult, paymentResult, spaceResult] = await Promise.all([
      db.entities.Reservation.list({ sort: "date", limit: 500 }),
      db.entities.Payment.list({ sort: "-date", limit: 500 }),
      db.entities.Space.list({ limit: 100 }),
    ]);

    const reservations = reservationResult.items ?? reservationResult;
    const payments = paymentResult.items ?? paymentResult;
    const spaces = spaceResult.items ?? spaceResult;
    const spaceById = Object.fromEntries(spaces.map((space) => [space.id, space]));

    const today = todayISO();
    const monthStart = toISODay(startOfMonth(new Date()));
    const monthEnd = toISODay(endOfMonth(new Date()));

    const monthReservations = reservations.filter(
      (item) => item.date >= monthStart && item.date <= monthEnd && item.status !== "cancelada",
    );
    const monthIds = new Set(monthReservations.map((item) => item.id));
    const forecast = monthReservations.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
    const received = payments
      .filter((payment) => monthIds.has(payment.reservation_id))
      .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0);

    const upcomingAll = reservations
      .filter((item) => item.date >= today && item.status !== "cancelada")
      .sort((a, b) =>
        `${a.date} ${a.start_time}`.localeCompare(`${b.date} ${b.start_time}`),
      );
    const weekEnd = toISODay((() => { const d = parseDay(today); d.setDate(d.getDate() + 6); return d; })());
    const weekly = upcomingAll
      .filter((item) => item.date <= weekEnd)
      .map((item) => ({
        ...item,
        space_name: spaceById[item.space_id]?.name || item.space_name || "Espaço a definir",
        space_color: spaceById[item.space_id]?.color || "#2563EB",
      }));
    const upcoming = upcomingAll.slice(0, 5).map((item) => ({
      ...item,
      space_color: spaceById[item.space_id]?.color || "#2563EB",
    }));

    const totalEvents = reservations.filter((item) => item.status !== "cancelada").length;

    // Payment alerts: balance still open on events overdue or due within 7 days.
    const paidByReservation = payments.reduce((acc, payment) => {
      acc[payment.reservation_id] =
        (acc[payment.reservation_id] || 0) + (Number(payment.amount) || 0);
      return acc;
    }, {});
    const alerts = reservations
      .filter((item) => item.status !== "cancelada")
      .map((item) => {
        const pending = (Number(item.price) || 0) - (paidByReservation[item.id] || 0);
        const due = item.due_date || item.date;
        return { ...item, pending, due, days: due ? dayDiff(due, today) : null };
      })
      .filter((item) => item.pending > 0.005 && item.days !== null && item.days <= 7)
      .sort((a, b) => String(a.due).localeCompare(String(b.due)));

    const byDay = reservations.reduce((acc, item) => {
      (acc[`${item.space_id}|${item.date}`] ||= []).push(item);
      return acc;
    }, {});
    const conflicts = [];
    Object.values(byDay).forEach((group) => {
      for (let i = 0; i < group.length; i += 1) {
        for (let j = i + 1; j < group.length; j += 1) {
          const a = group[i];
          const b = group[j];
          const blocking = ["pre_reserva", "aguardando_sinal", "confirmada", "concluida", "bloqueada"];
          if (!blocking.includes(a.status) || !blocking.includes(b.status)) continue;
          const buffer = spaceById[a.space_id]?.buffer_hours || 0;
          if (windowsOverlap(a, b, buffer)) {
            conflicts.push({
              a,
              b,
              date: a.date,
              space_name: spaceById[a.space_id]?.name || a.space_name || "Espaço não identificado",
            });
          }
        }
      }
    });

    // Forecast vs received for the last 6 months, matching the Financeiro page.
    const series = Array.from({ length: 6 }, (_, index) => {
      const date = addMonths(startOfMonth(new Date()), index - 5);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      const monthItems = reservations.filter(
        (item) => String(item.date || "").slice(0, 7) === monthKey && item.status !== "cancelada",
      );
      const ids = new Set(monthItems.map((item) => item.id));
      return {
        month: monthKey,
        name: date.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
        previsto: monthItems.reduce((sum, item) => sum + (Number(item.price) || 0), 0),
        recebido: payments
          .filter((payment) => ids.has(payment.reservation_id))
          .reduce((sum, payment) => sum + (Number(payment.amount) || 0), 0),
      };
    });

    setState({
      loading: false,
      demo: false,
      month: {
        reservations: monthReservations.length,
        events: monthReservations.filter((item) => item.status !== "pre_reserva").length,
        forecast,
        received,
        pending: forecast - received,
      },
      upcoming,
      weekly,
      upcomingCount: upcomingAll.length,
      totalEvents,
      alerts,
      conflicts,
      series,
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}