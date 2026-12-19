import { addDays, startOfMonth, startOfWeek, todayISO, toISODay } from "@/lib/format";
import { statusMeta } from "@/lib/booking";

const WEEKDAYS = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

// White ink on saturated space colors, dark ink when the color is too light.
const inkFor = (hex) => {
  const raw = String(hex || "#2563EB").replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((c) => c + c).join("") : raw;
  const r = parseInt(full.slice(0, 2), 16) || 0;
  const g = parseInt(full.slice(2, 4), 16) || 0;
  const b = parseInt(full.slice(4, 6), 16) || 0;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.64 ? "#0F172A" : "#FFFFFF";
};

export default function MonthView({ monthDate, reservations, onSelectDay, onOpenReservation }) {
  const gridStart = startOfWeek(startOfMonth(monthDate));
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const today = todayISO();
  const monthIndex = monthDate.getMonth();

  const byDay = reservations.reduce((acc, item) => {
    (acc[item.date] ||= []).push(item);
    return acc;
  }, {});

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_18px_40px_-34px_rgba(15,23,42,0.5)]">
      <div className="grid grid-cols-7 border-b border-border bg-[#F8FAFC]">
        {WEEKDAYS.map((label) => (
          <div
            key={label}
            className="py-2.5 text-center text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground"
          >
            {label}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7">
        {days.map((day) => {
          const iso = toISODay(day);
          const items = (byDay[iso] || []).sort((a, b) =>
            String(a.start_time).localeCompare(String(b.start_time)),
          );
          const outside = day.getMonth() !== monthIndex;
          const isToday = iso === today;
          return (
            <div
              key={iso}
              onClick={() => onSelectDay(iso)}
              className={`min-h-[116px] cursor-pointer border-b border-r border-border p-1 transition-colors hover:bg-[#F8FAFC] md:min-h-[150px] md:p-1.5 ${
                outside ? "bg-[#FCFDFE]" : "bg-card"
              }`}
            >
              <div className="flex items-center justify-end">
                <span
                  className={`num inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] ${
                    isToday
                      ? "bg-[#2563EB] text-white"
                      : outside
                        ? "text-muted-foreground/50"
                        : "text-foreground"
                  }`}
                >
                  {day.getDate()}
                </span>
              </div>

              <div className="mt-1 space-y-1">
                {items.slice(0, 3).map((item) => {
                  const meta = statusMeta(item.status);
                  const color = item.space_color || "#2563EB";
                  const ink = inkFor(color);
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={(event) => {
                        event.stopPropagation();
                        onOpenReservation(item.id);
                      }}
                      className="block w-full rounded-md px-1.5 py-1 text-left leading-tight shadow-sm transition-transform hover:-translate-y-px md:px-2 md:py-1.5"
                      style={{ background: color, color: ink }}
                    >
                      <span className="block truncate text-[8px] font-semibold uppercase tracking-[0.06em] opacity-90 md:text-[8.5px]">
                        {item.space_name || "Espaço"}
                      </span>
                      {item.client_name ? (
                        <span className="hidden truncate text-[8.5px] opacity-80 md:block">
                          {item.client_name}
                        </span>
                      ) : null}
                      <span className="block truncate text-[7.5px] font-semibold uppercase tracking-[0.06em] opacity-80 md:text-[8px]">
                        {meta.label}
                      </span>
                      <span className="mt-0.5 block break-words text-[9.5px] font-bold leading-tight md:text-[11px]">
                        {String(item.start_time).slice(0, 5)} {item.title}
                      </span>
                    </button>
                  );
                })}
                {items.length > 3 ? (
                  <span className="block pl-1 text-[10px] font-medium text-muted-foreground">
                    +{items.length - 3}
                  </span>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}