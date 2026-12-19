const BLOCKING = ["pre_reserva", "aguardando_sinal", "confirmada", "concluida", "bloqueada"];

const toMinutes = (time) => {
  const [h, m] = String(time || "0:0").slice(0, 5).split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
};

const overlaps = (a, b, bufferHours) => {
  const buffer = Math.max(0, Number(bufferHours) || 0) * 60;
  return (
    toMinutes(a.start_time) < toMinutes(b.end_time) + buffer &&
    toMinutes(b.start_time) - buffer < toMinutes(a.end_time)
  );
};

import db from "@/api/base44Client";

// A reservation can occupy one or several spaces. Every occupied space is
// validated server-side so the calendar cannot double-book it.
export async function saveReservation({ data }) {
  const requestedIds = [...new Set((data.space_ids || [data.space_id]).filter(Boolean))];
  if (requestedIds.length === 0) return { ok: false, error: "Escolha pelo menos um espaço." };

  const spaces = await Promise.all(requestedIds.map((id) => db.entities.Space.get(id)));
  if (spaces.some((space) => !space || space.active === false)) {
    return { ok: false, error: "Um dos espaços selecionados não está disponível ou foi desativado." };
  }

  const guests = Number(data.guests) || 0;
  const capacity = spaces.reduce((sum, space) => sum + (Number(space.capacity) || 0), 0);
  if (capacity > 0 && guests > capacity) {
    return { ok: false, error: `Os espaços selecionados comportam ${capacity} convidados, mas o evento precisa acomodar ${guests}.` };
  }

  if (BLOCKING.includes(data.status)) {
    const result = await db.entities.Reservation.filter({ date: data.date }, { limit: 500 });
    const sameDay = result.items ?? result;
    const selected = new Set(requestedIds);
    for (const item of sameDay) {
      if (item.id === data.id || !BLOCKING.includes(item.status)) continue;
      if (data.status !== "bloqueada" && item.status !== "bloqueada" && overlaps(data, item, 0)) {
        return {
          ok: false,
          conflict: true,
          error: `Conflito de agenda: "${item.title}" já está marcado para este horário. Para realizar dois eventos no mesmo dia, escolha horários diferentes.`,
        };
      }
      const occupied = item.space_ids?.length ? item.space_ids : [item.space_id].filter(Boolean);
      const shared = occupied.filter((id) => selected.has(id));
      const conflictingSpace = spaces.find((space) => shared.includes(space.id));
      if (conflictingSpace && overlaps(data, item, conflictingSpace.buffer_hours)) {
        return {
          ok: false,
          conflict: true,
          error: `Conflito de agenda: "${item.title}" ocupa ${conflictingSpace.name} e ainda não terminou o intervalo necessário entre eventos.`,
        };
      }
    }
  }

  const primary = spaces.find((space) => space.id === data.space_id) || spaces[0];
  const payload = {
    title: data.title,
    event_type: data.event_type || "Outro",
    space_id: primary.id,
    space_ids: requestedIds,
    space_name: spaces.map((space) => space.name).join(" + "),
    client_id: data.client_id || "",
    client_name: data.client_name || "",
    client_phone: data.client_phone || "",
    date: data.date,
    start_time: data.start_time,
    end_time: data.end_time,
    guests,
    status: data.status,
    space_color: /^#[0-9A-Fa-f]{6}$/.test(data.space_color || "") ? data.space_color : "#2563EB",
    services: data.services || [],
    price: Number(data.price) || 0,
    due_date: data.due_date || "",
    margin: Number(data.margin) || 0,
    notes: data.notes || "",
  };
  const reservation = data.id
    ? await db.entities.Reservation.update(data.id, payload)
    : await db.entities.Reservation.create(payload);
  return { ok: true, reservation };
}

export async function listTeam() {
  const users = await db.entities.User.list();
  return users.map(({ id, full_name, username, role, team_access }) => ({
    id,
    full_name: full_name || "",
    username: username || "",
    role: role || "user",
    team_access: team_access === true,
  }));
}

export async function setTeamAccess({ data }) {
  const current = await db.auth.me();
  if (current?.role !== "admin") throw new Error("Apenas o administrador pode alterar acessos.");
  if (data.id === current.id) return { ok: false, error: "Você não pode alterar o seu próprio acesso." };
  const target = await db.entities.User.get(data.id);
  if (!target) return { ok: false, error: "Usuário não encontrado." };
  if (target.role === "admin") return { ok: false, error: "Administradores já têm acesso total." };
  await db.entities.User.update(data.id, { team_access: data.team_access });
  return { ok: true };
}

export async function sendPaymentReminders() {
  return { ok: false, sent: 0, alerts: 0, error: "Envio de e-mails indisponível sem um serviço externo de e-mail." };
}
