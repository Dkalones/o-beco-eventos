import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { brl, brlCompact } from "@/lib/format";

export default function CategoryCostsChart({ data }) {
  const series = data ?? [];

  return (
    <section className="surface mt-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Custos por categoria</p>
          <h2 className="font-display mt-1 text-[17px] font-semibold tracking-tight text-foreground">
            Previsto x realizado
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Onde o dinheiro está indo nos eventos do mês selecionado.
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" /> Previsto
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#F97316]" /> Realizado
          </span>
        </div>
      </div>

      {series.length === 0 ? (
        <p className="py-10 text-center text-[13px] text-muted-foreground">
          Nenhum custo previsto ou lançado nos eventos deste mês.
        </p>
      ) : (
        <div className="mt-4 w-full" style={{ height: Math.max(180, series.length * 44 + 40) }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} layout="vertical" barGap={4} margin={{ left: 4, right: 12 }}>
              <CartesianGrid horizontal={false} stroke="#E2E8F0" />
              <XAxis
                type="number"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "#64748B" }}
                tickFormatter={(value) => brlCompact(value)}
              />
              <YAxis
                type="category"
                dataKey="name"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: "#334155" }}
                width={104}
              />
              <Tooltip
                formatter={(value, name) => [
                  brl(value),
                  name === "previsto" ? "Previsto" : "Realizado",
                ]}
                contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }}
              />
              <Bar dataKey="previsto" fill="#2563EB" radius={[0, 6, 6, 0]} maxBarSize={14} />
              <Bar dataKey="realizado" fill="#F97316" radius={[0, 6, 6, 0]} maxBarSize={14} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}