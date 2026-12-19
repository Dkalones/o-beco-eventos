export const brl = (value) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(Number(value) || 0);

export const brlCompact = (value) => {
  const n = Number(value) || 0;
  if (Math.abs(n) >= 1000) {
    return `R$ ${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(n / 1000)} mil`;
  }
  return brl(n);
};

export const num = (value) => new Intl.NumberFormat("pt-BR").format(Number(value) || 0);

// date-only strings ("2026-12-20") are parsed at noon to avoid timezone shifts
export const parseDay = (value) => {
  if (!value) return null;
  if (value instanceof Date) return value;
  const iso = String(value).slice(0, 10);
  return new Date(`${iso}T12:00:00`);
};

export const toISODay = (date) => {
  const d = date instanceof Date ? date : parseDay(date);
  if (!d) return "";
  const m = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

export const fmtDay = (value) => {
  const d = parseDay(value);
  return d ? d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";
};

export const fmtDayShort = (value) => {
  const d = parseDay(value);
  return d ? d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) : "—";
};

export const fmtWeekday = (value) => {
  const d = parseDay(value);
  return d ? d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "") : "";
};

export const fmtLongDay = (value) => {
  const d = parseDay(value);
  return d
    ? d.toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })
    : "—";
};

export const monthLabel = (date) =>
  (date instanceof Date ? date : parseDay(date)).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
  });

export const startOfMonth = (date) => new Date(date.getFullYear(), date.getMonth(), 1);
export const endOfMonth = (date) => new Date(date.getFullYear(), date.getMonth() + 1, 0);

export const addDays = (date, days) => {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
};

export const addMonths = (date, months) => new Date(date.getFullYear(), date.getMonth() + months, 1);

export const startOfWeek = (date) => {
  const d = new Date(date);
  const shift = (d.getDay() + 6) % 7; // week starts on Monday
  d.setDate(d.getDate() - shift);
  d.setHours(12, 0, 0, 0);
  return d;
};

export const todayISO = () => toISODay(new Date());

export const timeLabel = (value) => (value ? String(value).slice(0, 5) : "");

export const durationLabel = (start, end) => {
  if (!start || !end) return "";
  const [sh, sm] = String(start).split(":").map(Number);
  const [eh, em] = String(end).split(":").map(Number);
  let minutes = eh * 60 + em - (sh * 60 + sm);
  if (minutes < 0) minutes += 24 * 60;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
};

export const initials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();