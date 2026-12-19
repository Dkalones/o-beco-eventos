import { brl } from "@/lib/format";

const tone = (value) => (value < 0 ? "#DC2626" : "#0F172A");

export default function FinancialSummary({ price, budgetTotal, expensesTotal, paymentsTotal, guests }) {
  const pending = (price || 0) - paymentsTotal;
  const estimated = (price || 0) - budgetTotal;
  const real = (price || 0) - expensesTotal;

  const items = [
    { label: "Valor do evento", value: brl(price), accent: true },
    { label: "Custo previsto", value: brl(budgetTotal) },
    { label: "Custo real", value: brl(expensesTotal) },
    { label: "Recebido", value: brl(paymentsTotal) },
    { label: "A receber", value: brl(pending), color: pending > 0 ? "#EA580C" : "#15803D" },
    { label: "Resultado real", value: brl(real), color: tone(real) },
  ];

  return (
    <div className="surface overflow-hidden">
      <div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
        {items.map((item) => (
          <div key={item.label} className="p-4">
            <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              {item.label}
            </p>
            <p
              className="num mt-2 text-[16px] leading-none"
              style={{ color: item.accent ? "#2563EB" : item.color || "#0F172A" }}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-border bg-[#F8FAFC] px-4 py-2.5 text-[11.5px] text-muted-foreground">
        <span>
          Custo previsto por convidado:{" "}
          <strong className="font-semibold text-foreground">
            {brl(budgetTotal / Math.max(1, guests || 1))}
          </strong>
        </span>
        <span>
          Lucro estimado:{" "}
          <strong className="font-semibold" style={{ color: tone(estimated) }}>
            {brl(estimated)}
          </strong>
        </span>
      </div>
    </div>
  );
}