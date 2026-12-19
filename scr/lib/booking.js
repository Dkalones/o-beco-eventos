// Shared vocabulary for the booking calendar: statuses, event types, colors.

export const STATUS = {
  pre_reserva: { label: "Pré-reserva", dot: "#B45309", chip: "#FEF3C7", ink: "#8A4B08", blocks: true },
  aguardando_sinal: {
    label: "Aguardando sinal",
    dot: "#EA580C",
    chip: "#FFEDD5",
    ink: "#9A3412",
    blocks: true,
  },
  confirmada: { label: "Confirmada", dot: "#15803D", chip: "#DCFCE7", ink: "#166534", blocks: true },
  concluida: { label: "Concluída", dot: "#475569", chip: "#E2E8F0", ink: "#334155", blocks: true },
  cancelada: { label: "Cancelada", dot: "#DC2626", chip: "#FEE2E2", ink: "#991B1B", blocks: false },
  bloqueada: { label: "Bloqueada", dot: "#6B7280", chip: "#F1F5F9", ink: "#475569", blocks: true },
};

export const STATUS_KEYS = Object.keys(STATUS);

// Statuses that occupy the space and therefore generate conflicts.
export const BLOCKING_STATUSES = STATUS_KEYS.filter((key) => STATUS[key].blocks);

export const statusMeta = (key) => STATUS[key] || STATUS.pre_reserva;

export const EVENT_TYPES = [
  "Festa e celebração",
  "Evento corporativo",
  "Curso e encontro",
  "Outro",
];

export const SERVICE_OPTIONS = ["Buffet e bebidas", "Organização do evento"];

export const PAYMENT_KINDS = [
  { value: "sinal", label: "Sinal" },
  { value: "parcela", label: "Parcela" },
  { value: "final", label: "Pagamento final" },
  { value: "outro", label: "Outro" },
];

export const PAYMENT_METHODS = ["Pix", "Dinheiro", "Cartão", "Transferência", "Cheque", "Outro"];

export const EXPENSE_CATEGORIES = [
  "Alimentação",
  "Bebidas",
  "Equipe",
  "Estrutura",
  "Decoração",
  "Equipamentos",
  "Transporte",
  "Limpeza",
  "Operação",
  "Contingência",
  "Outros",
];

export const SPACE_COLORS = ["#2563EB", "#0EA5E9", "#7C3AED", "#DB2777", "#059669", "#F59E0B"];

export const timeToMinutes = (time) => {
  if (!time) return 0;
  const [h, m] = String(time).slice(0, 5).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

// Two bookings collide when their [start, end] windows overlap, including the
// clean-up buffer the space requires between events.
export const windowsOverlap = (a, b, bufferHours = 0) => {
  const buffer = Math.max(0, Number(bufferHours) || 0) * 60;
  const aStart = timeToMinutes(a.start_time);
  const aEnd = timeToMinutes(a.end_time);
  const bStart = timeToMinutes(b.start_time) - buffer;
  const bEnd = timeToMinutes(b.end_time) + buffer;
  return aStart < bEnd && bStart < aEnd;
};

export const findConflicts = (candidate, reservations) =>
  reservations.filter(
    (item) =>
      item.id !== candidate.id &&
      item.space_id === candidate.space_id &&
      item.date === candidate.date &&
      BLOCKING_STATUSES.includes(item.status) &&
      BLOCKING_STATUSES.includes(candidate.status) &&
      windowsOverlap(candidate, item),
  );