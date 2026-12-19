import { statusMeta, timeToMinutes } from "@/lib/booking";
import { toISODay, todayISO } from "@/lib/format";

const START_HOUR = 6;
const END_HOUR = 24;
const ROW = 52;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

export default function TimeGridView({ days, reservations, onSelectSlot, onOpenReservation }) {
  const today = todayISO();
  const single = days.length === 1;

  const byDay = reservations.reduce((acc, item) => {
    (acc[item.date] ||= []).push(item);
    return acc;
  }, {});

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex border-b border-border bg-[#F8FAFC]">
        <div className="w-11 shrink-0 md:w-14" />
        {days.map((day) => {
          const iso = toISODay(day);
          const isToday = iso === today;
          return (
            <div key={iso} className="flex-1 border-l border-border py-2 text-center">
              <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
                {day.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "")}
              </p>
              <p
                className={`num mt-0.5 inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[12.5px] ${
                  isToday ? "bg-[#2563EB] text-white" : "text-foreground"
                }`}
              >
                {day.getDate()}
              </p>
            </div>
          );
        })}
      </div>

      <div className="max-h-[64vh] overflow-y-auto">
        <div className="flex">
          <div className="w-11 shrink-0 md:w-14">
            {HOURS.map((hour) => (
              <div key={hour} className="relative" style={{ height: ROW }}>
                <span className="absolute -top-2 right-1.5 text-[10px] text-muted-foreground md:right-2">
                  {String(hour).padStart(2, "0")}:00
                </span>
              </div>
            ))}
          </div>

          {days.map((day) => {
            const iso = toISODay(day);
            const items = byDay[iso] || [];
            return (
              <div
                key={iso}
                className="relative flex-1 border-l border-border"
                style={{ height: HOURS.length * ROW }}
              >
                {HOURS.map((hour) => (
                  <button
                    type="button"
                    key={hour}
                    onClick={() => onSelectSlot(iso, `${String(hour).padStart(2, "0")}:00`)}
                    className="block w-full border-b border-border/60 transition-colors hover:bg-[#F8FAFC]"
                    style={{ height: ROW }}
                  />
                ))}

                {items.map((item) => {
                  const meta = statusMeta(item.status);
                  const startMin = timeToMinutes(item.start_time);
                  let endMin = timeToMinutes(item.end_time);
                  if (endMin <= startMin) endMin = END_HOUR * 60;
                  const top = Math.max(0, ((startMin - START_HOUR * 60) / 60) * ROW);
                  const height = Math.max(24, ((endMin - startMin) / 60) * ROW - 2);
                  const color = item.space_color || "#2563EB";
                  return (
                    <button
                      type="button"
                      key={item.id}
                      onClick={() => onOpenReservation(item.id)}
                      className="absolute left-1 right-1 overflow-hidden rounded-lg px-1.5 py-1 text-left transition-transform hover:-translate-y-0.5"
                      style={{
                        top,
                        height,
                        background: `${color}14`,
                        borderLeft: `3px solid ${color}`,
                      }}
                    >
                      <p className="truncate text-[10.5px] font-semibold leading-tight text-foreground">
                        {item.title}
                      </p>
                      {height > 34 ? (
                        <p className="mt-0.5 truncate text-[9.5px] leading-tight text-muted-foreground">
                          {String(item.start_time).slice(0, 5)}–{String(item.end_time).slice(0, 5)}
                          {single ? ` · ${item.space_name || ""}` : ""}
                        </p>
                      ) : null}
                      {height > 62 ? (
                        <span
                          className="mt-1 inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                          style={{ background: meta.chip, color: meta.ink }}
                        >
                          {meta.label}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}