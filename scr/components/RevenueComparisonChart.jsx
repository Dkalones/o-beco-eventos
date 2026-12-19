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

export default function RevenueComparisonChart({ data }) {
  const series = data ?? [];
  const previstoTotal = series.reduce((sum, item) => sum + (item.previsto || 0), 0);
  const recebidoTotal = series.reduce((sum, item) => sum + (item.recebido || 0), 0);

  return (
    <div className="surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="eyebrow">Comparativo financeiro</p>
          <h2 className="font-display mt-1 text-[17px] font-semibold tracking-tight text-foreground">
            Previsto x recebido
          </h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            Últimos 6 meses · previsto {brl(previstoTotal)} · recebido {brl(recebidoTotal)}
          </p>
        </div>
        <div className="flex items-center gap-4 text-[11.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#2563EB]" /> Previsto
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#A3E635]" /> Recebido
          </span>
        </div>
      </div>

      <div className="mt-4 h-[240px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={series} barGap={6}>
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
              formatter={(value, name) => [
                brl(value),
                name === "previsto" ? "Previsto" : "Recebido",
              ]}
              contentStyle={{ borderRadius: 12, border: "1px solid #E2E8F0", fontSize: 12 }}
            />
            <Bar dataKey="previsto" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={26} />
            <Bar dataKey="recebido" fill="#A3E635" radius={[6, 6, 0, 0]} maxBarSize={26} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}