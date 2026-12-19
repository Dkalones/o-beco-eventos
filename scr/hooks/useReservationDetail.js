import db from "@/api/base44Client";

import { useCallback, useEffect, useState } from "react";

export function useReservationDetail(id) {
  const [state, setState] = useState({
    loading: true,
    missing: false,
    reservation: null,
    budget: [],
    expenses: [],
    payments: [],
  });

  const load = useCallback(async () => {
    try {
      const [reservation, budget, expenses, payments] = await Promise.all([
        db.entities.Reservation.get(id),
        db.entities.BudgetItem.filter({ reservation_id: id }, { limit: 300 }),
        db.entities.Expense.filter({ reservation_id: id }, { limit: 300 }),
        db.entities.Payment.filter({ reservation_id: id }, { limit: 300 }),
      ]);
      setState({
        loading: false,
        missing: false,
        reservation,
        budget: budget.items ?? budget,
        expenses: expenses.items ?? expenses,
        payments: payments.items ?? payments,
      });
    } catch {
      setState((prev) => ({ ...prev, loading: false, missing: true }));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}